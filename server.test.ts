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
