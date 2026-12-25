# Changelog

## 0.1.1 (2026-12-25)

- First release published from CI with npm trusted publishing (provenance). Adds the docs site link (homepage), bugs URL and this changelog to the package. No API changes.

## 0.1.0 (2026-12-25)

First public release.

- `ConsoleFader`, `ConsoleKnob`, `ConsoleButton`, `LevelMeter`, `SignalLed`, `ScribbleStrip`, `SkinProvider`.
- Tapers: `linearTaper`, `breakpointTaper`, `consoleFaderTaper` (digital console fader law, −90 to +10 dB).
- Skins: `genericSkin`, `digitalConsoleSkin`, `skinCss`.
- Meter ballistics (`MeterState`): instant attack, release, peak hold, clip latch, target zone.
- Custom elements build: `audio-mixer-controls/elements` with `defineAudioMixerElements()`.
- Keyboard, wheel and pointer control; ARIA roles and values on every control; highlight state for tutorials.
