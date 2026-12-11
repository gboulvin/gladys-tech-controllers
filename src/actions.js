// Manifest `actions`: buttons of the Configuration screen. The resolved
// message is shown under the button, a thrown error too.

import { NotConfiguredError } from './devices/index.js';
import { TechAuthError } from './tech.js';
import { t } from './i18n.js';

export const ACTIONS = {
  async test_connection(service) {
    try {
      const count = await service.testConnection();
      return t(
        `Connected to the Tech cloud: ${count} zone(s) found.`,
        `Connecté au cloud Tech : ${count} zone(s) trouvée(s).`,
        `Mit der Tech-Cloud verbunden: ${count} Zone(n) gefunden.`,
        `Conectado a la nube Tech: ${count} zona(s) encontrada(s).`,
      );
    } catch (err) {
      if (err instanceof NotConfiguredError) {
        return t(
          'Enter your username and password, save, then try again.',
          "Renseignez l'identifiant et le mot de passe, enregistrez, puis réessayez.",
          'Geben Sie Benutzername und Passwort ein, speichern Sie und versuchen Sie es erneut.',
          'Introduzca usuario y contraseña, guarde e inténtelo de nuevo.',
        );
      }
      if (err instanceof TechAuthError) {
        return t(
          'Login refused: check your emodul.eu username and password.',
          'Connexion refusée : vérifiez identifiant et mot de passe emodul.eu.',
          'Anmeldung abgelehnt: Prüfen Sie Benutzername und Passwort von emodul.eu.',
          'Acceso rechazado: compruebe usuario y contraseña de emodul.eu.',
        );
      }
      throw err;
    }
  },
};
