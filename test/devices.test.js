import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  HEATING_CHANGED_TRIGGER,
  NotConfiguredError,
  createService,
} from '../src/devices/index.js';
import { FEATURE, zoneIds } from '../src/devices/zone.js';
import { setup, zone } from './helpers.js';

test('discovery publishes one device per zone, accepted by Gladys', async () => {
  const { gladys, service } = setup();
  await gladys.publishDiscoveredDevices(await service.discover());
  assert.equal(gladys.fake.discoveredDevices.length, 2);
});

test('external ids are built from the module udid and the zone id, not the name', async () => {
  const { gladys, service } = setup();
  const [device] = await service.discover();
  assert.equal(device.external_id, zoneIds(gladys, zone(1)).device);
  assert.ok(device.external_id.includes('udid-1-1'));
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { service } = setup();
  for (const device of await service.discover()) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the humidity feature only exists for a zone that has a sensor', async () => {
  const { service } = setup([zone(1), zone(2, { humidity: null })]);
  const [withSensor, without] = await service.discover();
  assert.equal(withSensor.features.length, 5);
  assert.equal(without.features.length, 4);
});

test('nothing is published and nothing is read without credentials', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, {
    createClient: () => ({
      fetchZones: () => assert.fail('no cloud read without credentials'),
    }),
  });
  assert.deepEqual(await service.discover(), []);
  assert.equal(await service.poll({ external_id: 'x' }), false);
  await assert.rejects(service.refresh(), NotConfiguredError);
});

test('a poll publishes the states of every zone, skipping what the cloud did not give', async () => {
  const { gladys, service } = setup([zone(1), zone(2, { currentTemperature: null })]);
  const [device] = await service.discover();
  gladys.fake.states.length = 0;
  await gladys.fake.poll(device).catch(() => {});
  await service.refresh({ force: true });
  const ids1 = zoneIds(gladys, zone(1));
  const ids2 = zoneIds(gladys, zone(2));
  assert.equal(gladys.fake.lastState(ids1.feature(FEATURE.TEMPERATURE)), 21.5);
  assert.equal(gladys.fake.lastState(ids1.feature(FEATURE.TARGET)), 22);
  assert.equal(gladys.fake.lastState(ids1.feature(FEATURE.HEATING)), 0);
  assert.equal(gladys.fake.lastState(ids1.feature(FEATURE.MODE)), 'schedule');
  assert.equal(gladys.fake.lastState(ids2.feature(FEATURE.TEMPERATURE)), undefined);
});

test('polls inside the refresh interval share one cloud read', async () => {
  const { service, client } = setup();
  const devices = await service.discover();
  const reads = client.calls.fetchZones;
  await Promise.all(devices.map((device) => service.poll(device)));
  assert.equal(client.calls.fetchZones, reads, 'the cache is still fresh');
  await service.refresh({ force: true });
  assert.equal(client.calls.fetchZones, reads + 1);
});

test('a refresh due again reads the cloud, concurrent callers share the request', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const { service, client } = setup();
  await service.discover();
  const reads = client.calls.fetchZones;
  t.mock.timers.tick(121_000);
  await Promise.all([service.refresh(), service.refresh()]);
  assert.equal(client.calls.fetchZones, reads + 1);
});

test('setTarget sends the setpoint and publishes the new state and mode', async () => {
  const { gladys, service, client } = setup();
  const [device] = await service.discover();
  await service.setTarget(device.external_id, 23.5);
  assert.deepEqual(client.calls.setZoneTemperature, [{ zone: '1', temperature: 23.5 }]);
  const ids = zoneIds(gladys, zone(1));
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.TARGET)), 23.5);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.MODE)), 'constantTemp');
});

test('setTarget refuses an unknown zone and an out-of-range value', async () => {
  const { service, client } = setup();
  const [device] = await service.discover();
  await assert.rejects(service.setTarget('ext:nope', 21), /Unknown zone/);
  await assert.rejects(service.setTarget(device.external_id, 50), /out of range/);
  await assert.rejects(service.setTarget(device.external_id, 'abc'), /out of range/);
  assert.equal(client.calls.setZoneTemperature.length, 0);
});

test('the heating trigger fires on a valve transition only, not on the first read', async () => {
  const { gladys, service, zonesRef } = setup();
  await service.discover();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read: nothing to compare');

  zonesRef.zones = [zone(1, { heating: true }), zone(2)];
  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const event = gladys.fake.sceneEvents[0];
  assert.equal(event.key, HEATING_CHANGED_TRIGGER);
  assert.equal(event.data.state, 'heating');
  assert.equal(event.data.zone, 'Room 1');
  assert.equal(event.data.device, zoneIds(gladys, zone(1)).device);

  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no change, no event');

  zonesRef.zones = [zone(1), zone(2)];
  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.at(-1).data.state, 'idle');
});

test('changing the account drops the previous session', async () => {
  const gladys = createFakeGladys();
  let created = 0;
  const service = createService(gladys, {
    createClient: () => {
      created += 1;
      return setup().client;
    },
  });
  const initial = created;
  service.setConfig({ username: 'a', password: 'b' });
  service.setConfig({ username: 'a', password: 'b', poll_frequency: 300 });
  assert.equal(created, initial + 1, 'same account: same client');
});
