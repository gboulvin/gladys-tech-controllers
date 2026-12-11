# Tech Controllers

TECH-Sterowniki-Heizungsregler (eModul): Zonen, Solltemperaturen, Temperaturen, Ventile und Modus.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Tech Controllers** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

1. Geben Sie Benutzername und Passwort Ihres [emodul.eu](https://emodul.eu)-Kontos ein (das der eModul-/Tech-App).
2. Ändern Sie bei Bedarf das Aktualisierungsintervall (standardmäßig 120 s, mindestens eine Minute).
3. Speichern Sie und klicken Sie auf **Verbindung testen**: Die Anzahl der gefundenen Zonen wird angezeigt.
4. Die Integration erreicht die Regler über die **Tech-Cloud**: Es gibt keine lokale API, daher ist eine Internetverbindung nötig. Das Passwort wird von Gladys gespeichert und nie in die Logs geschrieben.

## Verwendung

Öffnen Sie den Tab **Erkennung**: Jede Heizzone Ihrer Regler wird als Gerät angeboten. Eine Zone hat eine Temperatur, eine Solltemperatur (die einzige änderbare), eine Anzeige _Ventil offen_, den Modus (Zeitplan, konstante Temperatur ...) und die Luftfeuchtigkeit, falls der Sensor sie misst.

Eine geänderte Solltemperatur hält die Zone konstant auf diesem Wert, wie in der App. Die Werte werden im konfigurierten Intervall aktualisiert.

## Szenen und Dashboards

- **Auslöser** _Ventil geöffnet oder geschlossen_: wird ausgelöst, wenn eine Zone zu heizen beginnt oder aufhört (Filter: Zone und Zustand; Variablen: Zone, Zustand, Temperatur, Solltemperatur).
- **Aktionen**: _Solltemperatur einer Zone setzen_ und _Zonen aktualisieren_.
- **Widget** _Heizzonen_: Live-Temperatur jeder Zone, Ventilzustand und Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-tech-controllers/issues). Nicht mit TECH Sterowniki verbunden; die Cloud-API ist inoffiziell und kann sich ändern.
