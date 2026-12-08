import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRoiSavings,
  convertFromEur,
  createSyncPacket,
  flushSyncQueue,
  generateFieldDiagnosis,
  getRbacCapabilities,
  validateDiagnosisForm,
} from './agtechCalculations';

test('currency conversion converts EUR to DZD and USD deterministically', () => {
  assert.equal(convertFromEur(100, 'EUR'), 100);
  assert.equal(convertFromEur(100, 'DZD'), 14800);
  assert.equal(convertFromEur(100, 'USD'), 109);
});

test('ROI calculator scales savings with hectares and active hardware modules', () => {
  const baseRoi = calculateRoiSavings({
    hectares: 100,
    crop: 'olives',
    rtkEnabled: true,
    vriEnabled: true,
    iotSoilEnabled: true,
    currency: 'EUR',
  });

  const largerRoi = calculateRoiSavings({
    hectares: 200,
    crop: 'olives',
    rtkEnabled: true,
    vriEnabled: true,
    iotSoilEnabled: true,
    currency: 'EUR',
  });

  assert.equal(baseRoi.overlapReductionPct, 11.5);
  assert.ok(baseRoi.waterSavedM3 > 0);
  assert.ok(baseRoi.annualSavingsEur > 0);
  assert.equal(largerRoi.waterSavedM3, baseRoi.waterSavedM3 * 2);
  assert.equal(largerRoi.annualSavingsEur, baseRoi.annualSavingsEur * 2);
  assert.ok(baseRoi.paybackMonths >= 2);
});

test('diagnosis form validation catches missing farm name, bad email, and empty modules', () => {
  const invalid = validateDiagnosisForm({
    farmName: '',
    contactEmail: 'not-an-email',
    hectares: 0,
    crop: 'cereals',
    connectivity: 'offline-edge',
    terrain: 'flat',
    modules: [],
    currency: 'DZD',
  });

  assert.equal(invalid.farmName, 'required_farm_name');
  assert.equal(invalid.contactEmail, 'invalid_email');
  assert.equal(invalid.hectares, 'invalid_hectares');
  assert.equal(invalid.modules, 'required_modules');

  const valid = validateDiagnosisForm({
    farmName: 'Atlas Olive Co-op',
    contactEmail: 'ops@atlasolive.dz',
    hectares: 120,
    crop: 'olives',
    connectivity: 'offline-edge',
    terrain: 'terraced',
    modules: ['rtk-steering', 'iot-soil-mesh'],
    currency: 'DZD',
  });

  assert.deepEqual(valid, {});
});

test('field diagnosis selects LoRa base + SQLite CRDT queue for offline-edge farms', () => {
  const report = generateFieldDiagnosis(
    {
      farmName: 'Mitidja Estate',
      contactEmail: 'agronomy@mitidja.dz',
      hectares: 80,
      crop: 'orchards',
      connectivity: 'offline-edge',
      terrain: 'terraced',
      modules: ['rtk-steering', 'iot-soil-mesh'],
      currency: 'DZD',
    },
    '2026-12-08T10:00:00.000Z',
  );

  assert.equal(report.rtkTopology, 'base-lora');
  assert.equal(report.edgeSyncMode, 'sqlite-crdt-queue');
  assert.ok(report.hardwareBom.some((item) => item.sku === 'SD-BASE-LORA-900'));
  assert.ok(report.estimatedQuoteConverted > 0);
});

test('offline-first edge queue queues packets offline and flushes on reconnect', () => {
  const offlinePacket = createSyncPacket({
    parcelId: 'parcel-setif',
    parcelName: 'Setif Cereal Plain',
    authorRole: 'operator',
    note: 'Checked AB line calibration in Sector B',
    soilMoisturePct: 24.5,
    ndviSample: 0.72,
    isOnline: false,
    nowIso: '2026-12-08T11:00:00.000Z',
  });

  assert.equal(offlinePacket.status, 'queued-offline');

  const noFlushWhileOffline = flushSyncQueue([offlinePacket], false);
  assert.equal(noFlushWhileOffline.flushedCount, 0);
  assert.equal(noFlushWhileOffline.packets[0].status, 'queued-offline');

  const flushed = flushSyncQueue([offlinePacket], true);
  assert.equal(flushed.flushedCount, 1);
  assert.equal(flushed.packets[0].status, 'synced');
});

test('RBAC capabilities enforce strict isolation by role', () => {
  const operator = getRbacCapabilities('operator');
  assert.equal(operator.canCalibrateRtk, true);
  assert.equal(operator.canExportGeoJson, false);
  assert.equal(operator.canViewAuditTrail, false);

  const auditor = getRbacCapabilities('auditor');
  assert.equal(auditor.canLogObservation, false);
  assert.equal(auditor.canViewAuditTrail, true);
  assert.equal(auditor.canExportGeoJson, true);
});
