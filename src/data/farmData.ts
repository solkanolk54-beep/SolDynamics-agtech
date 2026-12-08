import { LanguageCode } from '../i18n/translations';
import { CropCategory, FieldObservationPacket } from '../utils/agtechCalculations';

export interface ParcelZone {
  id: string;
  label: string;
  ndvi: number;
  moisturePct: number;
  targetRatePct: number;
  polygon: Array<[number, number]>; // Normalized 0..1 coordinates within parcel canvas
}

export interface SoilProbeNode {
  id: string;
  label: string;
  x: number;
  y: number;
  moisturePct: number;
  ecDsM: number;
  tempC: number;
  batteryPct: number;
}

export interface FarmParcel {
  id: string;
  name: string;
  localizedNames: Record<LanguageCode, string>;
  region: string;
  crop: CropCategory;
  hectares: number;
  centroid: string;
  meanNdvi: number;
  soilMoisturePct: number;
  ecSalinity: number;
  flowRateLMin: number;
  abHeadingDeg: number;
  boundary: Array<[number, number]>;
  zones: ParcelZone[];
  probes: SoilProbeNode[];
}

export const FARM_PARCELS: FarmParcel[] = [
  {
    id: 'parcel-mitidja',
    name: 'Mitidja Olive Estate · Block A4',
    localizedNames: {
      en: 'Mitidja Olive Estate · Block A4',
      fr: 'Domaine Oléicole Mitidja · Bloc A4',
      ar: 'مزرعة متيجة للزيتون · القطاع A4',
    },
    region: 'Blida, Algeria',
    crop: 'olives',
    hectares: 145,
    centroid: '36.5184° N, 2.8819° E',
    meanNdvi: 0.74,
    soilMoisturePct: 24.8,
    ecSalinity: 1.38,
    flowRateLMin: 42.5,
    abHeadingDeg: 18,
    boundary: [
      [0.14, 0.16],
      [0.82, 0.12],
      [0.9, 0.48],
      [0.78, 0.86],
      [0.18, 0.82],
      [0.1, 0.46],
    ],
    zones: [
      {
        id: 'Z-01',
        label: 'North Grove Terrace',
        ndvi: 0.81,
        moisturePct: 26.4,
        targetRatePct: 85,
        polygon: [
          [0.14, 0.16],
          [0.52, 0.14],
          [0.48, 0.5],
          [0.1, 0.46],
        ],
      },
      {
        id: 'Z-02',
        label: 'East High-Vigor Block',
        ndvi: 0.77,
        moisturePct: 25.1,
        targetRatePct: 90,
        polygon: [
          [0.52, 0.14],
          [0.82, 0.12],
          [0.9, 0.48],
          [0.48, 0.5],
        ],
      },
      {
        id: 'Z-03',
        label: 'South Dry Ridge',
        ndvi: 0.58,
        moisturePct: 19.3,
        targetRatePct: 120,
        polygon: [
          [0.1, 0.46],
          [0.48, 0.5],
          [0.46, 0.84],
          [0.18, 0.82],
        ],
      },
      {
        id: 'Z-04',
        label: 'Central Drip Manifold',
        ndvi: 0.76,
        moisturePct: 27.9,
        targetRatePct: 95,
        polygon: [
          [0.48, 0.5],
          [0.9, 0.48],
          [0.78, 0.86],
          [0.46, 0.84],
        ],
      },
    ],
    probes: [
      { id: 'SP-101', label: 'Probe North', x: 0.21, y: 0.24, moisturePct: 26.4, ecDsM: 1.24, tempC: 21.4, batteryPct: 94 },
      { id: 'SP-102', label: 'Probe East', x: 0.72, y: 0.22, moisturePct: 25.1, ecDsM: 1.31, tempC: 22.1, batteryPct: 91 },
      { id: 'SP-103', label: 'Probe Ridge', x: 0.22, y: 0.74, moisturePct: 19.3, ecDsM: 1.62, tempC: 24.3, batteryPct: 88 },
      { id: 'SP-104', label: 'Probe South', x: 0.71, y: 0.75, moisturePct: 27.9, ecDsM: 1.35, tempC: 21.8, batteryPct: 96 },
    ],
  },
  {
    id: 'parcel-setif',
    name: 'Sétif Cereal Plain · Sector C2',
    localizedNames: {
      en: 'Sétif Cereal Plain · Sector C2',
      fr: 'Plaine Céréalière Sétif · Secteur C2',
      ar: 'سهل سطيف للحبوب · القطاع C2',
    },
    region: 'Sétif High Plateau',
    crop: 'cereals',
    hectares: 320,
    centroid: '36.1898° N, 5.4108° E',
    meanNdvi: 0.68,
    soilMoisturePct: 21.2,
    ecSalinity: 1.12,
    flowRateLMin: 68.0,
    abHeadingDeg: 4,
    boundary: [
      [0.12, 0.14],
      [0.88, 0.14],
      [0.88, 0.84],
      [0.12, 0.84],
    ],
    zones: [
      {
        id: 'Z-01',
        label: 'West Durum Strip',
        ndvi: 0.73,
        moisturePct: 22.6,
        targetRatePct: 95,
        polygon: [
          [0.12, 0.14],
          [0.48, 0.14],
          [0.48, 0.5],
          [0.12, 0.5],
        ],
      },
      {
        id: 'Z-02',
        label: 'Northeast Pivot Arc',
        ndvi: 0.79,
        moisturePct: 24.4,
        targetRatePct: 85,
        polygon: [
          [0.48, 0.14],
          [0.88, 0.14],
          [0.88, 0.5],
          [0.48, 0.5],
        ],
      },
      {
        id: 'Z-03',
        label: 'Southwest Clay Loam',
        ndvi: 0.54,
        moisturePct: 17.8,
        targetRatePct: 125,
        polygon: [
          [0.12, 0.5],
          [0.48, 0.5],
          [0.48, 0.84],
          [0.12, 0.84],
        ],
      },
      {
        id: 'Z-04',
        label: 'Southeast Barley Block',
        ndvi: 0.66,
        moisturePct: 20.1,
        targetRatePct: 105,
        polygon: [
          [0.48, 0.5],
          [0.88, 0.5],
          [0.88, 0.84],
          [0.48, 0.84],
        ],
      },
    ],
    probes: [
      { id: 'SP-201', label: 'Probe NW', x: 0.21, y: 0.23, moisturePct: 22.6, ecDsM: 1.05, tempC: 18.9, batteryPct: 92 },
      { id: 'SP-202', label: 'Probe NE', x: 0.71, y: 0.23, moisturePct: 24.4, ecDsM: 1.09, tempC: 18.6, batteryPct: 95 },
      { id: 'SP-203', label: 'Probe SW', x: 0.21, y: 0.74, moisturePct: 17.8, ecDsM: 1.24, tempC: 19.8, batteryPct: 89 },
    ],
  },
  {
    id: 'parcel-biskra',
    name: 'Biskra Oasis & Greenhouse · Lot D1',
    localizedNames: {
      en: 'Biskra Oasis & Greenhouse · Lot D1',
      fr: 'Oasis & Serres Biskra · Lot D1',
      ar: 'واحة وبيوت بسكرة المحمية · القطعة D1',
    },
    region: 'Biskra Arid Basin',
    crop: 'greenhouse',
    hectares: 64,
    centroid: '34.8504° N, 5.7280° E',
    meanNdvi: 0.79,
    soilMoisturePct: 28.6,
    ecSalinity: 1.94,
    flowRateLMin: 54.2,
    abHeadingDeg: 0,
    boundary: [
      [0.18, 0.16],
      [0.84, 0.2],
      [0.8, 0.82],
      [0.15, 0.78],
    ],
    zones: [
      {
        id: 'Z-01',
        label: 'Tunnel Bay 1–8',
        ndvi: 0.85,
        moisturePct: 30.2,
        targetRatePct: 90,
        polygon: [
          [0.18, 0.16],
          [0.52, 0.18],
          [0.5, 0.52],
          [0.16, 0.48],
        ],
      },
      {
        id: 'Z-02',
        label: 'Palm Oasis North',
        ndvi: 0.74,
        moisturePct: 27.1,
        targetRatePct: 105,
        polygon: [
          [0.52, 0.18],
          [0.84, 0.2],
          [0.82, 0.52],
          [0.5, 0.52],
        ],
      },
      {
        id: 'Z-03',
        label: 'Salinity Buffer South',
        ndvi: 0.69,
        moisturePct: 26.8,
        targetRatePct: 115,
        polygon: [
          [0.16, 0.48],
          [0.82, 0.52],
          [0.8, 0.82],
          [0.15, 0.78],
        ],
      },
    ],
    probes: [
      { id: 'SP-301', label: 'Tunnel Sensor A', x: 0.24, y: 0.25, moisturePct: 30.2, ecDsM: 1.72, tempC: 27.1, batteryPct: 98 },
      { id: 'SP-302', label: 'Oasis Probe B', x: 0.71, y: 0.27, moisturePct: 27.1, ecDsM: 2.04, tempC: 29.4, batteryPct: 90 },
      { id: 'SP-303', label: 'Salinity Node C', x: 0.24, y: 0.71, moisturePct: 26.8, ecDsM: 2.11, tempC: 28.9, batteryPct: 87 },
    ],
  },
  {
    id: 'parcel-mila',
    name: 'Mila Wilaya · Beni Haroun Perimeter',
    localizedNames: {
      en: 'Mila Wilaya · Beni Haroun Perimeter',
      fr: 'Wilaya de Mila · Périmètre Beni Haroun',
      ar: 'ولاية ميلة · محيط بني هارون الفلاحي',
    },
    region: 'Mila, Algeria',
    crop: 'cereals',
    hectares: 210,
    centroid: '36.4503° N, 6.2644° E',
    meanNdvi: 0.76,
    soilMoisturePct: 25.4,
    ecSalinity: 1.18,
    flowRateLMin: 58.4,
    abHeadingDeg: 12,
    boundary: [
      [0.14, 0.18],
      [0.76, 0.14],
      [0.88, 0.46],
      [0.74, 0.84],
      [0.16, 0.8],
    ],
    zones: [
      {
        id: 'Z-01',
        label: 'Beni Haroun North Strip',
        ndvi: 0.82,
        moisturePct: 27.4,
        targetRatePct: 85,
        polygon: [
          [0.14, 0.18],
          [0.5, 0.16],
          [0.48, 0.5],
          [0.15, 0.49],
        ],
      },
      {
        id: 'Z-02',
        label: 'Ferdjioua Slope Terrace',
        ndvi: 0.74,
        moisturePct: 24.2,
        targetRatePct: 95,
        polygon: [
          [0.5, 0.16],
          [0.76, 0.14],
          [0.88, 0.46],
          [0.48, 0.5],
        ],
      },
      {
        id: 'Z-03',
        label: 'Grarem Durum Block',
        ndvi: 0.63,
        moisturePct: 21.1,
        targetRatePct: 115,
        polygon: [
          [0.15, 0.49],
          [0.48, 0.5],
          [0.46, 0.82],
          [0.16, 0.8],
        ],
      },
      {
        id: 'Z-04',
        label: 'Oued Rhumel Drip Sector',
        ndvi: 0.79,
        moisturePct: 28.8,
        targetRatePct: 90,
        polygon: [
          [0.48, 0.5],
          [0.88, 0.46],
          [0.74, 0.84],
          [0.46, 0.82],
        ],
      },
    ],
    probes: [
      { id: 'SP-401', label: 'Beni Haroun N', x: 0.22, y: 0.25, moisturePct: 27.4, ecDsM: 1.12, tempC: 19.6, batteryPct: 97 },
      { id: 'SP-402', label: 'Ferdjioua E', x: 0.68, y: 0.23, moisturePct: 24.2, ecDsM: 1.21, tempC: 20.1, batteryPct: 93 },
      { id: 'SP-403', label: 'Grarem W', x: 0.23, y: 0.72, moisturePct: 21.1, ecDsM: 1.28, tempC: 21.3, batteryPct: 91 },
      { id: 'SP-404', label: 'Rhumel S', x: 0.69, y: 0.73, moisturePct: 28.8, ecDsM: 1.14, tempC: 19.2, batteryPct: 96 },
    ],
  },
];

export const INITIAL_FIELD_PACKETS: FieldObservationPacket[] = [
  {
    id: 'OBS-A491C2E0',
    parcelId: 'parcel-mitidja',
    parcelName: 'Mitidja Olive Estate · Block A4',
    authorRole: 'agronomist',
    note: 'South Ridge moisture dipped below 20% VWC; nocturnal drip pulse increased to 120%.',
    soilMoisturePct: 19.3,
    ndviSample: 0.58,
    createdAt: '2026-12-08T07:45:00.000Z',
    status: 'synced',
    payloadChecksum: 'sha256:a491c2e0c9f2a',
  },
  {
    id: 'OBS-B83D1104',
    parcelId: 'parcel-setif',
    parcelName: 'Sétif Cereal Plain · Sector C2',
    authorRole: 'operator',
    note: 'Completed 18 ha RTK seeding pass on West Durum Strip; 1.7 cm average cross-track error.',
    soilMoisturePct: 22.6,
    ndviSample: 0.73,
    createdAt: '2026-12-08T09:15:00.000Z',
    status: 'synced',
    payloadChecksum: 'sha256:b83d1104c9f2a',
  },
  {
    id: 'OBS-M912E4F1',
    parcelId: 'parcel-mila',
    parcelName: 'Mila Wilaya · Beni Haroun Perimeter',
    authorRole: 'agronomist',
    note: 'Beni Haroun hydro-valve pressure stabilized at 2.4 bar; Grarem Durum VRI set to 115%.',
    soilMoisturePct: 27.4,
    ndviSample: 0.82,
    createdAt: '2026-12-08T10:30:00.000Z',
    status: 'synced',
    payloadChecksum: 'sha256:m912e4f1c9f2a',
  },
];
