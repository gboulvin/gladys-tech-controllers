// -----------------------------------------------------------------------------
// Device type: ZONE. One Gladys device per heated zone (room) of a Tech
// controller: measured temperature, setpoint (the only command), valve /
// relay state, mode and, when the sensor has one, humidity.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'zone';

// Feature keys: they are part of the external ids, never rename them.
export const FEATURE = {
  TEMPERATURE: 'temperature',
  TARGET: 'target-temperature',
  HEATING: 'heating',
  MODE: 'mode',
  HUMIDITY: 'humidity',
};

export const TARGET_MIN = 5;
export const TARGET_MAX = 35;

/** The platform id of a zone: module udid + zone id (unique and stable). */
export const platformId = (zone) => `${zone.moduleUdid}-${zone.id}`;

export const zoneIds = (gladys, zone) => gladys.externalIds(DEVICE_TYPE, platformId(zone));

export function buildZoneDevice(gladys, zone) {
  const ids = zoneIds(gladys, zone);
  const features = [
    {
      name: 'Temperature',
      external_id: ids.feature(FEATURE.TEMPERATURE),
      category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.CELSIUS,
      min: -50,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
    {
      name: 'Target temperature',
      external_id: ids.feature(FEATURE.TARGET),
      category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
      type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
      unit: DEVICE_FEATURE_UNITS.CELSIUS,
      min: TARGET_MIN,
      max: TARGET_MAX,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      name: 'Valve open',
      external_id: ids.feature(FEATURE.HEATING),
      category: DEVICE_FEATURE_CATEGORIES.SWITCH,
      type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      min: 0,
      max: 1,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
    {
      name: 'Mode',
      external_id: ids.feature(FEATURE.MODE),
      category: DEVICE_FEATURE_CATEGORIES.TEXT,
      type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
      min: 0,
      max: 0,
      read_only: true,
      has_feedback: false,
      keep_history: false,
    },
  ];
  if (zone.humidity !== null) {
    features.push({
      name: 'Humidity',
      external_id: ids.feature(FEATURE.HUMIDITY),
      category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
      unit: DEVICE_FEATURE_UNITS.PERCENT,
      min: 0,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
  }
  return {
    name: `${zone.name} (${zone.moduleName})`,
    external_id: ids.device,
    // Polled once a minute at most; the user's interval is applied by the
    // service cache (src/devices/index.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

/** A text feature takes a `text`, a numeric one a `state`. */
export const stateEntry = (featureId, value) =>
  typeof value === 'string'
    ? { device_feature_external_id: featureId, text: value }
    : { device_feature_external_id: featureId, state: value };

/** The states to publish for a zone; a value the cloud did not give is skipped. */
export function zoneStates(gladys, zone) {
  const ids = zoneIds(gladys, zone);
  const states = [
    { key: FEATURE.TEMPERATURE, state: zone.currentTemperature },
    { key: FEATURE.TARGET, state: zone.targetTemperature },
    { key: FEATURE.HEATING, state: zone.heating ? 1 : 0 },
    { key: FEATURE.MODE, state: zone.mode },
    { key: FEATURE.HUMIDITY, state: zone.humidity },
  ];
  return states
    .filter(({ state }) => state !== null)
    .map(({ key, state }) => stateEntry(ids.feature(key), state));
}
