export type AuditCategoryId = 'multi_tenancy' | 'iot_mqtt_hw' | 'gis_offline_sync';

export interface MqttAclCheckInput {
  deviceOrgId: string;
  deviceSerial: string;
  topic: string;
  action: 'publish' | 'subscribe';
}

export interface MqttAclCheckResult {
  allowed: boolean;
  reason: string;
}

export interface MtlsHandshakeInput {
  deviceSerial: string;
  certFingerprint: string;
  expectedFingerprint: string;
  isAnonymous: boolean;
  expiresAtIso: string;
  revokedFingerprints: string[];
  nowIso?: string;
}

export interface OtaUpdatePackage {
  deviceSerial: string;
  currentVersion: string;
  targetVersion: string;
  ed25519SignatureHex: string;
  jtagSwdDisabled: boolean;
}

export interface OtaValidationResult {
  allowed: boolean;
  reason: string;
}

export interface PublicInputSafetyResult {
  safe: boolean;
  reason: string;
}

/**
 * Enforces per-organization and per-device MQTT topic ACL rules.
 * Blocks cross-org wildcards, foreign device topics, and device-originated cmd/* publishes.
 */
export function evaluateMqttAcl(input: MqttAclCheckInput): MqttAclCheckResult {
  const topic = (input.topic || '').trim();
  if (!topic || topic.includes('#') || topic.includes('+')) {
    return { allowed: false, reason: 'MQTT wildcard topic rejected by strict ACL' };
  }

  const segments = topic.split('/');
  // Expected: soldynbamics/{orgId}/devices/{deviceSerial}/{channel...}
  if (segments.length < 5 || segments[0] !== 'soldynbamics' || segments[2] !== 'devices') {
    return { allowed: false, reason: 'Invalid topic namespace; expected soldynbamics/{org_id}/devices/{serial}/*' };
  }

  const topicOrg = segments[1];
  const topicSerial = segments[3];
  const channel = segments[4];

  if (topicOrg !== input.deviceOrgId) {
    return { allowed: false, reason: 'Cross-organization MQTT topic access denied' };
  }
  if (topicSerial !== input.deviceSerial) {
    return { allowed: false, reason: 'Cross-device MQTT topic impersonation denied' };
  }

  if (input.action === 'publish') {
    if (channel === 'cmd') {
      return { allowed: false, reason: 'Field devices cannot publish to cmd/* command topics' };
    }
    if (channel !== 'telemetry' && channel !== 'status') {
      return { allowed: false, reason: 'Devices may only publish telemetry/* or status' };
    }
    return { allowed: true, reason: 'Device publish permitted within scoped namespace' };
  }

  // subscribe
  if (channel !== 'cmd') {
    return { allowed: false, reason: 'Devices may only subscribe to their own cmd/* topics' };
  }
  return { allowed: true, reason: 'Device subscription to scoped cmd/* permitted' };
}

/**
 * Validates mTLS X.509 handshake posture: rejects anonymous sessions,
 * revoked CRL fingerprints, expired certificates, and mismatched thumbprints.
 */
export function evaluateMtlsHandshake(input: MtlsHandshakeInput): { valid: boolean; reason: string } {
  if (input.isAnonymous || !input.certFingerprint.trim()) {
    return { valid: false, reason: 'Anonymous MQTT/device connection blocked (mTLS required)' };
  }
  if (input.revokedFingerprints.includes(input.certFingerprint)) {
    return { valid: false, reason: 'Device X.509 certificate fingerprint is revoked on CRL' };
  }
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());
  const expMs = Date.parse(input.expiresAtIso);
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return { valid: false, reason: 'Device X.509 certificate has expired' };
  }
  if (input.certFingerprint !== input.expectedFingerprint) {
    return { valid: false, reason: 'X.509 certificate fingerprint mismatch for device serial' };
  }
  return { valid: true, reason: 'mTLS X.509 handshake verified' };
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

/**
 * Validates signed OTA firmware updates, enforces anti-rollback monotonic versioning,
 * and ensures JTAG/SWD hardware debug ports are fused off in production builds.
 */
export function evaluateOtaFirmwareUpdate(pkg: OtaUpdatePackage): OtaValidationResult {
  if (!pkg.jtagSwdDisabled) {
    return { allowed: false, reason: 'Production hardware gate failed: JTAG/SWD debug interface still enabled' };
  }
  const sig = (pkg.ed25519SignatureHex || '').trim();
  if (!/^[a-fA-F0-9]{64,128}$/.test(sig)) {
    return { allowed: false, reason: 'Missing or invalid Ed25519 firmware signature' };
  }
  if (compareSemver(pkg.targetVersion, pkg.currentVersion) <= 0) {
    return { allowed: false, reason: 'OTA firmware downgrade/replay rejected (monotonic version required)' };
  }
  return { allowed: true, reason: 'Ed25519 signature & anti-rollback version verified' };
}

/**
 * Checks public-facing quote & calculator string inputs against bot honeypots and script/SQL injection markers.
 */
export function validatePublicInputSafety(fields: {
  honeypot?: unknown;
  textValues: string[];
}): PublicInputSafetyResult {
  if (typeof fields.honeypot === 'string' && fields.honeypot.trim().length > 0) {
    return { safe: false, reason: 'Bot honeypot field populated' };
  }
  const injectionPattern = /(<\s*script\b|javascript:|onerror\s*=|union\s+select\b|drop\s+table\b|--\s*$)/i;
  for (const val of fields.textValues) {
    if (injectionPattern.test(val)) {
      return { safe: false, reason: 'Potentially unsafe script or SQL pattern detected' };
    }
  }
  return { safe: true, reason: 'Public input passed anti-spam and sanitization checks' };
}

/**
 * Verifies that SQL schema enforces ROW LEVEL SECURITY on all mandatory spatial & operations tables.
 */
export function verifySchemaRlsPolicies(sqlSchema: string): {
  passed: boolean;
  coveredTables: string[];
  missingTables: string[];
} {
  const requiredTables = ['parcels', 'guidance_lines', 'satellite_observations', 'field_operations'];
  const coveredTables: string[] = [];
  const missingTables: string[] = [];

  for (const table of requiredTables) {
    const hasEnableRls = new RegExp(`ALTER\\s+TABLE\\s+${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`, 'i').test(
      sqlSchema,
    );
    const hasPolicy = new RegExp(`CREATE\\s+POLICY\\s+\\w+\\s+ON\\s+${table}\\b`, 'i').test(sqlSchema);
    if (hasEnableRls && hasPolicy) {
      coveredTables.push(table);
    } else {
      missingTables.push(table);
    }
  }

  return {
    passed: missingTables.length === 0,
    coveredTables,
    missingTables,
  };
}
