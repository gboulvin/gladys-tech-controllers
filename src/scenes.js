// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`.
// `fields` arrive resolved; the result carries the declared `outputs`. A throw
// fails this action only. Never fire a scene event as a consequence of an
// action: a scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_zone_temperature(service, { fields }) {
    logger.info(`Scene action set_zone_temperature <- ${fields.device}`);
    await service.refresh(); // the zone list may be empty right after a start
    const zone = await service.setTarget(fields.device, fields.temperature);
    return { applied: true, temperature: zone.targetTemperature };
  },

  async refresh_zones(service) {
    logger.info('Scene action refresh_zones');
    const zones = await service.refresh({ force: true });
    return { zones: zones.length };
  },
};
