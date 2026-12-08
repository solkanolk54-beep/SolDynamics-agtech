import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateMqttAcl,
  evaluateMtlsHandshake,
  evaluateOtaFirmwareUpdate,
  validatePublicInputSafety,
  verifySchemaRlsPolicies,
} from './redTeamSecurity';

test('MQTT ACL blocks cross-org, cross-device, wildcards, and device cmd publishes', () => {
  const crossOrg = evaluateMqttAcl({
    deviceOrgId: 'org-a',
    deviceSerial: 'RTK-01',
    topic: 'soldynbamics/org-b/devices/RTK-01/telemetry/gnss',
    action: 'publish',
  });
  assert.equal(crossOrg.allowed, false);

  const wildcard = evaluateMqttAcl({
    deviceOrgId: 'org-a',
    deviceSerial: 'RTK-01',
    topic: 'soldynbamics/org-a/devices/#',
    action: 'subscribe',
  });
  assert.equal(wildcard.allowed, false);

  const cmdPublish = evaluateMqttAcl({
    deviceOrgId: 'org-a',
    deviceSerial: 'VALVE-01',
    topic: 'soldynbamics/org-a/devices/VALVE-01/cmd/valve',
    action: 'publish',
  });
  assert.equal(cmdPublish.allowed, false);

  const ownTelemetry = evaluateMqttAcl({
    deviceOrgId: 'org-a',
    deviceSerial: 'RTK-01',
    topic: 'soldynbamics/org-a/devices/RTK-01/telemetry/gnss',
    action: 'publish',
  });
  assert.equal(ownTelemetry.allowed, true);
});

test('mTLS handshake blocks anonymous, expired, and CRL-revoked certificates', () => {
  const anon = evaluateMtlsHandshake({
    deviceSerial: 'RTK-01',
    certFingerprint: '',
    expectedFingerprint: 'abc',
    isAnonymous: true,
    expiresAtIso: '2027-01-01T00:00:00.000Z',
    revokedFingerprints: [],
    nowIso: '2026-12-08T00:00:00.000Z',
  });
  assert.equal(anon.valid, false);

  const expired = evaluateMtlsHandshake({
    deviceSerial: 'RTK-01',
    certFingerprint: 'abc',
    expectedFingerprint: 'abc',
    isAnonymous: false,
    expiresAtIso: '2026-01-01T00:00:00.000Z',
    revokedFingerprints: [],
    nowIso: '2026-12-08T00:00:00.000Z',
  });
  assert.equal(expired.valid, false);

  const revoked = evaluateMtlsHandshake({
    deviceSerial: 'RTK-01',
    certFingerprint: 'abc',
    expectedFingerprint: 'abc',
    isAnonymous: false,
    expiresAtIso: '2027-12-01T00:00:00.000Z',
    revokedFingerprints: ['abc'],
    nowIso: '2026-12-08T00:00:00.000Z',
  });
  assert.equal(revoked.valid, false);

  const valid = evaluateMtlsHandshake({
    deviceSerial: 'RTK-01',
    certFingerprint: 'abc',
    expectedFingerprint: 'abc',
    isAnonymous: false,
    expiresAtIso: '2027-12-01T00:00:00.000Z',
    revokedFingerprints: [],
    nowIso: '2026-12-08T00:00:00.000Z',
  });
  assert.equal(valid.valid, true);
});

test('OTA update enforces JTAG disabled, Ed25519 signature, and anti-downgrade', () => {
  const downgrade = evaluateOtaFirmwareUpdate({
    deviceSerial: 'LORA-NODE-04',
    currentVersion: '2.4.1',
    targetVersion: '2.3.9',
    ed25519SignatureHex: 'a'.repeat(128),
    jtagSwdDisabled: true,
  });
  assert.equal(downgrade.allowed, false);

  const openJtag = evaluateOtaFirmwareUpdate({
    deviceSerial: 'LORA-NODE-04',
    currentVersion: '2.4.1',
    targetVersion: '2.5.0',
    ed25519SignatureHex: 'a'.repeat(128),
    jtagSwdDisabled: false,
  });
  assert.equal(openJtag.allowed, false);

  const validOta = evaluateOtaFirmwareUpdate({
    deviceSerial: 'LORA-NODE-04',
    currentVersion: '2.4.1',
    targetVersion: '2.5.0',
    ed25519SignatureHex: 'f'.repeat(128),
    jtagSwdDisabled: true,
  });
  assert.equal(validOta.allowed, true);
});

test('Public input safety blocks bot honeypots and script/SQL injection probes', () => {
  assert.equal(
    validatePublicInputSafety({ honeypot: 'http://spam.example', textValues: ['Mila Farm'] }).safe,
    false,
  );
  assert.equal(
    validatePublicInputSafety({ honeypot: '', textValues: ['<script>alert(1)</script>'] }).safe,
    false,
  );
  assert.equal(
    validatePublicInputSafety({ honeypot: '', textValues: ['Beni Haroun Cooperative'] }).safe,
    true,
  );
});

test('PostGIS schema enables RLS policies on parcels, guidance_lines, satellite_observations, and field_operations', () => {
  const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const check = verifySchemaRlsPolicies(sql);
  assert.equal(check.passed, true);
  assert.deepEqual(check.missingTables, []);
});
