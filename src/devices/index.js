// -----------------------------------------------------------------------------
// Device service. The zones come from the Tech cloud (they are not known in
// advance), so the registry is a small stateful service instead of a static
// list of blueprints: it caches the zones, serves discovery, polls, commands
// and fires the scene trigger.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from '../config.js';
import { createTechClient } from '../tech.js';
import {
  TARGET_MAX,
  TARGET_MIN,
  FEATURE,
  buildZoneDevice,
  stateEntry,
  zoneIds,
  zoneStates,
} from './zone.js';

const logger = createLogger({ name: 'zones' });

// Gladys' poll ticks drift by a few milliseconds: a refresh due within the
// next half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

// Scene trigger fired when a valve opens or closes (manifest `scene_triggers`).
export const HEATING_CHANGED_TRIGGER = 'heating_changed';
export const SCENE_TRIGGER_KEYS = [HEATING_CHANGED_TRIGGER];

export class NotConfiguredError extends Error {}

export function createService(gladys, { createClient = createTechClient } = {}) {
  let config = normalizeConfig();
  let client = createClient();
  let zones = new Map(); // device external_id -> zone
  let lastRefresh = 0;
  let inflight = null;

  const credentials = () => ({ username: config.username, password: config.password });

  const service = {
    setConfig(newConfig) {
      const next = normalizeConfig(newConfig);
      if (next.username !== config.username || next.password !== config.password) {
        client = createClient(); // drop the session of the previous account
        lastRefresh = 0;
      }
      config = next;
    },

    get config() {
      return config;
    },

    isConfigured: () => hasCredentials(config),

    zones: () => [...zones.values()],

    findZone: (externalId) => zones.get(externalId),

    /** Check the credentials, resolves the number of zones found. */
    async testConnection() {
      if (!hasCredentials(config)) throw new NotConfiguredError('Missing credentials');
      await client.testLogin(credentials());
      return (await service.refresh({ force: true })).length;
    },

    /**
     * Read the cloud (at most once per `poll_frequency` unless forced),
     * publish the states and fire the trigger for the valves that changed.
     * Concurrent callers (one poll per zone) share one request.
     */
    async refresh({ force = false } = {}) {
      if (!hasCredentials(config)) throw new NotConfiguredError('Missing credentials');
      if (inflight) return inflight;
      const due = Date.now() - lastRefresh >= config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
      if (!force && !due && zones.size > 0) return service.zones();
      inflight = (async () => {
        const fresh = await client.fetchZones(credentials());
        const previous = zones;
        zones = new Map(fresh.map((zone) => [zoneIds(gladys, zone).device, zone]));
        lastRefresh = Date.now();
        const states = fresh.flatMap((zone) => zoneStates(gladys, zone));
        for (let i = 0; i < states.length; i += 100) {
          await gladys.publishStates(states.slice(i, i + 100));
        }
        await fireHeatingEvents(previous);
        return fresh;
      })();
      try {
        return await inflight;
      } finally {
        inflight = null;
      }
    },

    /** Discovery payload: every zone of the account. */
    async discover() {
      if (!hasCredentials(config)) return [];
      await service.refresh({ force: true });
      return service.zones().map((zone) => buildZoneDevice(gladys, zone));
    },

    async poll(device) {
      if (!hasCredentials(config)) return false;
      await service.refresh();
      return zones.has(device.external_id);
    },

    /** Command: set the setpoint of a zone, from its feature. */
    async setTarget(externalId, value) {
      const zone = zones.get(externalId);
      if (!zone) throw new Error(`Unknown zone ${externalId}`);
      const target = Number(value);
      if (!Number.isFinite(target) || target < TARGET_MIN || target > TARGET_MAX) {
        throw new Error(`Target temperature out of range (${TARGET_MIN}-${TARGET_MAX})`);
      }
      await client.setZoneTemperature(credentials(), zone, target);
      const ids = zoneIds(gladys, zone);
      zone.targetTemperature = target;
      zone.mode = 'constantTemp';
      await gladys.publishStates([
        { device_feature_external_id: ids.feature(FEATURE.TARGET), state: target },
        stateEntry(ids.feature(FEATURE.MODE), 'constantTemp'),
      ]);
      return zone;
    },
  };

  // Fires only on a transition seen between two reads: the first read after a
  // start has nothing to compare with and stays silent.
  async function fireHeatingEvents(previous) {
    for (const [externalId, zone] of zones) {
      const before = previous.get(externalId);
      if (!before || before.heating === zone.heating) continue;
      try {
        await gladys.publishSceneEvent(HEATING_CHANGED_TRIGGER, {
          device: externalId,
          zone: zone.name,
          state: zone.heating ? 'heating' : 'idle',
          temperature: zone.currentTemperature ?? 0,
          target_temperature: zone.targetTemperature ?? 0,
        });
      } catch (err) {
        logger.error('Scene event publication failed', err);
      }
    }
  }

  return service;
}
