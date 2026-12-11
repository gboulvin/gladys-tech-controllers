// -----------------------------------------------------------------------------
// Dashboard widget `zones_overview`: the live temperature of each zone
// (device-bound tiles follow the published states), which valves are open, and
// a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, zoneIds } from './devices/zone.js';
import { t } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const ZONES_OVERVIEW_WIDGET = 'zones_overview';

const ACTIONS = { REFRESH: 'refresh' };

// The content has a size budget (checked with validateWidgetContent).
const MAX_ZONES = 6;

export const WIDGETS = {
  [ZONES_OVERVIEW_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${ZONES_OVERVIEW_WIDGET}`);
      const zones = service.zones().slice(0, MAX_ZONES);
      if (zones.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: t(
                'No zone yet: enter your emodul.eu account in the configuration.',
                'Aucune zone : renseignez votre compte emodul.eu dans la configuration.',
                'Noch keine Zone: Geben Sie Ihr emodul.eu-Konto in der Konfiguration ein.',
                'Ninguna zona: introduzca su cuenta emodul.eu en la configuración.',
              ),
            },
          ],
        };
      }
      return {
        ttl_seconds: 120,
        components: [
          ...zones.map((zone) => ({
            type: 'value',
            label: zone.name,
            icon: 'thermometer',
            device_feature: zoneIds(gladys, zone).feature(FEATURE.TEMPERATURE),
          })),
          {
            type: 'status',
            items: zones.map((zone) => ({
              label: zone.name,
              icon: 'flame',
              value: zone.heating
                ? t('Heating', 'Chauffe', 'Heizt', 'Calentando')
                : t('Idle', 'Repos', 'Ruhe', 'Reposo'),
              color: zone.heating ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
            })),
          },
          {
            type: 'button',
            label: t('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service }) {
      logger.info(`onWidgetAction <- ${ZONES_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const zones = await service.refresh({ force: true });
        return t(
          `${zones.length} zone(s) refreshed.`,
          `${zones.length} zone(s) actualisée(s).`,
          `${zones.length} Zone(n) aktualisiert.`,
          `${zones.length} zona(s) actualizada(s).`,
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
