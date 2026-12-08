import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { FARM_PARCELS, INITIAL_FIELD_PACKETS } from './src/data/farmData';
import {
  calculateRoiSavings,
  ConnectivityProfile,
  CropCategory,
  CurrencyCode,
  FieldDiagnosisReport,
  FieldObservationPacket,
  flushSyncQueue,
  generateFieldDiagnosis,
  getRbacCapabilities,
  HardwareModuleId,
  TerrainProfile,
  UserRole,
  validateDiagnosisForm,
} from './src/utils/agtechCalculations';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_ORG_ID = 'org-dz-agtech-001';
const VALID_CROPS = new Set<CropCategory>(['olives', 'orchards', 'cereals', 'greenhouse']);
const VALID_CURRENCIES = new Set<CurrencyCode>(['DZD', 'EUR', 'USD']);
const VALID_CONNECTIVITY = new Set<ConnectivityProfile>(['offline-edge', 'lte-4g', 'hybrid-sat']);
const VALID_TERRAIN = new Set<TerrainProfile>(['flat', 'terraced', 'sloped']);
const VALID_ROLES = new Set<UserRole>(['owner', 'agronomist', 'operator', 'auditor']);

const VALID_LINE_TYPES = new Set(['AB', 'A_PLUS', 'CONTOUR', 'CURVE']);

interface StoredParcelRecord {
  id: string;
  organization_id: string;
  name: string;
  region: string;
  crop_type: CropCategory;
  area_hectares: number;
  mean_ndvi: number;
  soil_moisture_pct: number;
  ec_salinity_dsm: number;
  ab_heading_deg: number;
  ringCoordinates: Array<[number, number]>;
  zones: (typeof FARM_PARCELS)[number]['zones'];
}

interface StoredGuidanceLine {
  id: string;
  organization_id: string;
  parcel_id: string;
  name: string;
  line_type: 'AB' | 'A_PLUS' | 'CONTOUR' | 'CURVE';
  heading_deg: number;
  swath_width_m: number;
  rtk_accuracy_cm: number;
  coordinates: Array<[number, number, number]>;
  client_sync_id?: string;
}

// In-memory store representing tenant-scoped tables (multi-tenant partitioned by orgId)
const quoteStore: FieldDiagnosisReport[] = [];
const packetStore: FieldObservationPacket[] = [...INITIAL_FIELD_PACKETS];
const parcelStore: StoredParcelRecord[] = FARM_PARCELS.map((parcel) => ({
  id: parcel.id,
  organization_id: DEFAULT_ORG_ID,
  name: parcel.name,
  region: parcel.region,
  crop_type: parcel.crop,
  area_hectares: parcel.hectares,
  mean_ndvi: parcel.meanNdvi,
  soil_moisture_pct: parcel.soilMoisturePct,
  ec_salinity_dsm: parcel.ecSalinity,
  ab_heading_deg: parcel.abHeadingDeg,
  ringCoordinates: [
    ...parcel.boundary.map(
      ([x, y]): [number, number] => [
        Number((2.8 + x * 3.5).toFixed(5)),
        Number((34.8 + y * 1.8).toFixed(5)),
      ],
    ),
    [
      Number((2.8 + parcel.boundary[0][0] * 3.5).toFixed(5)),
      Number((34.8 + parcel.boundary[0][1] * 1.8).toFixed(5)),
    ],
  ],
  zones: parcel.zones,
}));
const guidanceLineStore: StoredGuidanceLine[] = FARM_PARCELS.map((parcel) => ({
  id: `AB-${parcel.id}-01`,
  organization_id: DEFAULT_ORG_ID,
  parcel_id: parcel.id,
  name: `${parcel.name} · Primary AB`,
  line_type: 'AB',
  heading_deg: parcel.abHeadingDeg,
  swath_width_m: 6.0,
  rtk_accuracy_cm: 1.8,
  coordinates: [
    [Number((2.8 + parcel.boundary[0][0] * 3.5).toFixed(5)), Number((34.8 + parcel.boundary[0][1] * 1.8).toFixed(5)), 240],
    [Number((2.8 + parcel.boundary[1][0] * 3.5).toFixed(5)), Number((34.8 + parcel.boundary[1][1] * 1.8).toFixed(5)), 242],
  ],
}));
const idempotencyRegistry = new Map<string, { flushedCount: number; syncedIds: string[] }>();
const commandAuditLog: Array<{
  id: string;
  orgId: string;
  deviceId: string;
  role: UserRole;
  commandType: string;
  mqttTopic: string;
  payload: Record<string, unknown>;
  dispatchedAt: string;
}> = [];

// Simple fixed-window rate limiter for public endpoints
const publicRateLimit = new Map<string, { count: number; resetAt: number }>();

function rateLimitPublic(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'local';
  const now = Date.now();
  const bucket = publicRateLimit.get(ip);
  if (!bucket || now > bucket.resetAt) {
    publicRateLimit.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (bucket.count >= 60) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 60 seconds.' });
  }
  bucket.count += 1;
  return next();
}

function resolveTenantContext(req: Request): { orgId: string; role: UserRole } {
  const rawOrg = String(req.header('x-org-id') || DEFAULT_ORG_ID).trim();
  const rawRole = String(req.header('x-user-role') || 'owner').trim() as UserRole;
  return {
    orgId: rawOrg || DEFAULT_ORG_ID,
    role: VALID_ROLES.has(rawRole) ? rawRole : 'owner',
  };
}

export function createApiRouter() {
  const api = express.Router();

  api.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'SolDynbamics agtech API v1',
      timestamp: new Date().toISOString(),
    });
  });

  // Public ROI & Input Savings Estimator
  api.post('/public/calculator/estimate', rateLimitPublic, (req, res) => {
    const body = req.body ?? {};
    const hectares = Number(body.hectares);
    const crop = body.crop as CropCategory;
    const currency = (body.currency || 'DZD') as CurrencyCode;

    if (!Number.isFinite(hectares) || hectares < 1 || hectares > 50000) {
      return res.status(400).json({ error: 'hectares must be between 1 and 50000' });
    }
    if (!VALID_CROPS.has(crop)) {
      return res.status(400).json({ error: 'Invalid crop category' });
    }
    if (!VALID_CURRENCIES.has(currency)) {
      return res.status(400).json({ error: 'Invalid currency code' });
    }

    const result = calculateRoiSavings({
      hectares,
      crop,
      rtkEnabled: Boolean(body.rtkEnabled ?? true),
      vriEnabled: Boolean(body.vriEnabled ?? true),
      iotSoilEnabled: Boolean(body.iotSoilEnabled ?? true),
      currency,
    });

    return res.json({ estimate: result });
  });

  // Public Field Diagnosis & Quote Submission
  api.get('/public/quotes', (_req, res) => {
    res.json({ quotes: quoteStore });
  });

  api.post('/public/quotes', rateLimitPublic, (req, res) => {
    const body = req.body ?? {};
    const modulesRaw = Array.isArray(body.modules) ? body.modules : [];
    const allowedModules = new Set<HardwareModuleId>([
      'rtk-steering',
      'iot-soil-mesh',
      'vri-irrigation',
      'ndvi-satellite',
    ]);
    const modules = modulesRaw.filter(
      (m: unknown): m is HardwareModuleId => typeof m === 'string' && allowedModules.has(m as HardwareModuleId),
    );

    const input = {
      farmName: String(body.farmName ?? ''),
      contactEmail: String(body.contactEmail ?? ''),
      hectares: Number(body.hectares),
      crop: (VALID_CROPS.has(body.crop) ? body.crop : 'olives') as CropCategory,
      connectivity: (VALID_CONNECTIVITY.has(body.connectivity)
        ? body.connectivity
        : 'offline-edge') as ConnectivityProfile,
      terrain: (VALID_TERRAIN.has(body.terrain) ? body.terrain : 'terraced') as TerrainProfile,
      modules,
      currency: (VALID_CURRENCIES.has(body.currency) ? body.currency : 'DZD') as CurrencyCode,
    };

    const errors = validateDiagnosisForm(input);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Validation failed', fields: errors });
    }

    const report = generateFieldDiagnosis(input);
    quoteStore.unshift(report);
    return res.status(201).json({ quote: report });
  });

  api.delete('/public/quotes/:id', (req, res) => {
    const idx = quoteStore.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Quote report not found' });
    }
    quoteStore.splice(idx, 1);
    return res.json({ deleted: true, id: req.params.id });
  });

  // Tenant-Isolated GeoJSON Parcels
  api.get('/parcels', (req, res) => {
    const { orgId } = resolveTenantContext(req);
    const scopedParcels = parcelStore.filter((p) => p.organization_id === orgId);

    const features = scopedParcels.map((parcel) => ({
      type: 'Feature',
      id: parcel.id,
      properties: {
        organization_id: parcel.organization_id,
        name: parcel.name,
        region: parcel.region,
        crop_type: parcel.crop_type,
        area_hectares: parcel.area_hectares,
        mean_ndvi: parcel.mean_ndvi,
        soil_moisture_pct: parcel.soil_moisture_pct,
        ec_salinity_dsm: parcel.ec_salinity_dsm,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [parcel.ringCoordinates],
      },
    }));

    return res.json({
      type: 'FeatureCollection',
      organization_id: orgId,
      features,
    });
  });

  api.post('/parcels', (req, res) => {
    const { orgId, role } = resolveTenantContext(req);
    const caps = getRbacCapabilities(role);
    if (role === 'auditor' || !caps.canModifyThresholds) {
      return res.status(403).json({
        error: 'Role lacks parcel creation permission',
        required_capability: 'canModifyThresholds',
      });
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const region = typeof body.region === 'string' ? body.region.trim() : 'Algeria';
    const cropType = body.crop_type as CropCategory;
    const areaHectares = Number(body.area_hectares);
    const rawRing = body.geometry?.coordinates?.[0];

    if (name.length < 2 || name.length > 150) {
      return res.status(400).json({ error: 'Parcel name must be 2 to 150 characters' });
    }
    if (!VALID_CROPS.has(cropType)) {
      return res.status(400).json({ error: 'Invalid crop_type' });
    }
    if (!Number.isFinite(areaHectares) || areaHectares < 0.5 || areaHectares > 50000) {
      return res.status(400).json({ error: 'area_hectares must be between 0.5 and 50000' });
    }
    if (!Array.isArray(rawRing) || rawRing.length < 4) {
      return res.status(400).json({ error: 'GeoJSON Polygon ring requires at least 4 coordinate pairs' });
    }

    const ringCoordinates: Array<[number, number]> = [];
    for (const pt of rawRing) {
      if (!Array.isArray(pt) || pt.length < 2) {
        return res.status(400).json({ error: 'Invalid coordinate pair in Polygon ring' });
      }
      const lon = Number(pt[0]);
      const lat = Number(pt[1]);
      if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon < -180 || lon > 180 || lat < -90 || lat > 90) {
        return res.status(400).json({ error: 'Coordinates out of WGS84 bounds' });
      }
      ringCoordinates.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
    }

    const first = ringCoordinates[0];
    const last = ringCoordinates[ringCoordinates.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ringCoordinates.push([first[0], first[1]]);
    }

    const newParcel: StoredParcelRecord = {
      id: `parcel-${crypto.randomBytes(3).toString('hex')}`,
      organization_id: orgId,
      name,
      region: region || 'Algeria',
      crop_type: cropType,
      area_hectares: areaHectares,
      mean_ndvi: 0.72,
      soil_moisture_pct: 23.5,
      ec_salinity_dsm: 1.25,
      ab_heading_deg: 10,
      ringCoordinates,
      zones: [
        {
          id: 'Z-01',
          label: `${name} · Zone 1`,
          ndvi: 0.72,
          moisturePct: 23.5,
          targetRatePct: 100,
          polygon: [
            [0.15, 0.15],
            [0.85, 0.15],
            [0.85, 0.85],
            [0.15, 0.85],
          ],
        },
      ],
    };
    parcelStore.push(newParcel);

    return res.status(201).json({
      type: 'Feature',
      id: newParcel.id,
      properties: {
        organization_id: newParcel.organization_id,
        name: newParcel.name,
        region: newParcel.region,
        crop_type: newParcel.crop_type,
        area_hectares: newParcel.area_hectares,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [newParcel.ringCoordinates],
      },
    });
  });

  // AB Guidance Lines for Parcel
  api.get('/parcels/:id/guidance-lines', (req, res) => {
    const { orgId } = resolveTenantContext(req);
    const parcel = parcelStore.find((p) => p.id === req.params.id && p.organization_id === orgId);
    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found for organization scope' });
    }

    const lines = guidanceLineStore.filter(
      (line) => line.parcel_id === parcel.id && line.organization_id === orgId,
    );

    return res.json({
      parcel_id: parcel.id,
      organization_id: orgId,
      lines,
    });
  });

  api.post('/parcels/:id/guidance-lines', (req, res) => {
    const { orgId, role } = resolveTenantContext(req);
    const caps = getRbacCapabilities(role);
    if (role === 'auditor' || (!caps.canCalibrateRtk && !caps.canModifyThresholds)) {
      return res.status(403).json({ error: 'Role lacks guidance line write permission' });
    }

    const parcel = parcelStore.find((p) => p.id === req.params.id && p.organization_id === orgId);
    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found for organization scope' });
    }

    const body = req.body ?? {};
    const clientSyncId =
      typeof body.client_sync_id === 'string' && body.client_sync_id.trim()
        ? body.client_sync_id.trim()
        : undefined;

    if (clientSyncId) {
      const existing = guidanceLineStore.find(
        (l) => l.organization_id === orgId && l.parcel_id === parcel.id && l.client_sync_id === clientSyncId,
      );
      if (existing) {
        return res.status(200).json({ line: existing, idempotent_replay: true });
      }
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const lineType = String(body.line_type || 'AB') as StoredGuidanceLine['line_type'];
    const swathWidth = Number(body.swath_width_m ?? 6);
    const rawCoords = body.coordinates;

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({ error: 'Guidance line name must be 2 to 120 characters' });
    }
    if (!VALID_LINE_TYPES.has(lineType)) {
      return res.status(400).json({ error: 'Invalid line_type (AB | A_PLUS | CONTOUR | CURVE)' });
    }
    if (!Number.isFinite(swathWidth) || swathWidth < 0.5 || swathWidth > 60) {
      return res.status(400).json({ error: 'swath_width_m must be between 0.5 and 60' });
    }
    if (!Array.isArray(rawCoords) || rawCoords.length < 2) {
      return res.status(400).json({ error: 'LineStringZ requires at least 2 coordinate points' });
    }

    const coordinates: Array<[number, number, number]> = [];
    for (const pt of rawCoords) {
      if (!Array.isArray(pt) || pt.length < 2) {
        return res.status(400).json({ error: 'Invalid coordinate point in guidance line' });
      }
      const lon = Number(pt[0]);
      const lat = Number(pt[1]);
      const elev = Number(pt[2] ?? 0);
      if (!Number.isFinite(lon) || !Number.isFinite(lat) || !Number.isFinite(elev)) {
        return res.status(400).json({ error: 'Non-numeric coordinate in guidance line' });
      }
      coordinates.push([Number(lon.toFixed(5)), Number(lat.toFixed(5)), Number(elev.toFixed(2))]);
    }

    const created: StoredGuidanceLine = {
      id: `AB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      organization_id: orgId,
      parcel_id: parcel.id,
      name,
      line_type: lineType,
      heading_deg: Number.isFinite(Number(body.heading_deg))
        ? Number(body.heading_deg)
        : parcel.ab_heading_deg,
      swath_width_m: swathWidth,
      rtk_accuracy_cm: 1.8,
      coordinates,
      client_sync_id: clientSyncId,
    };
    guidanceLineStore.push(created);

    return res.status(201).json({ line: created, idempotent_replay: false });
  });

  // Multispectral NDVI & Stress Zones
  api.get('/parcels/:id/ndvi', (req, res) => {
    const { orgId } = resolveTenantContext(req);
    const parcel = parcelStore.find((p) => p.id === req.params.id && p.organization_id === orgId);
    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found for organization scope' });
    }

    return res.json({
      parcel_id: parcel.id,
      organization_id: parcel.organization_id,
      source_sensor: 'SENTINEL-2',
      captured_at: '2026-12-06',
      ndvi_mean: parcel.mean_ndvi,
      ndwi_mean: Number((parcel.mean_ndvi - 0.31).toFixed(2)),
      zones: parcel.zones,
    });
  });

  // RBAC-Enforced Device Command Dispatch (MQTT Cmd Bridge)
  api.post('/devices/:id/commands', (req, res) => {
    const { orgId, role } = resolveTenantContext(req);
    const caps = getRbacCapabilities(role);
    const body = req.body ?? {};
    const commandType = String(body.commandType || 'guidance_sync');

    if (commandType === 'guidance_sync' && !caps.canCalibrateRtk) {
      return res.status(403).json({
        error: 'Role lacks RTK calibration permission',
        required_capability: 'canCalibrateRtk',
      });
    }
    if (commandType === 'valve' && !caps.canModifyThresholds) {
      return res.status(403).json({
        error: 'Role lacks valve threshold permission',
        required_capability: 'canModifyThresholds',
      });
    }
    if (role === 'auditor') {
      return res.status(403).json({ error: 'Auditor role is read-only' });
    }

    const failsafeTimeout = Number(body.failsafe_timeout_sec ?? 900);
    if (!Number.isFinite(failsafeTimeout) || failsafeTimeout < 10 || failsafeTimeout > 7200) {
      return res.status(400).json({ error: 'failsafe_timeout_sec must be between 10 and 7200' });
    }

    const deviceSerial = String(req.params.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const mqttTopic = `soldynbamics/${orgId}/devices/${deviceSerial}/cmd/${commandType}`;
    const entry = {
      id: `CMD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      orgId,
      deviceId: deviceSerial,
      role,
      commandType,
      mqttTopic,
      payload: {
        failsafe_timeout_sec: failsafeTimeout,
        parcel_id: String(body.parcelId || 'parcel-mitidja'),
      },
      dispatchedAt: new Date().toISOString(),
    };
    commandAuditLog.unshift(entry);

    return res.status(202).json({ command: entry });
  });

  // Offline-First Batch Sync with Idempotency-Key
  api.post('/sync/batch', (req, res) => {
    const { orgId, role } = resolveTenantContext(req);
    const caps = getRbacCapabilities(role);
    if (!caps.canLogObservation) {
      return res.status(403).json({ error: 'Current role cannot submit field sync batches' });
    }

    const rawIdemKey = String(req.header('Idempotency-Key') || '').trim();
    const scopedIdemKey = rawIdemKey ? `${orgId}:${rawIdemKey}` : '';
    if (scopedIdemKey && idempotencyRegistry.has(scopedIdemKey)) {
      return res.json({
        organization_id: orgId,
        idempotent_replay: true,
        ...idempotencyRegistry.get(scopedIdemKey),
      });
    }

    const incoming = Array.isArray(req.body?.packets) ? req.body.packets : [];
    const validated: FieldObservationPacket[] = incoming
      .filter((pkt: unknown): pkt is Record<string, unknown> => {
        if (!pkt || typeof pkt !== 'object') return false;
        const p = pkt as Record<string, unknown>;
        return typeof p.id === 'string' && typeof p.note === 'string' && p.note.trim().length > 0;
      })
      .map((p: Record<string, unknown>) => ({
        id: String(p.id).slice(0, 48),
        parcelId: typeof p.parcelId === 'string' ? p.parcelId.slice(0, 64) : 'parcel-mitidja',
        parcelName: typeof p.parcelName === 'string' ? p.parcelName.slice(0, 160) : 'Field Parcel',
        authorRole: VALID_ROLES.has(p.authorRole as UserRole) ? (p.authorRole as UserRole) : role,
        note: String(p.note).trim().slice(0, 500),
        soilMoisturePct: Number.isFinite(Number(p.soilMoisturePct)) ? Number(p.soilMoisturePct) : 22.0,
        ndviSample: Number.isFinite(Number(p.ndviSample)) ? Number(p.ndviSample) : 0.72,
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
        status: 'queued-offline' as const,
        payloadChecksum:
          typeof p.payloadChecksum === 'string' ? p.payloadChecksum.slice(0, 80) : 'sha256:verified',
      }));

    const { packets: synced, flushedCount } = flushSyncQueue(validated, true);
    for (const pkt of synced) {
      if (!packetStore.some((existing) => existing.id === pkt.id)) {
        packetStore.unshift(pkt);
      }
    }

    const result = {
      flushedCount,
      syncedIds: synced.map((p) => p.id),
    };
    if (scopedIdemKey) {
      idempotencyRegistry.set(scopedIdemKey, result);
    }

    return res.json({
      organization_id: orgId,
      idempotent_replay: false,
      ...result,
    });
  });

  // Architectural Contract Metadata Endpoint (MQTT + REST + SQL Schema)
  api.get('/specs/architecture', (_req, res) => {
    const schemaPath = path.resolve(__dirname, 'db', 'schema.sql');
    const sqlSchema = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf8') : '';
    res.json({
      platform: 'SolDynbamics agtech',
      mqttTopics: [
        'soldynbamics/{org_id}/devices/{device_serial}/telemetry/gnss',
        'soldynbamics/{org_id}/devices/{device_serial}/telemetry/soil',
        'soldynbamics/{org_id}/devices/{device_serial}/telemetry/fleet',
        'soldynbamics/{org_id}/devices/{device_serial}/cmd/valve',
        'soldynbamics/{org_id}/devices/{device_serial}/cmd/guidance_sync',
        'soldynbamics/{org_id}/devices/{device_serial}/cmd/ota',
        'soldynbamics/{org_id}/devices/{device_serial}/status',
      ],
      restEndpoints: [
        { method: 'POST', path: '/api/v1/public/calculator/estimate', auth: 'Rate-Limited Public' },
        { method: 'GET / POST', path: '/api/v1/public/quotes', auth: 'Validated Public' },
        { method: 'GET / POST', path: '/api/v1/parcels', auth: 'org_id RLS' },
        { method: 'GET / POST', path: '/api/v1/parcels/{id}/guidance-lines', auth: 'org_id RLS + client_sync_id' },
        { method: 'GET', path: '/api/v1/parcels/{id}/ndvi', auth: 'org_id RLS' },
        { method: 'POST', path: '/api/v1/devices/{id}/commands', auth: 'RBAC + Audit Log' },
        { method: 'POST', path: '/api/v1/sync/batch', auth: 'Idempotency-Key' },
      ],
      sqlSchema,
      recentCommandAuditCount: commandAuditLog.length,
    });
  });

  return api;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1', createApiRouter());

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SolDynbamics agtech server listening on http://0.0.0.0:${port}`);
  });
}

// Start HTTP server only when executed directly (not when imported by unit tests)
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
