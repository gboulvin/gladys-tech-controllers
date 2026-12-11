// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device catalog (src/devices/). It holds
// NO hardware logic: all the control "work" lives in the device modules. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { createService } from './src/devices/index.js';
import { t } from './src/i18n.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

// Application-level status shown in the Configuration screen.
async function reportStatus(error) {
  if (!service.isConfigured()) {
    await gladys.setConnectionStatus(
      false,
      t(
        'Enter your emodul.eu username and password.',
        "Renseignez l'identifiant et le mot de passe emodul.eu.",
        'Geben Sie Benutzername und Passwort von emodul.eu ein.',
        'Introduzca usuario y contraseña de emodul.eu.',
      ),
    );
  } else if (error) {
    await gladys.setConnectionStatus(
      false,
      t(
        'Tech cloud unreachable or login refused, check the logs.',
        'Cloud Tech injoignable ou connexion refusée, consultez les logs.',
        'Tech-Cloud nicht erreichbar oder Anmeldung abgelehnt, siehe Logs.',
        'Nube Tech inaccesible o acceso rechazado, consulte los registros.',
      ),
    );
  } else {
    await gladys.setConnectionStatus(true);
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the zones');
  await gladys.publishDiscoveredDevices(await service.discover());
});

// --- Command: the user changes a setpoint ------------------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // The service only knows the setpoint feature as a command.
  await service.setTarget(device.external_id, value);
});

// --- Polling: Gladys refreshes a device (the service caches the cloud read) --
gladys.onPoll(async (device) => {
  await service.poll(device);
});

// --- Manifest actions, scene actions, widgets --------------------------------
for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(service));
}
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, { fields }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, service }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, service }),
    );
  }
}

// Read the cloud and publish the zones; report the outcome. Never throws.
async function sync() {
  let failed = false;
  if (service.isConfigured()) {
    try {
      await gladys.publishDiscoveredDevices(await service.discover());
    } catch (err) {
      failed = true;
      // The message never carries the credentials.
      logger.error(`Tech cloud read failed: ${err.message}`);
    }
  }
  await reportStatus(failed);
  refreshWidgets(gladys);
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.setConfig(newConfig);
  await sync();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    service.setConfig(await gladys.getConfig());
    await sync();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(
        false,
        t(
          'Initialization failed, check the integration logs.',
          "L'initialisation a échoué, consultez les logs de l'intégration.",
          'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
          'La inicialización falló, consulte los registros de la integración.',
        ),
      )
      .catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Tech Controllers integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
