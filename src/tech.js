// -----------------------------------------------------------------------------
// Client of the TECH Sterowniki cloud (emodul.eu), the service the eModul /
// Tech mobile app talks to. The controllers have no documented local API: the
// cloud is the only transport.
//
// The shapes below follow the Home Assistant "Tech Controllers" integration,
// which uses the same unofficial API. The API can change without notice: every
// field is read defensively.
// -----------------------------------------------------------------------------

export const API_BASE_URL = 'https://emodul.eu/api/v1/';
const REQUEST_TIMEOUT_MS = 15_000;
// Tech sends temperatures in tenths of degrees; -1 means "no sensor".
const NO_VALUE = -1;

export class TechAuthError extends Error {}

const tenths = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value !== NO_VALUE
    ? Math.round(value) / 10
    : null;

/**
 * Turn the raw data of one module into zones. A zone is a heated room.
 * Identifiers are the ones of the platform (module udid + zone id), never the
 * labels, which the user can rename.
 */
export function parseZones(module, data) {
  const elements = data?.zones?.elements;
  if (!Array.isArray(elements)) {
    return [];
  }
  return elements
    .filter((element) => element?.zone?.id !== undefined && element.zone.id !== null)
    .map((element) => {
      const { zone, mode, description } = element;
      const relay = zone.flags?.relayState;
      return {
        id: String(zone.id),
        moduleUdid: String(module.udid),
        moduleName: module.name ?? String(module.udid),
        name: description?.name || `Zone ${zone.id}`,
        currentTemperature: tenths(zone.currentTemperature),
        targetTemperature: tenths(zone.setTemperature),
        humidity:
          typeof zone.humidity === 'number' && zone.humidity >= 0 && zone.humidity <= 100
            ? zone.humidity
            : null,
        heating: relay === 'on',
        mode: typeof mode?.mode === 'string' ? mode.mode : 'unknown',
        modeId: mode?.id ?? null,
      };
    });
}

/**
 * @param {{ fetch?: typeof fetch, baseUrl?: string }} [options] `fetch` is
 * injectable so the tests never touch the network.
 */
export function createTechClient({
  fetch: doFetch = globalThis.fetch,
  baseUrl = API_BASE_URL,
} = {}) {
  let session = null; // { userId, token }

  async function request(method, path, body, token) {
    const response = await doFetch(new URL(path, baseUrl), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) {
      throw new TechAuthError(`HTTP ${response.status}`);
    }
    if (!response.ok) {
      throw new Error(`Tech cloud answered HTTP ${response.status}`);
    }
    return response.json();
  }

  async function login(username, password) {
    const result = await request('POST', 'authentication', { username, password });
    if (result?.authenticated === false || !result?.token || result.user_id === undefined) {
      throw new TechAuthError('Invalid credentials');
    }
    session = { userId: String(result.user_id), token: result.token };
  }

  // Authenticated call: log in on demand, and once more when the token expired.
  async function call(credentials, method, path, body) {
    if (!session) {
      await login(credentials.username, credentials.password);
    }
    const url = (p) => `users/${session.userId}/${p}`;
    try {
      return await request(method, url(path), body, session.token);
    } catch (err) {
      if (!(err instanceof TechAuthError)) throw err;
      session = null;
      await login(credentials.username, credentials.password);
      return request(method, url(path), body, session.token);
    }
  }

  return {
    /** Check the credentials against the cloud (fresh login). */
    async testLogin(credentials) {
      session = null;
      await login(credentials.username, credentials.password);
    },

    /** Every zone of every module of the account. */
    async fetchZones(credentials) {
      const modules = await call(credentials, 'GET', 'modules');
      const zones = [];
      for (const module of Array.isArray(modules) ? modules : []) {
        if (module?.udid === undefined) continue;
        const data = await call(credentials, 'GET', `modules/${encodeURIComponent(module.udid)}`);
        zones.push(...parseZones(module, data));
      }
      return zones;
    },

    /** Constant-temperature setpoint for a zone (what the app does too). */
    async setZoneTemperature(credentials, zone, temperature) {
      await call(credentials, 'POST', `modules/${encodeURIComponent(zone.moduleUdid)}/zones`, {
        mode: {
          id: zone.modeId,
          parentId: Number(zone.id),
          mode: 'constantTemp',
          constTempTime: 60,
          setTemperature: Math.round(temperature * 10),
          scheduleIndex: 0,
        },
      });
    },
  };
}
