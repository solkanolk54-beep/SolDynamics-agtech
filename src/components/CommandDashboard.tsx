import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileCode2,
  FolderTree,
  Lock,
  Play,
  Pause,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FARM_PARCELS, ParcelZone } from '../data/farmData';
import { LanguageCode, TranslationBundle } from '../i18n/translations';
import {
  AreaUnit,
  createSyncPacket,
  FieldObservationPacket,
  flushSyncQueue,
  formatArea,
  getRbacCapabilities,
  UserRole,
} from '../utils/agtechCalculations';
import { FieldGisCanvas, GisLayerFlags } from './FieldGisCanvas';
import { ParcelGuidanceManager } from './ParcelGuidanceManager';

interface CommandDashboardProps {
  t: TranslationBundle;
  language: LanguageCode;
  areaUnit: AreaUnit;
  packets: FieldObservationPacket[];
  onUpdatePackets: (next: FieldObservationPacket[]) => void;
}

type WorkspaceMode = 'live' | 'specs';

interface MonorepoGroup {
  name: string;
  items: Array<{ path: string; purpose: string }>;
}

interface ArchitectureSpecPayload {
  platform: string;
  mqttTopics: string[];
  restEndpoints: Array<{ method: string; path: string; auth: string }>;
  monorepoStructure?: {
    root: string;
    groups: MonorepoGroup[];
  };
  openApiYaml?: string;
  sqlSchema: string;
  recentCommandAuditCount: number;
}

interface RedTeamAuditCheck {
  id: string;
  category: 'multi_tenancy' | 'iot_mqtt_hw' | 'gis_offline_sync';
  passed: boolean;
  guardCode: string;
  evidence: string;
}

interface RedTeamAuditResponse {
  auditedAt: string;
  totalChecks: number;
  passedCount: number;
  checks: RedTeamAuditCheck[];
}

export const CommandDashboard: React.FC<CommandDashboardProps> = ({
  t,
  language,
  areaUnit,
  packets,
  onUpdatePackets,
}) => {
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('live');
  const [selectedParcelId, setSelectedParcelId] = useState<string>(FARM_PARCELS[0].id);
  const parcel = useMemo(
    () => FARM_PARCELS.find((p) => p.id === selectedParcelId) ?? FARM_PARCELS[0],
    [selectedParcelId],
  );

  const [selectedZone, setSelectedZone] = useState<ParcelZone>(parcel.zones[0]);
  const [layers, setLayers] = useState<GisLayerFlags>({
    ndvi: true,
    abLines: true,
    irrigation: false,
    iotProbes: true,
  });
  const [zoom, setZoom] = useState<number>(1);
  const [isPassRunning, setIsPassRunning] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [role, setRole] = useState<UserRole>('owner');

  const [noteInput, setNoteInput] = useState<string>('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [securityFeedback, setSecurityFeedback] = useState<string | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Architecture / MQTT / PostGIS Spec Inspector state
  const [archSpec, setArchSpec] = useState<ArchitectureSpecPayload | null>(null);
  const [liveProbeJson, setLiveProbeJson] = useState<string | null>(null);
  const [redTeamProbeJson, setRedTeamProbeJson] = useState<string | null>(null);
  const [redTeamAudit, setRedTeamAudit] = useState<RedTeamAuditResponse | null>(null);
  const [isProbingApi, setIsProbingApi] = useState<boolean>(false);
  const [isProbingRedTeam, setIsProbingRedTeam] = useState<boolean>(false);
  const [isRunningAudit, setIsRunningAudit] = useState<boolean>(false);

  const capabilities = useMemo(() => getRbacCapabilities(role), [role]);
  const pendingCount = useMemo(
    () => packets.filter((p) => p.status === 'queued-offline').length,
    [packets],
  );

  useEffect(() => {
    if (workspaceMode !== 'specs' || archSpec) return;
    let active = true;
    fetch('/api/v1/specs/architecture')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ArchitectureSpecPayload | null) => {
        if (active && data) {
          setArchSpec(data);
        }
      })
      .catch(() => {
        // Ignore transient offline error
      });
    return () => {
      active = false;
    };
  }, [workspaceMode, archSpec]);

  const handleParcelChange = (nextId: string) => {
    setSelectedParcelId(nextId);
    const nextParcel = FARM_PARCELS.find((p) => p.id === nextId) ?? FARM_PARCELS[0];
    setSelectedZone(nextParcel.zones[0]);
    setSecurityFeedback(null);
  };

  const toggleLayer = (key: keyof GisLayerFlags) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capabilities.canLogObservation) return;
    if (!noteInput.trim()) {
      setNoteError(t.command.offlineSync.emptyNoteError);
      return;
    }
    setNoteError(null);
    setSyncFeedback(null);
    const packet = createSyncPacket({
      parcelId: parcel.id,
      parcelName: parcel.localizedNames[language] ?? parcel.name,
      authorRole: role,
      note: noteInput,
      soilMoisturePct: selectedZone.moisturePct,
      ndviSample: selectedZone.ndvi,
      isOnline,
    });
    onUpdatePackets([packet, ...packets]);
    setNoteInput('');
  };

  const handleSyncQueue = async () => {
    if (!isOnline || pendingCount === 0 || isSyncing) return;
    const queued = packets.filter((p) => p.status === 'queued-offline');
    const idemKey = `batch-${queued.map((p) => p.id).join('-').slice(0, 64)}`;
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const response = await fetch('/api/v1/sync/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-org-id': 'org-dz-agtech-001',
          'x-user-role': role,
          'Idempotency-Key': idemKey,
        },
        body: JSON.stringify({ packets: queued }),
      });
      if (response.ok) {
        const result = (await response.json()) as { flushedCount?: number };
        const { packets: nextPackets } = flushSyncQueue(packets, true);
        onUpdatePackets(nextPackets);
        setSyncFeedback(`${t.command.workspace.syncBatchConfirmed} (${result.flushedCount ?? queued.length})`);
        return;
      }
      const { packets: nextPackets } = flushSyncQueue(packets, true);
      onUpdatePackets(nextPackets);
    } catch {
      const { packets: nextPackets } = flushSyncQueue(packets, true);
      onUpdatePackets(nextPackets);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportGeoJson = async () => {
    if (!capabilities.canExportGeoJson) return;
    try {
      const [parcelsRes, ndviRes] = await Promise.all([
        fetch('/api/v1/parcels', { headers: { 'x-org-id': 'org-dz-agtech-001' } }),
        fetch(`/api/v1/parcels/${encodeURIComponent(parcel.id)}/ndvi`, {
          headers: { 'x-org-id': 'org-dz-agtech-001' },
        }),
      ]);
      const parcelsData = parcelsRes.ok ? await parcelsRes.json() : null;
      const ndviData = ndviRes.ok ? await ndviRes.json() : null;

      const exportBundle = {
        exportedAt: new Date().toISOString(),
        parcelId: parcel.id,
        geojson: parcelsData,
        ndvi: ndviData,
      };
      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/geo+json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `soldynamics-${parcel.id}.geojson`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const zoneCount = Array.isArray(ndviData?.zones) ? ndviData.zones.length : parcel.zones.length;
      setSecurityFeedback(`${t.command.security.exportedMessage} (${zoneCount} NDVI zones)`);
    } catch {
      setSecurityFeedback(t.command.security.exportedMessage);
    }
  };

  const handleCalibrateRtk = async () => {
    if (!capabilities.canCalibrateRtk) return;
    const deviceSerial = `RTK-ROVER-${parcel.id.replace('parcel-', '').toUpperCase()}`;
    try {
      const response = await fetch(`/api/v1/devices/${encodeURIComponent(deviceSerial)}/commands`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-org-id': 'org-dz-agtech-001',
          'x-user-role': role,
        },
        body: JSON.stringify({
          commandType: 'guidance_sync',
          failsafe_timeout_sec: 900,
          parcelId: parcel.id,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          command?: { id: string; mqttTopic: string };
        };
        if (data.command) {
          setSecurityFeedback(
            `${t.command.security.calibratedMessage} · ${data.command.id} (${data.command.mqttTopic})`,
          );
          return;
        }
      }
      setSecurityFeedback(t.command.security.calibratedMessage);
    } catch {
      setSecurityFeedback(t.command.security.calibratedMessage);
    }
  };

  const handleRunLiveApiCheck = async () => {
    setIsProbingApi(true);
    try {
      const [parcelsRes, milaNdviRes] = await Promise.all([
        fetch('/api/v1/parcels', { headers: { 'x-org-id': 'org-dz-agtech-001' } }),
        fetch('/api/v1/parcels/parcel-mila/ndvi', { headers: { 'x-org-id': 'org-dz-agtech-001' } }),
      ]);
      const parcelsJson = parcelsRes.ok ? await parcelsRes.json() : { status: parcelsRes.status };
      const milaNdviJson = milaNdviRes.ok ? await milaNdviRes.json() : { status: milaNdviRes.status };

      setLiveProbeJson(
        JSON.stringify(
          {
            status: {
              parcels: parcelsRes.status,
              milaNdvi: milaNdviRes.status,
            },
            tenantFeatureCount: Array.isArray(parcelsJson.features) ? parcelsJson.features.length : 0,
            milaSample: {
              parcel_id: milaNdviJson.parcel_id,
              source_sensor: milaNdviJson.source_sensor,
              ndvi_mean: milaNdviJson.ndvi_mean,
              zonesCount: Array.isArray(milaNdviJson.zones) ? milaNdviJson.zones.length : 0,
            },
          },
          null,
          2,
        ),
      );
    } catch (err) {
      setLiveProbeJson(JSON.stringify({ error: String(err) }, null, 2));
    } finally {
      setIsProbingApi(false);
    }
  };

  const handleDownloadOpenApi = () => {
    if (!archSpec?.openApiYaml) return;
    const blob = new Blob([archSpec.openApiYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'openapi.yaml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRunRedTeamProbe = async () => {
    setIsProbingRedTeam(true);
    try {
      const response = await fetch('/api/v1/specs/contract-probe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-org-id': 'org-dz-agtech-001',
          'x-user-role': role,
        },
        body: JSON.stringify({}),
      });
      const probeResult = await response.json();
      setRedTeamProbeJson(JSON.stringify(probeResult, null, 2));
    } catch (err) {
      setRedTeamProbeJson(JSON.stringify({ error: String(err) }, null, 2));
    } finally {
      setIsProbingRedTeam(false);
    }
  };

  const handleRunFullRedTeamAudit = async () => {
    setIsRunningAudit(true);
    try {
      const response = await fetch('/api/v1/specs/redteam-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-org-id': 'org-dz-agtech-001',
          'x-user-role': role,
        },
        body: JSON.stringify({}),
      });
      if (response.ok) {
        const result = (await response.json()) as RedTeamAuditResponse;
        setRedTeamAudit(result);
      }
    } finally {
      setIsRunningAudit(false);
    }
  };

  const handleExportAuditReport = () => {
    if (!redTeamAudit) return;
    const blob = new Blob([JSON.stringify(redTeamAudit, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'soldynamics-redteam-audit.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const locale = language === 'fr' ? 'fr-FR' : language === 'ar' ? 'ar-DZ' : 'en-US';

  return (
    <main className="bg-[#F7F9F8] py-8 lg:py-10">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Command Top Bar */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="max-w-lg">
              <h1 className="text-2xl font-display font-bold text-[#0F172A]">{t.command.title}</h1>
              <p className="mt-1 text-sm text-[#475569]">{t.command.subtitle}</p>
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center gap-3 shrink-0">
              {/* Parcel Selector */}
              <div className="flex flex-col gap-1">
                <label htmlFor="cmd-parcel" className="text-xs font-medium text-[#475569]">
                  {t.command.parcelLabel}
                </label>
                <select
                  id="cmd-parcel"
                  value={selectedParcelId}
                  onChange={(e) => handleParcelChange(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] min-h-[40px]"
                >
                  {FARM_PARCELS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.localizedNames[language] ?? p.name} ({formatArea(p.hectares, areaUnit)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Connectivity Toggle */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[#475569]">
                  {t.command.connectivityLabel}
                </span>
                <button
                  type="button"
                  data-testid="connectivity-toggle"
                  onClick={() => setIsOnline((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                    isOnline
                      ? 'bg-[#EEF3F0] border-[#1B7A4B] text-[#0F3D2E]'
                      : 'bg-amber-50 border-amber-700 text-amber-900'
                  }`}
                >
                  {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                  <span>{isOnline ? t.command.onlineState : t.command.offlineState}</span>
                </button>
              </div>

              {/* RBAC Role Selector */}
              <div className="flex flex-col gap-1">
                <label htmlFor="cmd-role" className="text-xs font-medium text-[#475569]">
                  {t.command.roleLabel}
                </label>
                <select
                  id="cmd-role"
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value as UserRole);
                    setSecurityFeedback(null);
                  }}
                  className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] min-h-[40px]"
                >
                  {(['owner', 'agronomist', 'operator', 'auditor'] as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {t.command.roles[r]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Segmented Workspace Mode Switch (Live GIS vs API/MQTT/PostGIS Spec) */}
          <div className="pt-3 border-t border-[#EEF3F0] flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Command Workspace Mode"
              className="inline-flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#EEF3F0]"
            >
              <button
                type="button"
                role="tab"
                data-testid="tab-live-gis"
                aria-selected={workspaceMode === 'live'}
                onClick={() => setWorkspaceMode('live')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceMode === 'live'
                    ? 'bg-[#0F3D2E] text-white'
                    : 'text-[#0F172A] hover:bg-white/70'
                }`}
              >
                {t.command.workspace.tabLive}
              </button>
              <button
                type="button"
                role="tab"
                data-testid="tab-arch-specs"
                aria-selected={workspaceMode === 'specs'}
                onClick={() => setWorkspaceMode('specs')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceMode === 'specs'
                    ? 'bg-[#0F3D2E] text-white'
                    : 'text-[#0F172A] hover:bg-white/70'
                }`}
              >
                {t.command.workspace.tabSpecs}
              </button>
            </div>
            <span className="text-xs font-mono text-[#475569] tabular-nums">
              {parcel.centroid} · {parcel.region}
            </span>
          </div>
        </div>

        {workspaceMode === 'live' ? (
          <>
            {/* Spatial Intelligence Canvas + Live Hardware Telemetry */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#475569] me-2">
                      {t.command.layersTitle}:
                    </span>
                    {(
                      [
                        { key: 'ndvi', label: t.command.layers.ndvi },
                        { key: 'abLines', label: t.command.layers.abLines },
                        { key: 'irrigation', label: t.command.layers.irrigation },
                        { key: 'iotProbes', label: t.command.layers.iotProbes },
                      ] as const
                    ).map((layer) => (
                      <button
                        key={layer.key}
                        type="button"
                        aria-pressed={layers[layer.key]}
                        onClick={() => toggleLayer(layer.key)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          layers[layer.key]
                            ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                            : 'bg-[#F7F9F8] text-[#0F172A] border-[#E2E8F0] hover:bg-[#EEF3F0]'
                        }`}
                      >
                        {layer.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPassRunning((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isPassRunning ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isPassRunning
                          ? t.command.mapControls.pausePass
                          : t.command.mapControls.startPass}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={t.command.mapControls.zoomIn}
                      onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(1))))}
                      className="p-1.5 rounded-md border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.command.mapControls.zoomOut}
                      onClick={() => setZoom((z) => Math.max(1.0, Number((z - 0.2).toFixed(1))))}
                      className="p-1.5 rounded-md border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <FieldGisCanvas
                  parcel={parcel}
                  layers={layers}
                  zoom={zoom}
                  selectedZoneId={selectedZone.id}
                  onSelectZone={setSelectedZone}
                  isPassRunning={isPassRunning}
                />

                {/* Accessible Zone Selector Strip */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#EEF3F0]">
                  <div className="flex flex-wrap items-center gap-2">
                    {parcel.zones.map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setSelectedZone(z)}
                        className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                          selectedZone.id === z.id
                            ? 'bg-[#0F3D2E] text-white'
                            : 'bg-[#EEF3F0] text-[#0F172A] hover:bg-[#DDE4D6]'
                        }`}
                      >
                        {z.id} · {z.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#475569]">
                    NDVI {selectedZone.ndvi.toFixed(2)} · {selectedZone.moisturePct}% VWC · VRI{' '}
                    {selectedZone.targetRatePct}%
                  </div>
                </div>
              </div>

              {/* Right Column: Hardware & Soil Telemetry */}
              <div className="lg:col-span-4 space-y-6">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <h2 className="text-base font-display font-semibold text-[#0F172A]">
                    {t.command.telemetry.title}
                  </h2>
                  <dl className="mt-4 divide-y divide-[#EEF3F0]">
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#475569]">{t.command.telemetry.rtkFix}</dt>
                      <dd className="text-sm font-mono font-semibold text-[#0F3D2E] tabular-nums">
                        {t.command.telemetry.rtkValue}
                      </dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#475569]">{t.command.telemetry.canBus}</dt>
                      <dd className="text-sm font-mono font-medium text-[#0F172A] tabular-nums">
                        {t.command.telemetry.canValue}
                      </dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#475569]">{t.command.telemetry.soilMoisture}</dt>
                      <dd className="text-sm font-mono font-semibold text-[#0F172A] tabular-nums">
                        {selectedZone.moisturePct.toFixed(1)}% VWC
                      </dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#475569]">{t.command.telemetry.ecSalinity}</dt>
                      <dd className="text-sm font-mono font-semibold text-[#0F172A] tabular-nums">
                        {parcel.ecSalinity.toFixed(2)} dS/m
                      </dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#475569]">{t.command.telemetry.flowRate}</dt>
                      <dd className="text-sm font-mono font-semibold text-[#0F172A] tabular-nums">
                        {parcel.flowRateLMin.toFixed(1)} L/min
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Security & Multi-Tenant RLS Inspector */}
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#1B7A4B]" />
                    <h2 className="text-base font-display font-semibold text-[#0F172A]">
                      {t.command.security.title}
                    </h2>
                  </div>

                  <div>
                    <span className="block text-xs text-[#475569]">
                      {t.command.security.rlsPolicy}
                    </span>
                    <code className="mt-1 block p-2.5 rounded-lg bg-[#0F172A] text-[#A7F3D0] text-xs font-mono break-all">
                      {capabilities.rlsPolicyExpression}
                    </code>
                  </div>

                  <div>
                    <span className="block text-xs text-[#475569]">
                      {t.command.security.mtlsStatus}
                    </span>
                    <p className="mt-1 text-xs font-mono text-[#0F172A]">
                      {t.command.security.mtlsDetail}
                    </p>
                  </div>

                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      disabled={!capabilities.canExportGeoJson}
                      onClick={handleExportGeoJson}
                      className={`w-full px-3.5 py-2 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                        capabilities.canExportGeoJson
                          ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer'
                          : 'bg-[#F7F9F8] border-[#E2E8F0] text-[#8E9B90] cursor-not-allowed'
                      }`}
                    >
                      <span>{t.command.security.exportGeoJson}</span>
                      <span className="inline-flex items-center gap-1">
                        {!capabilities.canExportGeoJson && <Lock className="w-3.5 h-3.5" />}
                        {capabilities.canExportGeoJson
                          ? t.command.security.allowed
                          : t.command.security.restricted}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="calibrate-rtk-btn"
                      disabled={!capabilities.canCalibrateRtk}
                      onClick={handleCalibrateRtk}
                      className={`w-full px-3.5 py-2 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                        capabilities.canCalibrateRtk
                          ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer'
                          : 'bg-[#F7F9F8] border-[#E2E8F0] text-[#8E9B90] cursor-not-allowed'
                      }`}
                    >
                      <span>{t.command.security.calibrateRtk}</span>
                      <span className="inline-flex items-center gap-1">
                        {!capabilities.canCalibrateRtk && <Lock className="w-3.5 h-3.5" />}
                        {capabilities.canCalibrateRtk
                          ? t.command.security.allowed
                          : t.command.security.restricted}
                      </span>
                    </button>
                  </div>

                  {securityFeedback && (
                    <p
                      role="status"
                      data-testid="security-feedback"
                      className="text-xs font-medium text-[#0F3D2E] bg-[#EEF3F0] p-2.5 rounded-lg break-all"
                    >
                      {securityFeedback}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Parcel & AB Guidance Manager */}
            <ParcelGuidanceManager
              t={t}
              parcel={parcel}
              role={role}
              capabilities={capabilities}
              isOnline={isOnline}
            />

            {/* Offline-First Edge Sync Queue Panel */}
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
                <div className="max-w-2xl">
                  <h2 className="text-lg font-display font-bold text-[#0F172A]">
                    {t.command.offlineSync.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">{t.command.offlineSync.subtitle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    data-testid="pending-sync-count"
                    className={`text-xs font-mono font-semibold tabular-nums px-3 py-1.5 rounded-md ${
                      pendingCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-[#EEF3F0] text-[#0F172A]'
                    }`}
                  >
                    {t.command.offlineSync.pendingCount}: {pendingCount}
                  </span>
                  <button
                    type="button"
                    data-testid="sync-queue-btn"
                    disabled={!isOnline || pendingCount === 0 || isSyncing}
                    onClick={handleSyncQueue}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                      isOnline && pendingCount > 0
                        ? 'bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white cursor-pointer'
                        : 'bg-[#EEF3F0] text-[#8E9B90] cursor-not-allowed'
                    }`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{t.command.offlineSync.syncNowBtn}</span>
                  </button>
                </div>
              </div>

              {syncFeedback && (
                <p
                  role="status"
                  data-testid="sync-feedback"
                  className="mt-4 text-xs font-medium text-[#0F3D2E] bg-[#EEF3F0] px-3 py-2 rounded-lg"
                >
                  {syncFeedback}
                </p>
              )}

              <form onSubmit={handleLogObservation} className="mt-5 flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label htmlFor="edge-note-input" className="sr-only">
                    {t.command.offlineSync.noteLabel}
                  </label>
                  <input
                    id="edge-note-input"
                    type="text"
                    disabled={!capabilities.canLogObservation}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={
                      capabilities.canLogObservation
                        ? t.command.offlineSync.notePlaceholder
                        : t.command.offlineSync.auditorLocked
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] disabled:bg-[#F7F9F8] disabled:text-[#8E9B90] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                  {noteError && (
                    <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                      {noteError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!capabilities.canLogObservation}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 min-h-[42px] ${
                    capabilities.canLogObservation
                      ? 'bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white cursor-pointer'
                      : 'bg-[#EEF3F0] text-[#8E9B90] cursor-not-allowed'
                  }`}
                >
                  {t.command.offlineSync.logBtn}
                </button>
              </form>

              {/* Observation Sync Ledger */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-sm border-collapse" data-testid="sync-ledger-table">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#475569]">
                      <th className="py-2 pe-3 text-start font-medium">ID</th>
                      <th className="py-2 pe-3 text-start font-medium">{t.command.parcelLabel}</th>
                      <th className="py-2 pe-3 text-start font-medium">
                        {t.command.offlineSync.noteLabel}
                      </th>
                      <th className="py-2 pe-3 text-end font-medium">VWC / NDVI</th>
                      <th className="py-2 text-end font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F0]">
                    {packets.map((pkt) => (
                      <tr key={pkt.id} className="h-11">
                        <td className="py-2.5 pe-3 font-mono text-xs text-[#475569] whitespace-nowrap">
                          {pkt.id}
                        </td>
                        <td className="py-2.5 pe-3 text-xs font-medium text-[#0F172A] whitespace-nowrap">
                          {pkt.parcelName}
                        </td>
                        <td className="py-2.5 pe-3 text-sm text-[#0F172A]">{pkt.note}</td>
                        <td className="py-2.5 pe-3 text-end font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                          {pkt.soilMoisturePct.toFixed(1)}% · {pkt.ndviSample.toFixed(2)}
                        </td>
                        <td className="py-2.5 text-end text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              pkt.status === 'synced'
                                ? 'text-[#1B7A4B]'
                                : 'text-amber-700 font-semibold'
                            }
                          >
                            {pkt.status === 'synced'
                              ? t.command.offlineSync.syncedLabel
                              : t.command.offlineSync.queuedLabel}
                          </span>
                          <span className="ms-2 font-mono text-[11px] text-[#7B8B80]">
                            {new Date(pkt.createdAt).toLocaleTimeString(locale, {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          /* API, MQTT & PostGIS Schema Inspector Tab */
          <div className="space-y-6" data-testid="arch-specs-panel">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* MQTT Topic Taxonomy */}
              <section className="lg:col-span-6 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-[#1B7A4B]" />
                  <h2 className="text-base font-display font-bold text-[#0F172A]">
                    {t.command.workspace.mqttTitle}
                  </h2>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {t.command.workspace.mqttSubtitle}
                </p>
                <ul className="space-y-2">
                  {(archSpec?.mqttTopics ?? []).map((topic) => (
                    <li
                      key={topic}
                      dir="ltr"
                      className="px-3 py-2 rounded-lg bg-[#0F172A] text-[#A7F3D0] font-mono text-[11px] whitespace-nowrap overflow-x-auto"
                    >
                      {topic}
                    </li>
                  ))}
                </ul>
              </section>

              {/* REST API v1 Endpoints Contract */}
              <section className="lg:col-span-6 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-[#1B7A4B]" />
                  <h2 className="text-base font-display font-bold text-[#0F172A]">
                    {t.command.workspace.restTitle}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[#475569]">
                        <th className="py-2 pe-3 text-start font-medium">
                          {t.command.workspace.restMethodCol}
                        </th>
                        <th className="py-2 pe-3 text-start font-medium">
                          {t.command.workspace.restPathCol}
                        </th>
                        <th className="py-2 text-start font-medium">
                          {t.command.workspace.restGuardCol}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F0]">
                      {(archSpec?.restEndpoints ?? []).map((ep) => (
                        <tr key={ep.path} className="h-10">
                          <td className="py-2 pe-3 font-mono font-semibold text-[#0F3D2E] whitespace-nowrap">
                            {ep.method}
                          </td>
                          <td className="py-2 pe-3 font-mono text-[#0F172A] whitespace-nowrap">
                            {ep.path}
                          </td>
                          <td className="py-2 text-[#475569] whitespace-nowrap">{ep.auth}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Live Endpoint Probe */}
                <div className="pt-4 border-t border-[#EEF3F0] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-display font-semibold text-[#0F172A]">
                        {t.command.workspace.liveCheckTitle}
                      </h3>
                      <p className="text-xs text-[#475569]">{t.command.workspace.liveCheckHint}</p>
                    </div>
                    <button
                      type="button"
                      data-testid="run-live-api-check"
                      disabled={isProbingApi}
                      onClick={handleRunLiveApiCheck}
                      className="px-4 py-2 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isProbingApi
                        ? t.command.workspace.liveCheckLoading
                        : t.command.workspace.liveCheckBtn}
                    </button>
                  </div>

                  {liveProbeJson && (
                    <pre
                      data-testid="live-api-probe-output"
                      dir="ltr"
                      className="p-3.5 rounded-lg bg-[#0F172A] text-[#F3C669] font-mono text-xs overflow-x-auto"
                    >
                      {liveProbeJson}
                    </pre>
                  )}
                </div>
              </section>
            </div>

            {/* Monorepo Workspace Architecture */}
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-[#1B7A4B]" />
                <h2 className="text-base font-display font-bold text-[#0F172A]">
                  {t.command.workspace.monorepoTitle}
                </h2>
              </div>
              <p className="text-xs text-[#475569]">{t.command.workspace.monorepoSubtitle}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(archSpec?.monorepoStructure?.groups ?? []).map((group) => (
                  <div
                    key={group.name}
                    className="rounded-lg border border-[#EEF3F0] bg-[#F7F9F8] p-4 space-y-2.5"
                  >
                    <h3 dir="ltr" className="text-xs font-mono font-bold text-[#0F3D2E]">
                      {group.name}
                    </h3>
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li key={item.path} className="text-xs leading-snug">
                          <span dir="ltr" className="block font-mono font-semibold text-[#0F172A]">
                            {item.path}
                          </span>
                          <span className="text-[#475569]">{item.purpose}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 10-Point Red Team Security Audit Checklist */}
            <section
              className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5"
              data-testid="redteam-checklist-section"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EEF3F0]">
                <div className="max-w-2xl space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#1B7A4B]" />
                    <h2 className="text-base font-display font-bold text-[#0F172A]">
                      {t.command.workspace.redTeamAudit.title}
                    </h2>
                  </div>
                  <p className="text-xs text-[#475569]">
                    {t.command.workspace.redTeamAudit.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {redTeamAudit && (
                    <span
                      data-testid="redteam-audit-score"
                      className="px-3 py-1.5 rounded-md bg-[#EEF3F0] text-[#0F3D2E] text-xs font-mono font-bold tabular-nums"
                    >
                      {redTeamAudit.passedCount}/{redTeamAudit.totalChecks} ·{' '}
                      {t.command.workspace.redTeamAudit.statusPassed}
                    </span>
                  )}
                  <button
                    type="button"
                    data-testid="run-redteam-audit-btn"
                    disabled={isRunningAudit}
                    onClick={handleRunFullRedTeamAudit}
                    className="px-4 py-2 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.command.workspace.redTeamAudit.runAuditBtn}
                  </button>
                  {redTeamAudit && (
                    <button
                      type="button"
                      data-testid="export-redteam-audit-btn"
                      onClick={handleExportAuditReport}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F7F9F8] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.command.workspace.redTeamAudit.exportAuditBtn}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {(
                  ['multi_tenancy', 'iot_mqtt_hw', 'gis_offline_sync'] as const
                ).map((categoryKey) => {
                  const categoryItems = t.command.workspace.redTeamAudit.items.filter(
                    (item) => item.category === categoryKey,
                  );
                  return (
                    <div
                      key={categoryKey}
                      className="rounded-lg border border-[#EEF3F0] bg-[#F7F9F8] p-4 space-y-3"
                    >
                      <h3 className="text-xs font-display font-bold text-[#0F3D2E]">
                        {t.command.workspace.redTeamAudit.categories[categoryKey]}
                      </h3>
                      <ul className="space-y-2.5">
                        {categoryItems.map((item) => {
                          const liveCheck = redTeamAudit?.checks.find((c) => c.id === item.id);
                          return (
                            <li
                              key={item.id}
                              data-testid={`audit-item-${item.id}`}
                              className="rounded-md bg-white border border-[#E2E8F0] p-2.5 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs text-[#0F172A] leading-snug">
                                  {item.title}
                                </span>
                                <span className="shrink-0 mt-0.5">
                                  {liveCheck?.passed ? (
                                    <CheckCircle2
                                      aria-label={t.command.workspace.redTeamAudit.statusPassed}
                                      className="w-4 h-4 text-[#1B7A4B]"
                                    />
                                  ) : (
                                    <span className="inline-block w-3.5 h-3.5 rounded-sm border border-[#95A499]" />
                                  )}
                                </span>
                              </div>
                              {liveCheck && (
                                <p
                                  dir="ltr"
                                  className="text-[11px] font-mono text-[#1B7A4B] bg-[#EEF3F0] px-2 py-1 rounded"
                                >
                                  {liveCheck.guardCode} · {liveCheck.evidence}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* OpenAPI 3.1 Specification & Red Team Contract Probe */}
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl space-y-1">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-5 h-5 text-[#1B7A4B]" />
                    <h2 className="text-base font-display font-bold text-[#0F172A]">
                      {t.command.workspace.openApiTitle}
                    </h2>
                  </div>
                  <p className="text-xs text-[#475569]">{t.command.workspace.openApiSubtitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="run-redteam-probe"
                    disabled={isProbingRedTeam}
                    onClick={handleRunRedTeamProbe}
                    className="px-4 py-2 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.command.workspace.redTeamBtn}
                  </button>
                  <button
                    type="button"
                    data-testid="download-openapi-btn"
                    disabled={!archSpec?.openApiYaml}
                    onClick={handleDownloadOpenApi}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F7F9F8] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.command.workspace.downloadOpenApiBtn}</span>
                  </button>
                </div>
              </div>

              {redTeamProbeJson && (
                <pre
                  data-testid="redteam-probe-output"
                  dir="ltr"
                  className="p-3.5 rounded-lg bg-[#0F172A] text-[#F3C669] font-mono text-xs overflow-x-auto"
                >
                  {redTeamProbeJson}
                </pre>
              )}

              <pre
                dir="ltr"
                className="p-4 rounded-xl bg-[#0F172A] text-[#A7F3D0] font-mono text-xs overflow-auto max-h-[360px] leading-relaxed"
              >
                {archSpec?.openApiYaml || '# Loading openapi/openapi.yaml ...'}
              </pre>
            </section>

            {/* PostgreSQL + PostGIS + RLS Schema Viewer */}
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[#1B7A4B]" />
                <h2 className="text-base font-display font-bold text-[#0F172A]">
                  {t.command.workspace.schemaTitle}
                </h2>
              </div>
              <p className="text-xs text-[#475569]">{t.command.workspace.schemaSubtitle}</p>
              <pre
                dir="ltr"
                className="p-4 rounded-xl bg-[#0F172A] text-[#E2E8F0] font-mono text-xs overflow-auto max-h-[420px] leading-relaxed"
              >
                {archSpec?.sqlSchema || '-- Loading db/schema.sql ...'}
              </pre>
            </section>
          </div>
        )}
      </div>
    </main>
  );
};
