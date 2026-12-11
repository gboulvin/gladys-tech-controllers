import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TechAuthError, createTechClient, parseZones } from '../src/tech.js';
import { credentials, rawZone } from './helpers.js';

const module = { udid: 'udid-1', name: 'Controller' };

test('parseZones converts tenths of degrees and reads the valve and the mode', () => {
  const [zone] = parseZones(module, {
    zones: { elements: [rawZone(1, { zone: { flags: { relayState: 'on' } } })] },
  });
  assert.equal(zone.currentTemperature, 21.5);
  assert.equal(zone.targetTemperature, 22);
  assert.equal(zone.heating, true);
  assert.equal(zone.mode, 'schedule');
  assert.equal(zone.moduleUdid, 'udid-1');
  assert.equal(zone.humidity, 45);
});

test('parseZones treats -1 as "no sensor" and tolerates missing data', () => {
  const [zone] = parseZones(module, {
    zones: { elements: [rawZone(2, { zone: { currentTemperature: -1, humidity: -1 } })] },
  });
  assert.equal(zone.currentTemperature, null);
  assert.equal(zone.humidity, null);
  assert.deepEqual(parseZones(module, {}), []);
  assert.deepEqual(parseZones(module, { zones: { elements: [{}] } }), []);
});

// A scripted fetch: answers in order and records the calls.
function scriptedFetch(answers) {
  const calls = [];
  const doFetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const answer = answers.shift();
    return { ok: answer.status < 400, status: answer.status, json: async () => answer.body };
  };
  return { doFetch, calls };
}

test('the client logs in, lists modules and reads their zones', async () => {
  const { doFetch, calls } = scriptedFetch([
    { status: 200, body: { authenticated: true, user_id: 7, token: 'tok' } },
    { status: 200, body: [module] },
    { status: 200, body: { zones: { elements: [rawZone(1)] } } },
  ]);
  const client = createTechClient({ fetch: doFetch });
  const zones = await client.fetchZones(credentials);
  assert.equal(zones.length, 1);
  assert.match(calls[0].url, /\/authentication$/);
  assert.match(calls[1].url, /\/users\/7\/modules$/);
  assert.equal(calls[1].init.headers.Authorization, 'Bearer tok');
});

test('the client logs in again when the token expired', async () => {
  const { doFetch, calls } = scriptedFetch([
    { status: 200, body: { authenticated: true, user_id: 7, token: 'old' } },
    { status: 401, body: {} },
    { status: 200, body: { authenticated: true, user_id: 7, token: 'new' } },
    { status: 200, body: [] },
  ]);
  const client = createTechClient({ fetch: doFetch });
  assert.deepEqual(await client.fetchZones(credentials), []);
  assert.equal(calls[3].init.headers.Authorization, 'Bearer new');
});

test('refused credentials raise a TechAuthError', async () => {
  const { doFetch } = scriptedFetch([{ status: 200, body: { authenticated: false } }]);
  const client = createTechClient({ fetch: doFetch });
  await assert.rejects(client.testLogin(credentials), TechAuthError);
});

test('setZoneTemperature posts a constant-temperature mode in tenths of degrees', async () => {
  const { doFetch, calls } = scriptedFetch([
    { status: 200, body: { authenticated: true, user_id: 7, token: 'tok' } },
    { status: 200, body: {} },
  ]);
  const client = createTechClient({ fetch: doFetch });
  await client.setZoneTemperature(
    credentials,
    { id: '3', moduleUdid: 'udid-1', modeId: 103 },
    21.5,
  );
  const body = JSON.parse(calls[1].init.body);
  assert.equal(calls[1].init.method, 'POST');
  assert.match(calls[1].url, /\/users\/7\/modules\/udid-1\/zones$/);
  assert.deepEqual(body.mode, {
    id: 103,
    parentId: 3,
    mode: 'constantTemp',
    constTempTime: 60,
    setTemperature: 215,
    scheduleIndex: 0,
  });
});
