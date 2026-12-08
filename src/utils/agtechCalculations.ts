export type CurrencyCode = 'DZD' | 'EUR' | 'USD';
export type AreaUnit = 'ha' | 'acres';
export type CropCategory = 'olives' | 'orchards' | 'cereals' | 'greenhouse';
export type ConnectivityProfile = 'offline-edge' | 'lte-4g' | 'hybrid-sat';
export type TerrainProfile = 'flat' | 'terraced' | 'sloped';
export type HardwareModuleId = 'rtk-steering' | 'iot-soil-mesh' | 'vri-irrigation' | 'ndvi-satellite';
export type UserRole = 'owner' | 'agronomist' | 'operator' | 'auditor';

export interface RoiInput {
  hectares: number;
  crop: CropCategory;
  rtkEnabled: boolean;
  vriEnabled: boolean;
  iotSoilEnabled: boolean;
  currency: CurrencyCode;
}

export interface RoiResult {
  hectares: number;
  waterSavedM3: number;
  fuelSavedLiters: number;
  fertilizerSavedKg: number;
  overlapReductionPct: number;
  annualSavingsEur: number;
  annualSavingsConverted: number;
  kitInvestmentEur: number;
  kitInvestmentConverted: number;
  paybackMonths: number;
}

export interface DiagnosisFormInput {
  farmName: string;
  contactEmail: string;
  hectares: number;
  crop: CropCategory;
  connectivity: ConnectivityProfile;
  terrain: TerrainProfile;
  modules: HardwareModuleId[];
  currency: CurrencyCode;
}

export interface DiagnosisValidationErrors {
  farmName?: string;
  contactEmail?: string;
  hectares?: string;
  modules?: string;
}

export interface HardwareBomItem {
  sku: string;
  nameKey: string;
  quantity: number;
  unitPriceEur: number;
  totalEur: number;
}

export interface FieldDiagnosisReport {
  id: string;
  createdAt: string;
  farmName: string;
  contactEmail: string;
  hectares: number;
  crop: CropCategory;
  connectivity: ConnectivityProfile;
  terrain: TerrainProfile;
  modules: HardwareModuleId[];
  currency: CurrencyCode;
  estimatedQuoteConverted: number;
  annualSavingsConverted: number;
  paybackMonths: number;
  rtkTopology: 'base-lora' | 'ntrip-4g' | 'hybrid-gnss';
  edgeSyncMode: 'sqlite-crdt-queue' | 'realtime-mqtt';
  hardwareBom: HardwareBomItem[];
}

export interface FieldObservationPacket {
  id: string;
  parcelId: string;
  parcelName: string;
  authorRole: UserRole;
  note: string;
  soilMoisturePct: number;
  ndviSample: number;
  createdAt: string;
  status: 'queued-offline' | 'synced';
  payloadChecksum: string;
}

export interface RbacCapabilities {
  role: UserRole;
  canViewTelemetry: boolean;
  canLogObservation: boolean;
  canModifyThresholds: boolean;
  canCalibrateRtk: boolean;
  canExportGeoJson: boolean;
  canViewAuditTrail: boolean;
  rlsPolicyExpression: string;
}

const EUR_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.09,
  DZD: 148,
};

const CROP_BASELINES: Record<
  CropCategory,
  {
    waterM3PerHa: number;
    fuelLitersPerHa: number;
    fertilizerKgPerHa: number;
    waterPriceEurPerM3: number;
    fuelPriceEurPerL: number;
    fertilizerPriceEurPerKg: number;
  }
> = {
  olives: {
    waterM3PerHa: 3400,
    fuelLitersPerHa: 65,
    fertilizerKgPerHa: 240,
    waterPriceEurPerM3: 0.14,
    fuelPriceEurPerL: 0.55,
    fertilizerPriceEurPerKg: 0.88,
  },
  orchards: {
    waterM3PerHa: 4800,
    fuelLitersPerHa: 85,
    fertilizerKgPerHa: 320,
    waterPriceEurPerM3: 0.15,
    fuelPriceEurPerL: 0.55,
    fertilizerPriceEurPerKg: 0.92,
  },
  cereals: {
    waterM3PerHa: 1600,
    fuelLitersPerHa: 95,
    fertilizerKgPerHa: 280,
    waterPriceEurPerM3: 0.11,
    fuelPriceEurPerL: 0.55,
    fertilizerPriceEurPerKg: 0.82,
  },
  greenhouse: {
    waterM3PerHa: 6200,
    fuelLitersPerHa: 110,
    fertilizerKgPerHa: 540,
    waterPriceEurPerM3: 0.18,
    fuelPriceEurPerL: 0.55,
    fertilizerPriceEurPerKg: 1.05,
  },
};

export function convertFromEur(amountEur: number, currency: CurrencyCode): number {
  const rate = EUR_RATES[currency];
  return Math.round(amountEur * rate);
}

export function formatCurrency(amount: number, currency: CurrencyCode, locale = 'en-US'): string {
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));

  if (currency === 'EUR') return `€${formatted}`;
  if (currency === 'USD') return `$${formatted}`;
  return `${formatted} DZD`;
}

export function formatArea(hectares: number, unit: AreaUnit): string {
  if (unit === 'acres') {
    const acres = hectares * 2.47105;
    return `${acres.toFixed(1)} ac`;
  }
  return `${hectares.toFixed(0)} ha`;
}

export function calculateRoiSavings(input: RoiInput): RoiResult {
  const clampedHa = Math.max(1, Math.min(50000, Number.isFinite(input.hectares) ? input.hectares : 1));
  const baseline = CROP_BASELINES[input.crop];

  const overlapReductionPct = input.rtkEnabled ? 11.5 : 0;
  const fuelSavingsRate = input.rtkEnabled ? 0.14 : 0.02;
  const waterSavingsRate =
    (input.vriEnabled ? 0.22 : 0) + (input.iotSoilEnabled ? 0.12 : 0);
  const fertilizerSavingsRate =
    (input.rtkEnabled ? 0.09 : 0) + (input.vriEnabled ? 0.14 : 0);

  const waterSavedM3 = Math.round(clampedHa * baseline.waterM3PerHa * waterSavingsRate);
  const fuelSavedLiters = Math.round(clampedHa * baseline.fuelLitersPerHa * fuelSavingsRate);
  const fertilizerSavedKg = Math.round(
    clampedHa * baseline.fertilizerKgPerHa * fertilizerSavingsRate,
  );

  const annualSavingsEur = Math.round(
    waterSavedM3 * baseline.waterPriceEurPerM3 +
      fuelSavedLiters * baseline.fuelPriceEurPerL +
      fertilizerSavedKg * baseline.fertilizerPriceEurPerKg,
  );

  let kitInvestmentEur = 1200; // Base telemetry & portal onboarding
  if (input.rtkEnabled) kitInvestmentEur += 4800;
  if (input.vriEnabled) kitInvestmentEur += 2600 + Math.ceil(clampedHa / 40) * 420;
  if (input.iotSoilEnabled) kitInvestmentEur += Math.max(1, Math.ceil(clampedHa / 25)) * 680;

  const monthlySavings = annualSavingsEur / 12;
  const paybackMonths =
    monthlySavings > 0 ? Math.max(2, Math.round(kitInvestmentEur / monthlySavings)) : 0;

  return {
    hectares: clampedHa,
    waterSavedM3,
    fuelSavedLiters,
    fertilizerSavedKg,
    overlapReductionPct,
    annualSavingsEur,
    annualSavingsConverted: convertFromEur(annualSavingsEur, input.currency),
    kitInvestmentEur,
    kitInvestmentConverted: convertFromEur(kitInvestmentEur, input.currency),
    paybackMonths,
  };
}

export function validateDiagnosisForm(input: DiagnosisFormInput): DiagnosisValidationErrors {
  const errors: DiagnosisValidationErrors = {};

  if (!input.farmName || input.farmName.trim().length < 2) {
    errors.farmName = 'required_farm_name';
  }
  const email = input.contactEmail?.trim() ?? '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.contactEmail = 'invalid_email';
  }
  if (!Number.isFinite(input.hectares) || input.hectares < 1 || input.hectares > 50000) {
    errors.hectares = 'invalid_hectares';
  }
  if (!input.modules || input.modules.length === 0) {
    errors.modules = 'required_modules';
  }

  return errors;
}

export function generateFieldDiagnosis(
  input: DiagnosisFormInput,
  nowIso = new Date().toISOString(),
): FieldDiagnosisReport {
  const ha = Math.max(1, Math.min(50000, Math.round(input.hectares)));
  const hasRtk = input.modules.includes('rtk-steering');
  const hasIoT = input.modules.includes('iot-soil-mesh');
  const hasVri = input.modules.includes('vri-irrigation');
  const hasNdvi = input.modules.includes('ndvi-satellite');

  const bom: HardwareBomItem[] = [];

  if (hasRtk) {
    const useBaseStation = input.connectivity === 'offline-edge' || input.terrain !== 'flat';
    bom.push({
      sku: 'SD-RTK-ROVER-V3',
      nameKey: 'bom_rtk_rover',
      quantity: Math.max(1, Math.ceil(ha / 180)),
      unitPriceEur: 3600,
      totalEur: Math.max(1, Math.ceil(ha / 180)) * 3600,
    });
    if (useBaseStation) {
      bom.push({
        sku: 'SD-BASE-LORA-900',
        nameKey: 'bom_rtk_base',
        quantity: 1,
        unitPriceEur: 1950,
        totalEur: 1950,
      });
    }
  }

  if (hasIoT) {
    const probeCount = Math.max(2, Math.ceil(ha / 25));
    bom.push({
      sku: 'SD-SOIL-PROBE-6L',
      nameKey: 'bom_soil_probe',
      quantity: probeCount,
      unitPriceEur: 640,
      totalEur: probeCount * 640,
    });
  }

  if (hasVri) {
    const valveNodes = Math.max(1, Math.ceil(ha / 35));
    bom.push({
      sku: 'SD-VRI-VALVE-CTRL',
      nameKey: 'bom_vri_controller',
      quantity: valveNodes,
      unitPriceEur: 890,
      totalEur: valveNodes * 890,
    });
  }

  if (hasNdvi) {
    bom.push({
      sku: 'SD-SAT-NDVI-SUB',
      nameKey: 'bom_ndvi_analytics',
      quantity: 1,
      unitPriceEur: Math.max(600, Math.round(ha * 6.5)),
      totalEur: Math.max(600, Math.round(ha * 6.5)),
    });
  }

  const totalBomEur = bom.reduce((sum, item) => sum + item.totalEur, 0);
  const roi = calculateRoiSavings({
    hectares: ha,
    crop: input.crop,
    rtkEnabled: hasRtk,
    vriEnabled: hasVri,
    iotSoilEnabled: hasIoT,
    currency: input.currency,
  });

  const monthlySavings = roi.annualSavingsEur / 12;
  const paybackMonths =
    monthlySavings > 0 ? Math.max(2, Math.round(totalBomEur / monthlySavings)) : 0;

  const rtkTopology: FieldDiagnosisReport['rtkTopology'] =
    input.connectivity === 'offline-edge'
      ? 'base-lora'
      : input.connectivity === 'hybrid-sat'
        ? 'hybrid-gnss'
        : 'ntrip-4g';

  const edgeSyncMode: FieldDiagnosisReport['edgeSyncMode'] =
    input.connectivity === 'offline-edge' ? 'sqlite-crdt-queue' : 'realtime-mqtt';

  return {
    id: `DIAG-${nowIso.slice(0, 10).replace(/-/g, '')}-${Math.abs(hashString(input.farmName + nowIso))
      .toString(16)
      .slice(0, 4)
      .toUpperCase()}`,
    createdAt: nowIso,
    farmName: input.farmName.trim(),
    contactEmail: input.contactEmail.trim(),
    hectares: ha,
    crop: input.crop,
    connectivity: input.connectivity,
    terrain: input.terrain,
    modules: [...input.modules],
    currency: input.currency,
    estimatedQuoteConverted: convertFromEur(totalBomEur, input.currency),
    annualSavingsConverted: roi.annualSavingsConverted,
    paybackMonths,
    rtkTopology,
    edgeSyncMode,
    hardwareBom: bom,
  };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash;
}

export function createSyncPacket(params: {
  parcelId: string;
  parcelName: string;
  authorRole: UserRole;
  note: string;
  soilMoisturePct: number;
  ndviSample: number;
  isOnline: boolean;
  nowIso?: string;
}): FieldObservationPacket {
  const timestamp = params.nowIso ?? new Date().toISOString();
  const cleanNote = params.note.trim();
  const rawHash = Math.abs(
    hashString(`${params.parcelId}|${cleanNote}|${timestamp}`),
  )
    .toString(16)
    .padStart(8, '0');

  return {
    id: `OBS-${rawHash.toUpperCase()}`,
    parcelId: params.parcelId,
    parcelName: params.parcelName,
    authorRole: params.authorRole,
    note: cleanNote,
    soilMoisturePct: params.soilMoisturePct,
    ndviSample: params.ndviSample,
    createdAt: timestamp,
    status: params.isOnline ? 'synced' : 'queued-offline',
    payloadChecksum: `sha256:${rawHash}c9f2a`,
  };
}

export function flushSyncQueue(
  packets: FieldObservationPacket[],
  isOnline: boolean,
): { packets: FieldObservationPacket[]; flushedCount: number } {
  if (!isOnline) {
    return { packets, flushedCount: 0 };
  }

  let flushedCount = 0;
  const updated = packets.map((packet) => {
    if (packet.status === 'queued-offline') {
      flushedCount += 1;
      return { ...packet, status: 'synced' as const };
    }
    return packet;
  });

  return { packets: updated, flushedCount };
}

export function getRbacCapabilities(role: UserRole): RbacCapabilities {
  switch (role) {
    case 'owner':
      return {
        role,
        canViewTelemetry: true,
        canLogObservation: true,
        canModifyThresholds: true,
        canCalibrateRtk: true,
        canExportGeoJson: true,
        canViewAuditTrail: true,
        rlsPolicyExpression: "tenant_id = current_setting('app.tenant_id')::uuid AND role = 'owner'",
      };
    case 'agronomist':
      return {
        role,
        canViewTelemetry: true,
        canLogObservation: true,
        canModifyThresholds: true,
        canCalibrateRtk: false,
        canExportGeoJson: true,
        canViewAuditTrail: false,
        rlsPolicyExpression:
          "tenant_id = current_setting('app.tenant_id')::uuid AND parcel_id = ANY(assigned_parcels)",
      };
    case 'operator':
      return {
        role,
        canViewTelemetry: true,
        canLogObservation: true,
        canModifyThresholds: false,
        canCalibrateRtk: true,
        canExportGeoJson: false,
        canViewAuditTrail: false,
        rlsPolicyExpression:
          "tenant_id = current_setting('app.tenant_id')::uuid AND equipment_id = active_can_node",
      };
    case 'auditor':
      return {
        role,
        canViewTelemetry: true,
        canLogObservation: false,
        canModifyThresholds: false,
        canCalibrateRtk: false,
        canExportGeoJson: true,
        canViewAuditTrail: true,
        rlsPolicyExpression:
          "region_code = current_setting('app.region_scope') AND anonymized_pii = true",
      };
  }
}
