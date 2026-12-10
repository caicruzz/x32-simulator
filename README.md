# First Mix

A browser-only, four-channel audio routing trainer built with Vue 3, TypeScript and Web Audio. Includes an original 96-second synthetic practice arrangement at 80 BPM (C–G–Am–F). The vocal is a synthesized melody, not a recorded singer. Four synchronized mono WAV stems live in `public/audio`; each channel has a download link. `src/song.ts` contains the synthesis source.

## Development

Use Node 22.12+ (validated on Node 24). Run `npm ci`, then `npm run dev`. Run `npm run build` for type checking and a static production build in `dist`. Run `npm test` for unit tests. Deploy the entire dist directory, including audio, to a static host. No backend or credentials needed.

Press Start training to enable browser audio and start every stem at the same audio-clock time. Stop then Start restarts the song. Turn physical speaker volume down initially. Gain and faders use decibel-to-amplitude conversion; the bottom fader position is silence. Input meters are pre-fader; stereo output meters are post-master. This teaches signal flow, not exact X32 hardware emulation or calibrated X32 metering. There is no EQ, effects, patching, or auxiliary routing.

## Control library

`packages/audio-mixer-controls` is the reusable control library, published separately under MIT (see its README). It holds `ConsoleFader`, `ConsoleKnob`, `ConsoleButton`, `SignalLed`, `ScribbleStrip` and a canvas `LevelMeter`, built on headless composables (`useContinuousControl`, `useToggle`), taper math (including a digital console fader law) and a skin layer (`SkinProvider`, `genericSkin`). The app imports it from source through an alias, so no library build is needed for development. `npm run build:lib` builds the package (ESM, type declarations, CSS and a custom elements bundle). With the dev server running, open `/?playground` to see every control in every state; the playground is excluded from production builds.

## Console

`src/console` models an X32 Compact-style surface: a console profile (`profile.ts`: fader law, real preamp gain range −12 to +60 dB, meter ladders), a reactive console state (`state.ts`: channels, selection, Main LR assign, mute) and the surface components. Stems enter at mic level (−40 dB trim), so well-set gains sit around +35 to +45 dB. A soft clipper after the gain stage makes over-gained channels distort and light CLIP.

## Browser validation

With the development server running, `npm run test:e2e` uses Playwright and Chromium to check playback, pre-fader metering, channel silence, master silence, restart, and mobile page bounds. Playwright must be available in the test environment; set CHROMIUM_PATH to use a specific Chromium binary.
