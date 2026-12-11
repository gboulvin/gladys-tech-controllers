import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';

export const credentials = { username: 'user@example.com', password: 'secret' };

// A zone as the Tech cloud sends it (temperatures in tenths of degrees).
export const rawZone = (id, overrides = {}) => ({
  zone: {
    id,
    currentTemperature: 215,
    setTemperature: 220,
    humidity: 45,
    flags: { relayState: 'off' },
    ...overrides.zone,
  },
  description: { name: `Room ${id}` },
  mode: { id: 100 + id, mode: 'schedule', ...overrides.mode },
});

/** A fake Tech client: the tests never touch the network. */
export function fakeClient(zonesRef) {
  const calls = { setZoneTemperature: [], fetchZones: 0, testLogin: 0 };
  return {
    calls,
    async testLogin() {
      calls.testLogin += 1;
    },
    async fetchZones() {
      calls.fetchZones += 1;
      return zonesRef.zones;
    },
    async setZoneTemperature(creds, zone, temperature) {
      calls.setZoneTemperature.push({ zone: zone.id, temperature });
    },
  };
}

export const zone = (id, overrides = {}) => ({
  id: String(id),
  moduleUdid: 'udid-1',
  moduleName: 'Controller',
  name: `Room ${id}`,
  currentTemperature: 21.5,
  targetTemperature: 22,
  humidity: 45,
  heating: false,
  mode: 'schedule',
  modeId: 100 + id,
  ...overrides,
});

export function setup(initialZones = [zone(1), zone(2)]) {
  const gladys = createFakeGladys();
  const zonesRef = { zones: initialZones };
  const client = fakeClient(zonesRef);
  const service = createService(gladys, { createClient: () => client });
  service.setConfig(credentials);
  return { gladys, service, client, zonesRef };
}
