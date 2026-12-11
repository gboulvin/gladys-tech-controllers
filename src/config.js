// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. This module provides the defaults and
// normalizes the received object, so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest config_schema.
export const DEFAULT_CONFIG = {
  // Account of the emodul.eu portal (the one of the eModul / Tech mobile app).
  username: '',
  password: '',
  // Seconds between two reads of the cloud. Gladys polls at most once a
  // minute: slower intervals are applied by caching (see src/devices/index.js).
  // The Tech cloud is rate-limited, hence the 2 minutes default.
  poll_frequency: 120,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    // A form can send a string; stay within the manifest bounds.
    poll_frequency: Number.isFinite(poll) ? Math.min(3600, Math.max(60, poll)) : 120,
  };
}

export function hasCredentials(config) {
  return config.username !== '' && config.password !== '';
}
