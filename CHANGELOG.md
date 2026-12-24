# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-11

### Added

- First version of the Tech Controllers integration, created from the Gladys JavaScript template.
- One device per heating zone read from the TECH Sterowniki cloud (emodul.eu): temperature, target temperature (settable), valve state, mode and humidity.
- Scene trigger "Valve opened or closed", scene actions "Set a zone setpoint" and "Refresh the zones", and the "Heating zones" dashboard widget.
- "Test the connection" button, and descriptions and texts in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1, unchanged).

### Removed

- The demo devices, weather provider, scene trigger, action and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-tech-controllers/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-tech-controllers/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-tech-controllers/releases/tag/v1.1.0
