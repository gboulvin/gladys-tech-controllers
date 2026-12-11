import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { ZONES_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { setup, zone } from './helpers.js';

const widget = WIDGETS[ZONES_OVERVIEW_WIDGET];

test('the zones overview is rendered exactly as sent', async () => {
  const { gladys, service } = setup([zone(1), zone(2, { heating: true })]);
  await service.discover();
  const content = await widget.get(gladys, { service });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const { gladys, service } = setup();
  const featureIds = new Set(
    (await service.discover()).flatMap((device) => device.features.map((f) => f.external_id)),
  );
  const tiles = (await widget.get(gladys, { service })).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('without zones the widget says what to do, and stays valid', async () => {
  const { gladys, service } = setup([]);
  const content = await widget.get(gladys, { service });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('a dozen zones stay within the content budget', async () => {
  const many = Array.from({ length: 12 }, (_, i) => zone(i + 1));
  const { gladys, service } = setup(many);
  await service.discover();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { service })), []);
});

test('the refresh button reads the cloud, an unknown action throws', async () => {
  const { gladys, service, client } = setup();
  const reads = client.calls.fetchZones;
  const toast = await widget.action(gladys, { actionKey: 'refresh', service });
  assert.match(toast.en, /2 zone/);
  assert.equal(client.calls.fetchZones, reads + 1);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', service }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, [ZONES_OVERVIEW_WIDGET]);
});
