# Tech Controllers

TECH Sterowniki heating controllers (eModul): zones, setpoints, temperatures, valves and mode.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Tech Controllers** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Enter the username and password of your [emodul.eu](https://emodul.eu) account (the one of the eModul / Tech mobile app).
2. Optionally change the refresh interval (120 s by default, one minute minimum).
3. Save, then press **Test the connection**: the number of zones found is displayed.
4. The integration reaches the controllers through the **Tech cloud**: there is no local API, so an internet connection is required. The password is stored by Gladys and never written to the logs.

## Usage

Open the **Discovery** tab: each heating zone of your controllers is offered as a device. Each zone has a temperature, a target temperature (the one you can change), a _valve open_ indicator, the mode (schedule, constant temperature...) and the humidity when the sensor has one.

Changing the target temperature holds a constant temperature in the zone, like the mobile app does. Values are refreshed at the configured interval.

## Scenes and dashboards

- **Trigger** _Valve opened or closed_: fired when a zone starts or stops heating (filter by zone and state; variables: zone, state, temperature, target temperature).
- **Actions**: _Set a zone setpoint_ and _Refresh the zones_.
- **Widget** _Heating zones_: live temperature of each zone, valve state and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-tech-controllers/issues). Not affiliated with TECH Sterowniki; the cloud API is unofficial and may change.
