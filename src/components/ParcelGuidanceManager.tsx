import React, { useCallback, useEffect, useState } from 'react';
import { Compass, Lock, Plus, RefreshCw } from 'lucide-react';
import { FarmParcel } from '../data/farmData';
import { TranslationBundle } from '../i18n/translations';
import { RbacCapabilities, UserRole } from '../utils/agtechCalculations';

export type GuidanceLineType = 'AB' | 'A_PLUS' | 'CONTOUR' | 'CURVE';

export interface GuidanceLineRecord {
  id: string;
  organization_id: string;
  parcel_id: string;
  name: string;
  line_type: GuidanceLineType;
  heading_deg: number;
  swath_width_m: number;
  rtk_accuracy_cm: number;
  coordinates: Array<[number, number, number]>;
  client_sync_id?: string;
  syncState?: 'synced' | 'queued-offline' | 'replayed';
}

interface ParcelGuidanceManagerProps {
  t: TranslationBundle;
  parcel: FarmParcel;
  role: UserRole;
  capabilities: RbacCapabilities;
  isOnline: boolean;
}

const ORG_ID = 'org-dz-agtech-001';

export const ParcelGuidanceManager: React.FC<ParcelGuidanceManagerProps> = ({
  t,
  parcel,
  role,
  capabilities,
  isOnline,
}) => {
  const [lines, setLines] = useState<GuidanceLineRecord[]>([]);
  const [queuedLines, setQueuedLines] = useState<GuidanceLineRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  const [name, setName] = useState<string>('');
  const [lineType, setLineType] = useState<GuidanceLineType>('AB');
  const [swathWidth, setSwathWidth] = useState<string>('6.0');
  const [headingDeg, setHeadingDeg] = useState<string>('118');
  const [validationError, setValidationError] = useState<string | null>(null);

  const canWriteGuidance =
    role !== 'auditor' && (capabilities.canCalibrateRtk || capabilities.canModifyThresholds);

  const fetchParcelLines = useCallback(async (parcelId: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/parcels/${encodeURIComponent(parcelId)}/guidance-lines`, {
        headers: { 'x-org-id': ORG_ID, 'x-user-role': role },
      });
      if (res.ok) {
        const data = (await res.json()) as { lines?: GuidanceLineRecord[] };
        setLines(
          (data.lines ?? []).map((line) => ({
            ...line,
            syncState: 'synced',
          })),
        );
      } else {
        setLines([]);
      }
    } catch {
      // Retain graceful empty state when offline
    } finally {
      setIsLoading(false);
    }
  }, [role]);

  useEffect(() => {
    fetchParcelLines(parcel.id);
    setValidationError(null);
  }, [parcel.id, fetchParcelLines]);

  const buildSampleCoords = (heading: number): Array<[number, number, number]> => {
    const rad = (heading * Math.PI) / 180;
    const baseLon = 6.245;
    const baseLat = 36.445;
    return [
      [Number(baseLon.toFixed(5)), Number(baseLat.toFixed(5)), 482.5],
      [
        Number((baseLon + Math.sin(rad) * 0.004).toFixed(5)),
        Number((baseLat + Math.cos(rad) * 0.004).toFixed(5)),
        483.1,
      ],
    ];
  };

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteGuidance) return;

    const trimmedName = name.trim();
    const swath = Number(swathWidth);
    const heading = Number(headingDeg);

    if (
      trimmedName.length < 2 ||
      trimmedName.length > 120 ||
      !Number.isFinite(swath) ||
      swath < 0.2 ||
      swath > 60 ||
      !Number.isFinite(heading) ||
      heading < 0 ||
      heading > 360
    ) {
      setValidationError(t.command.guidanceManager.validationError);
      return;
    }

    setValidationError(null);
    const clientSyncId = `sync-${parcel.id}-${Date.now().toString(36)}`;
    const coords = buildSampleCoords(heading);

    if (!isOnline) {
      const offlineRecord: GuidanceLineRecord = {
        id: `LOCAL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        organization_id: ORG_ID,
        parcel_id: parcel.id,
        name: trimmedName,
        line_type: lineType,
        heading_deg: heading,
        swath_width_m: swath,
        rtk_accuracy_cm: 1.8,
        coordinates: coords,
        client_sync_id: clientSyncId,
        syncState: 'queued-offline',
      };
      setQueuedLines((prev) => [offlineRecord, ...prev]);
      setName('');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/parcels/${encodeURIComponent(parcel.id)}/guidance-lines`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-org-id': ORG_ID,
          'x-user-role': role,
        },
        body: JSON.stringify({
          name: trimmedName,
          line_type: lineType,
          swath_width_m: swath,
          heading_deg: heading,
          coordinates: coords,
          client_sync_id: clientSyncId,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          line: GuidanceLineRecord;
          idempotent_replay?: boolean;
        };
        const syncedLine: GuidanceLineRecord = {
          ...data.line,
          syncState: data.idempotent_replay ? 'replayed' : 'synced',
        };
        setLines((prev) => [syncedLine, ...prev.filter((l) => l.id !== syncedLine.id)]);
        setName('');
      } else {
        setValidationError(t.command.guidanceManager.validationError);
      }
    } catch {
      const fallbackRecord: GuidanceLineRecord = {
        id: `LOCAL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        organization_id: ORG_ID,
        parcel_id: parcel.id,
        name: trimmedName,
        line_type: lineType,
        heading_deg: heading,
        swath_width_m: swath,
        rtk_accuracy_cm: 1.8,
        coordinates: coords,
        client_sync_id: clientSyncId,
        syncState: 'queued-offline',
      };
      setQueuedLines((prev) => [fallbackRecord, ...prev]);
      setName('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetryQueued = async () => {
    if (!isOnline || isRetrying || !canWriteGuidance) return;
    const pendingForParcel = queuedLines.filter((l) => l.parcel_id === parcel.id);
    if (pendingForParcel.length === 0) return;

    setIsRetrying(true);
    try {
      const syncedIds = new Set<string>();
      const newlySynced: GuidanceLineRecord[] = [];
      for (const item of pendingForParcel) {
        const res = await fetch(`/api/v1/parcels/${encodeURIComponent(parcel.id)}/guidance-lines`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-org-id': ORG_ID,
            'x-user-role': role,
          },
          body: JSON.stringify({
            name: item.name,
            line_type: item.line_type,
            swath_width_m: item.swath_width_m,
            heading_deg: item.heading_deg,
            coordinates: item.coordinates,
            client_sync_id: item.client_sync_id,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            line: GuidanceLineRecord;
            idempotent_replay?: boolean;
          };
          syncedIds.add(item.id);
          newlySynced.push({
            ...data.line,
            syncState: data.idempotent_replay ? 'replayed' : 'synced',
          });
        }
      }
      if (syncedIds.size > 0) {
        setQueuedLines((prev) => prev.filter((item) => !syncedIds.has(item.id)));
        setLines((prev) => [...newlySynced, ...prev]);
      }
    } finally {
      setIsRetrying(false);
    }
  };

  const parcelQueued = queuedLines.filter((l) => l.parcel_id === parcel.id);
  const displayedLines = [...parcelQueued, ...lines];

  return (
    <section
      className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5 shadow-xs"
      data-testid="parcel-guidance-manager"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#1B7A4B]" />
            <h2 className="text-lg font-display font-bold text-[#0F172A]">
              {t.command.guidanceManager.title}
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#475569]">{t.command.guidanceManager.subtitle}</p>
        </div>

        {parcelQueued.length > 0 && (
          <button
            type="button"
            data-testid="retry-queued-guidance-btn"
            disabled={!isOnline || isRetrying || !canWriteGuidance}
            onClick={handleRetryQueued}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              isOnline && canWriteGuidance
                ? 'bg-[#D9822B] hover:bg-[#9A5B1A] text-white cursor-pointer'
                : 'bg-[#EEF3F0] text-[#64748B] cursor-not-allowed'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
            <span>
              {t.command.guidanceManager.retryQueuedBtn} ({parcelQueued.length})
            </span>
          </button>
        )}
      </div>

      {/* Add AB Guidance Line Form */}
      <form
        onSubmit={handleAddLine}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-4">
          <label htmlFor="ab-line-name" className="block text-xs font-medium text-[#475569] mb-1">
            {t.command.guidanceManager.lineNameLabel}
          </label>
          <input
            id="ab-line-name"
            data-testid="ab-line-name-input"
            type="text"
            disabled={!canWriteGuidance}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              canWriteGuidance
                ? t.command.guidanceManager.lineNamePlaceholder
                : t.command.guidanceManager.auditorLocked
            }
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] min-h-[42px] disabled:bg-[#F7F9F8] disabled:text-[#64748B] focus:outline-2 focus:outline-[#1B7A4B]"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="ab-line-type" className="block text-xs font-medium text-[#475569] mb-1">
            {t.command.guidanceManager.lineTypeLabel}
          </label>
          <select
            id="ab-line-type"
            disabled={!canWriteGuidance}
            value={lineType}
            onChange={(e) => setLineType(e.target.value as GuidanceLineType)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] min-h-[42px] disabled:bg-[#F7F9F8] focus:outline-2 focus:outline-[#1B7A4B]"
          >
            {(['AB', 'A_PLUS', 'CONTOUR', 'CURVE'] as GuidanceLineType[]).map((lt) => (
              <option key={lt} value={lt}>
                {t.command.guidanceManager.lineTypes[lt]}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="ab-line-swath" className="block text-xs font-medium text-[#475569] mb-1">
            {t.command.guidanceManager.swathWidthLabel}
          </label>
          <input
            id="ab-line-swath"
            data-testid="ab-line-swath-input"
            type="number"
            step="0.1"
            min="0.2"
            max="60"
            disabled={!canWriteGuidance}
            value={swathWidth}
            onChange={(e) => setSwathWidth(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A] min-h-[42px] disabled:bg-[#F7F9F8] focus:outline-2 focus:outline-[#1B7A4B]"
          />
        </div>

        <div className="lg:col-span-1">
          <label htmlFor="ab-line-heading" className="block text-xs font-medium text-[#475569] mb-1">
            {t.command.guidanceManager.headingLabel}
          </label>
          <input
            id="ab-line-heading"
            type="number"
            min="0"
            max="360"
            disabled={!canWriteGuidance}
            value={headingDeg}
            onChange={(e) => setHeadingDeg(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A] min-h-[42px] disabled:bg-[#F7F9F8] focus:outline-2 focus:outline-[#1B7A4B]"
          />
        </div>

        <div className="lg:col-span-2">
          <button
            type="submit"
            data-testid="add-ab-line-btn"
            disabled={!canWriteGuidance || isSaving}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold min-h-[42px] transition-colors whitespace-nowrap ${
              canWriteGuidance
                ? 'bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white cursor-pointer'
                : 'bg-[#EEF3F0] text-[#64748B] cursor-not-allowed'
            }`}
          >
            {!canWriteGuidance ? <Lock className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {isSaving ? t.command.guidanceManager.addingBtn : t.command.guidanceManager.addLineBtn}
            </span>
          </button>
        </div>
      </form>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {validationError}
        </p>
      )}

      {/* Guidance Lines Table / Loading / Empty State */}
      {isLoading ? (
        <div className="py-6 text-center text-sm text-[#475569]" data-testid="guidance-loading">
          {t.command.guidanceManager.loadingState}
        </div>
      ) : displayedLines.length === 0 ? (
        <div className="py-6 text-center text-sm text-[#475569] bg-[#F7F9F8] rounded-xl border border-dashed border-[#CBD5E1]">
          {t.command.guidanceManager.emptyState}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse" data-testid="guidance-lines-table">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs text-[#475569]">
                <th className="py-2 pe-3 text-start font-medium">{t.command.guidanceManager.colName}</th>
                <th className="py-2 pe-3 text-start font-medium">{t.command.guidanceManager.colType}</th>
                <th className="py-2 pe-3 text-end font-medium">{t.command.guidanceManager.colSwath}</th>
                <th className="py-2 pe-3 text-end font-medium">{t.command.guidanceManager.colHeading}</th>
                <th className="py-2 pe-3 text-start font-medium">{t.command.guidanceManager.colSyncId}</th>
                <th className="py-2 text-end font-medium">{t.command.guidanceManager.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F0]">
              {displayedLines.map((line) => (
                <tr key={`${line.id}-${line.client_sync_id ?? ''}`} className="h-11">
                  <td className="py-2.5 pe-3 font-medium text-[#0F172A] whitespace-nowrap">
                    {line.name}
                  </td>
                  <td className="py-2.5 pe-3 text-xs text-[#475569] whitespace-nowrap">
                    {t.command.guidanceManager.lineTypes[line.line_type] ?? line.line_type}
                  </td>
                  <td className="py-2.5 pe-3 text-end font-mono text-xs tabular-nums text-[#0F172A] whitespace-nowrap">
                    {line.swath_width_m.toFixed(1)} m
                  </td>
                  <td className="py-2.5 pe-3 text-end font-mono text-xs tabular-nums text-[#0F172A] whitespace-nowrap">
                    {line.heading_deg}°
                  </td>
                  <td className="py-2.5 pe-3 font-mono text-[11px] text-[#475569] whitespace-nowrap">
                    {line.client_sync_id || line.id}
                  </td>
                  <td className="py-2.5 text-end text-xs font-semibold whitespace-nowrap">
                    {line.syncState === 'queued-offline' ? (
                      <span className="text-[#9A5B1A] bg-[#FEF3C7] px-2 py-0.5 rounded-md">
                        {t.command.guidanceManager.queuedBadge}
                      </span>
                    ) : line.syncState === 'replayed' ? (
                      <span className="text-[#0F3D2E] bg-[#EEF3F0] px-2 py-0.5 rounded-md">
                        {t.command.guidanceManager.replayBadge}
                      </span>
                    ) : (
                      <span className="text-[#1B7A4B]">
                        {t.command.guidanceManager.syncedBadge}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
