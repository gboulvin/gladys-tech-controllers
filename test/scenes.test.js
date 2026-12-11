import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { TechAuthError } from '../src/tech.js';
import { setup } from './helpers.js';

test('set_zone_temperature applies the setpoint and returns its outputs', async () => {
  const { service, client } = setup();
  const [device] = await service.discover();
  const out = await SCENE_ACTIONS.set_zone_temperature(service, {
    fields: { device: device.external_id, temperature: 20 },
  });
  assert.deepEqual(out, { applied: true, temperature: 20 });
  assert.deepEqual(client.calls.setZoneTemperature, [{ zone: '1', temperature: 20 }]);
});

test('set_zone_temperature fails on an unknown zone', async () => {
  const { service } = setup();
  await assert.rejects(
    SCENE_ACTIONS.set_zone_temperature(service, { fields: { device: 'ext:x', temperature: 20 } }),
    /Unknown zone/,
  );
});

test('refresh_zones reads the cloud and returns the zone count', async () => {
  const { service, client } = setup();
  const reads = client.calls.fetchZones;
  assert.deepEqual(await SCENE_ACTIONS.refresh_zones(service), { zones: 2 });
  assert.equal(client.calls.fetchZones, reads + 1);
});

test('test_connection reports the number of zones', async () => {
  const { service } = setup();
  const message = await ACTIONS.test_connection(service);
  assert.match(message.en, /2 zone/);
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
});

test('test_connection explains a refused login instead of throwing', async () => {
  const { service, client } = setup();
  client.testLogin = async () => {
    throw new TechAuthError('nope');
  };
  const message = await ACTIONS.test_connection(service);
  assert.match(message.en, /refused/);
});
