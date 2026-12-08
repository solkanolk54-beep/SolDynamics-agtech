import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from './server';

let server: http.Server;
let baseUrl = '';

before(async () => {
  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/v1', createApiRouter());

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('POST /public/calculator/estimate validates inputs and returns ROI projection', async () => {
  const badRes = await fetch(`${baseUrl}/public/calculator/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hectares: -5, crop: 'olives', currency: 'DZD' }),
  });
  assert.equal(badRes.status, 400);

  const okRes = await fetch(`${baseUrl}/public/calculator/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hectares: 120, crop: 'olives', currency: 'DZD' }),
  });
  assert.equal(okRes.status, 200);
  const data = await okRes.json();
  assert.equal(data.estimate.hectares, 120);
  assert.ok(data.estimate.annualSavingsConverted > 0);
});

test('POST /public/quotes creates validated field diagnosis BOM and DELETE removes it', async () => {
  const invalidRes = await fetch(`${baseUrl}/public/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ farmName: '', contactEmail: 'bad', hectares: 0, modules: [] }),
  });
  assert.equal(invalidRes.status, 400);

  const createRes = await fetch(`${baseUrl}/public/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmName: 'Beni Haroun Cooperative',
      contactEmail: 'ops@beniharoun.dz',
      hectares: 210,
      crop: 'cereals',
      connectivity: 'offline-edge',
      terrain: 'terraced',
      modules: ['rtk-steering', 'iot-soil-mesh'],
      currency: 'DZD',
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.quote.rtkTopology, 'base-lora');

  const delRes = await fetch(`${baseUrl}/public/quotes/${created.quote.id}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);
});

test('GET /parcels enforces organization_id tenant isolation and includes Mila Wilaya', async () => {
  const defaultRes = await fetch(`${baseUrl}/parcels`);
  assert.equal(defaultRes.status, 200);
  const defaultData = await defaultRes.json();
  assert.equal(defaultData.type, 'FeatureCollection');
  assert.ok(defaultData.features.some((f: { id: string }) => f.id === 'parcel-mila'));

  const foreignRes = await fetch(`${baseUrl}/parcels`, {
    headers: { 'x-org-id': 'org-foreign-999' },
  });
  assert.equal(foreignRes.status, 200);
  const foreignData = await foreignRes.json();
  assert.equal(foreignData.features.length, 0);
});

test('POST /parcels/:id/guidance-lines enforces client_sync_id idempotency', async () => {
  const payload = {
    name: 'Mila Contour Line 02',
    line_type: 'CONTOUR',
    swath_width_m: 8.5,
    client_sync_id: 'sync-line-mila-001',
    coordinates: [
      [6.261, 36.449, 250],
      [6.268, 36.453, 254],
    ],
  };

  const first = await fetch(`${baseUrl}/parcels/parcel-mila/guidance-lines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify(payload),
  });
  assert.equal(first.status, 201);
  const firstBody = await first.json();
  assert.equal(firstBody.idempotent_replay, false);

  const replay = await fetch(`${baseUrl}/parcels/parcel-mila/guidance-lines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify(payload),
  });
  assert.equal(replay.status, 200);
  const replayBody = await replay.json();
  assert.equal(replayBody.idempotent_replay, true);
  assert.equal(replayBody.line.id, firstBody.line.id);
});

test('POST /devices/:id/commands enforces RBAC and failsafe timeout bounds', async () => {
  const auditorRes = await fetch(`${baseUrl}/devices/RTK-MILA-01/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'auditor' },
    body: JSON.stringify({ commandType: 'guidance_sync', failsafe_timeout_sec: 900 }),
  });
  assert.equal(auditorRes.status, 403);

  const badTimeoutRes = await fetch(`${baseUrl}/devices/RTK-MILA-01/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({ commandType: 'guidance_sync', failsafe_timeout_sec: 2 }),
  });
  assert.equal(badTimeoutRes.status, 400);

  const okRes = await fetch(`${baseUrl}/devices/RTK-MILA-01/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({
      commandType: 'guidance_sync',
      failsafe_timeout_sec: 900,
      parcelId: 'parcel-mila',
    }),
  });
  assert.equal(okRes.status, 202);
  const cmdData = await okRes.json();
  assert.equal(
    cmdData.command.mqttTopic,
    'soldynbamics/org-dz-agtech-001/devices/RTK-MILA-01/cmd/guidance_sync',
  );
});

test('POST /sync/batch deduplicates replays via Idempotency-Key', async () => {
  const key = 'edge-batch-mila-test-01';
  const payload = {
    packets: [
      {
        id: 'OBS-TEST-001',
        parcelId: 'parcel-mila',
        parcelName: 'Mila Wilaya',
        authorRole: 'operator',
        note: 'Verified Beni Haroun drip valve #4 pressure',
        soilMoisturePct: 26.2,
        ndviSample: 0.78,
      },
    ],
  };

  const first = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'operator',
      'Idempotency-Key': key,
    },
    body: JSON.stringify(payload),
  });
  assert.equal(first.status, 200);
  const firstData = await first.json();
  assert.equal(firstData.idempotent_replay, false);
  assert.equal(firstData.flushedCount, 1);

  const replay = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'operator',
      'Idempotency-Key': key,
    },
    body: JSON.stringify(payload),
  });
  assert.equal(replay.status, 200);
  const replayData = await replay.json();
  assert.equal(replayData.idempotent_replay, true);
  assert.equal(replayData.flushedCount, 1);
});

test('OpenAPI 3.1 contracts: GET /openapi.yaml, SavingsEstimateRequest, and QuoteRequestCreate', async () => {
  const yamlRes = await fetch(`${baseUrl}/openapi.yaml`);
  assert.equal(yamlRes.status, 200);
  const yamlText = await yamlRes.text();
  assert.ok(yamlText.includes('openapi: 3.1.0'));

  const estRes = await fetch(`${baseUrl}/public/calculator/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      area_hectares: 25.0,
      crop_type: 'olive',
      season: 'spring',
      current_overlap_pct: 14.0,
    }),
  });
  assert.equal(estRes.status, 200);
  const estBody = await estRes.json();
  assert.ok(estBody.water_savings_pct > 0);
  assert.ok(estBody.input_savings_pct > 0);
  assert.ok(estBody.estimated_time_saved_hours > 0);

  const quoteRes = await fetch(`${baseUrl}/public/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'تعاونية بني هارون',
      contact: '+213550000000',
      region: 'ميلة - بني هارون',
      crop_type: 'olive',
      area_hectares: 42.5,
      season: 'summer',
      primary_challenge: 'ترشيد الري وتنظيم المسارات على المنحدرات',
    }),
  });
  assert.equal(quoteRes.status, 201);
  const quoteBody = await quoteRes.json();
  assert.ok(typeof quoteBody.quote_id === 'string' && quoteBody.quote_id.length > 10);
  assert.equal(quoteBody.status, 'new');
});

test('Red Team checks: GeoJSON MultiPolygon validation, vertex cap, max_duration_sec, and per-op idempotency_key', async () => {
  // 1. Oversized GeoJSON boundary (>2000 vertices) must be rejected with 400 INVALID_GEOJSON
  const heavyRing = Array.from({ length: 2050 }, (_, i) => [6.2 + i * 0.00001, 36.4]);
  const heavyParcelRes = await fetch(`${baseUrl}/parcels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify({
      farm_id: 'farm-mila-01',
      name: 'Oversized Parcel Attack',
      crop_type: 'olive',
      boundary_geojson: { type: 'Polygon', coordinates: [heavyRing] },
    }),
  });
  assert.equal(heavyParcelRes.status, 400);
  const heavyErr = await heavyParcelRes.json();
  assert.equal(heavyErr.code, 'INVALID_GEOJSON');

  // 2. Valid MultiPolygon GeoJSON succeeds
  const validParcelRes = await fetch(`${baseUrl}/parcels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'agronomist' },
    body: JSON.stringify({
      farm_id: 'farm-mila-01',
      name: 'Mila South Grove',
      crop_type: 'olive',
      boundary_geojson: {
        type: 'MultiPolygon',
        coordinates: [
          [[[6.25, 36.44], [6.27, 36.44], [6.27, 36.46], [6.25, 36.46], [6.25, 36.44]]],
        ],
      },
    }),
  });
  assert.equal(validParcelRes.status, 201);

  // 3. Device command max_duration_sec (>14400) rejected, operator VALVE_SCHEDULE blocked (403)
  const badMaxDur = await fetch(`${baseUrl}/devices/VALVE-MILA-02/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify({
      command_type: 'VALVE_SCHEDULE',
      max_duration_sec: 20000,
      payload: { zone: 'Z-01' },
    }),
  });
  assert.equal(badMaxDur.status, 400);

  const operatorValve = await fetch(`${baseUrl}/devices/VALVE-MILA-02/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({
      command_type: 'VALVE_SCHEDULE',
      max_duration_sec: 1800,
      payload: { zone: 'Z-01' },
    }),
  });
  assert.equal(operatorValve.status, 403);

  // 4. OpenAPI BatchSyncRequest per-operation idempotency_key prevents replay
  const batchPayload = {
    client_device_id: 'android-field-01',
    operations: [
      {
        idempotency_key: '11111111-2222-4333-8444-555555555555',
        entity_type: 'field_operation',
        action: 'create',
        payload: { water_m3: 14.5 },
        recorded_at: '2026-12-08T12:00:00.000Z',
      },
    ],
  };
  const sync1 = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify(batchPayload),
  });
  assert.equal(sync1.status, 200);
  const sync1Body = await sync1.json();
  assert.equal(sync1Body.appliedCount, 1);
  assert.equal(sync1Body.replayedCount, 0);

  const sync2 = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify(batchPayload),
  });
  assert.equal(sync2.status, 200);
  const sync2Body = await sync2.json();
  assert.equal(sync2Body.appliedCount, 0);
  assert.equal(sync2Body.replayedCount, 1);
  assert.equal(sync2Body.results[0].status, 'replayed');

  // 5. Contract probe endpoint verifies all three guards cleanly in-process
  const probeRes = await fetch(`${baseUrl}/specs/contract-probe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(probeRes.status, 200);
  const probeBody = await probeRes.json();
  assert.equal(probeBody.max_duration_sec_guard.code, 'VALIDATION_ERROR');
  assert.equal(probeBody.heavy_geojson_guard.code, 'INVALID_GEOJSON');
  assert.equal(probeBody.idempotency_replay_guard.first_call.status, 'applied');
  assert.equal(probeBody.idempotency_replay_guard.second_call.status, 'replayed');
});

test('Full 10-point Red Team penetration suite: IDOR, RBAC escalation, replay nonce, OTA, sync tamper, anti-spam & audit route', async () => {
  // 1. Device IDOR blocked (RTK-FOREIGN-99 belongs to org-foreign-999)
  const deviceIdorRes = await fetch(`${baseUrl}/devices/RTK-FOREIGN-99/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify({ command_type: 'SYNC_GUIDANCE', max_duration_sec: 300, payload: {} }),
  });
  assert.equal(deviceIdorRes.status, 403);
  const deviceIdorBody = await deviceIdorRes.json();
  assert.equal(deviceIdorBody.code, 'IDOR_DEVICE_MISMATCH');

  // 2. Operator escalation blocked on /security/settings and /users
  const opSecRes = await fetch(`${baseUrl}/security/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({ enforce_mtls: false }),
  });
  assert.equal(opSecRes.status, 403);
  assert.equal((await opSecRes.json()).code, 'ROLE_ESCALATION_BLOCKED');

  const opUsersRes = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({ full_name: 'Rogue Admin', email: 'rogue@test.dz', role: 'owner' }),
  });
  assert.equal(opUsersRes.status, 403);

  // 3. Command replay nonce blocked (409 REPLAY_DETECTED)
  const noncePayload = {
    command_type: 'VALVE_SCHEDULE',
    max_duration_sec: 600,
    nonce: 'nonce-valve-mila-9988',
    payload: { zone: 'Z-01' },
  };
  const cmdFirst = await fetch(`${baseUrl}/devices/VALVE-MILA-02/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify(noncePayload),
  });
  assert.equal(cmdFirst.status, 202);

  const cmdReplay = await fetch(`${baseUrl}/devices/VALVE-MILA-02/commands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify(noncePayload),
  });
  assert.equal(cmdReplay.status, 409);
  assert.equal((await cmdReplay.json()).code, 'REPLAY_DETECTED');

  // 4. Firmware OTA rejects downgrade and open JTAG
  const otaBadRes = await fetch(`${baseUrl}/devices/RTK-MILA-01/ota`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'owner' },
    body: JSON.stringify({
      target_version: '2.0.0',
      ed25519_signature: 'a'.repeat(128),
      jtag_swd_disabled: true,
    }),
  });
  assert.equal(otaBadRes.status, 400);
  assert.equal((await otaBadRes.json()).code, 'OTA_SECURITY_REJECTED');

  // 5. Offline batch sync blocks SQLite payload tamper & cross-org parcel IDOR
  const tamperedSync = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'operator' },
    body: JSON.stringify({
      client_device_id: 'android-field-02',
      operations: [
        {
          idempotency_key: '22222222-3333-4444-8555-666666666666',
          entity_type: 'field_operation',
          action: 'create',
          payload: { water_m3: 999 },
          payload_checksum: '0'.repeat(64),
          recorded_at: '2026-12-08T13:00:00.000Z',
        },
      ],
    }),
  });
  assert.equal(tamperedSync.status, 400);
  assert.equal((await tamperedSync.json()).code, 'TAMPERED_PAYLOAD');

  const foreignParcelSync = await fetch(`${baseUrl}/sync/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-org-id': 'org-foreign-999',
      'x-user-role': 'operator',
    },
    body: JSON.stringify({
      client_device_id: 'android-foreign-01',
      operations: [
        {
          idempotency_key: '33333333-4444-4555-8666-777777777777',
          entity_type: 'field_operation',
          action: 'create',
          payload: { parcel_id: 'parcel-mila', note: 'Cross-tenant injection' },
          recorded_at: '2026-12-08T13:05:00.000Z',
        },
      ],
    }),
  });
  assert.equal(foreignParcelSync.status, 403);
  assert.equal((await foreignParcelSync.json()).code, 'IDOR_PARCEL_MISMATCH');

  // 6. Public quote endpoint rejects honeypot/injection spam
  const spamQuoteRes = await fetch(`${baseUrl}/public/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Spam Bot',
      contact: '+213550000001',
      region: 'Mila',
      crop_type: 'olive',
      area_hectares: 15,
      primary_challenge: '<script>alert(1)</script> injection test',
    }),
  });
  assert.equal(spamQuoteRes.status, 400);
  assert.equal((await spamQuoteRes.json()).code, 'SUSPICIOUS_INPUT');

  // 7. /specs/redteam-audit executes all 10 checklist controls and returns 10/10 PASS
  const auditRes = await fetch(`${baseUrl}/specs/redteam-audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(auditRes.status, 200);
  const auditBody = await auditRes.json();
  assert.equal(auditBody.totalChecks, 10);
  assert.equal(auditBody.passedCount, 10);
  assert.ok(auditBody.checks.every((c: { passed: boolean }) => c.passed === true));
});
