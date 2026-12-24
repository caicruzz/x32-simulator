# First Mix

A browser-only live sound training game built with Vue 3, TypeScript and Web Audio, in English and Spanish. Level 1 teaches signal flow (gain, channel fader, Main LR bus, main fader, front of house) on an X32 Compact-style console, with step-by-step objectives, hints and a live signal-flow strip; a free-play screen has no objectives. Progress is saved in `localStorage`. Five synchronized stems of a 3-minute song (vocal, guitar, bass, drums, piano) live in `public/audio` as mono 128 kbps MP3s; each channel has a download link in free play. Free play plays the whole song; levels loop an 8-bar chorus where every track plays (`LEVEL1_LOOP`). Real songs have quiet passages, so gain and balance objectives judge each channel by the loudest peak of the last 30 seconds, adjusted for the current gain (`SignalMonitor.inputLevelDb`).

## Development

Use Node 22.12+ (validated on Node 24). Run `npm ci`, then `npm run dev`. Run `npm run build` for type checking and a static production build in `dist`. Run `npm test` for unit tests. Deploy the entire dist directory, including audio, to a static host. No backend or credentials needed.

Press Start the band (level) or Play the band (free play) to enable browser audio and start every stem at the same audio-clock time. Turn physical speaker volume down initially. Gain and faders use decibel-to-amplitude conversion; the bottom fader position is silence. Input meters are pre-fader; stereo output meters are post-master. This teaches signal flow, not exact X32 hardware emulation or calibrated X32 metering. There is no EQ, effects, patching, or auxiliary routing.

## Control library

`packages/audio-mixer-controls` is the reusable control library, published separately under MIT (see its README). It holds `ConsoleFader`, `ConsoleKnob`, `ConsoleButton`, `SignalLed`, `ScribbleStrip` and a canvas `LevelMeter`, built on headless composables (`useContinuousControl`, `useToggle`), taper math (including a digital console fader law) and a skin layer (`SkinProvider`, `genericSkin`). The app imports it from source through an alias, so no library build is needed for development. `npm run build:lib` builds the package (ESM, type declarations, CSS and a custom elements bundle). The docs site, with live demos and the API reference, is a second page of this Vite app: open `/controls/` on the dev server. It is published with the game on GitHub Pages (see `.github/workflows/pages.yml`).

## Console

`src/console` models an X32 Compact-style surface: a console profile (`profile.ts`: fader law, real preamp gain range −12 to +60 dB, meter ladders), a reactive console state (`state.ts`: channels, selection, Main LR assign, mute) and the surface components. Stems enter at mic level (−40 dB trim), so well-set gains sit around +35 to +45 dB. A soft clipper after the gain stage makes over-gained channels distort and light CLIP.

## Languages

The game is in English and Spanish (neutral Latin American, tú), using vue-i18n. Strings live in `src/i18n/locales/`: `en.ts` is the source of truth and every other locale is typed against it, so a missing key fails the type check. Level content keeps its logic in `src/game/level1.ts` and points to its text by message key (`msg`); `src/game/text.ts` resolves it. The starting language comes from `?lang=es` (for shared links, not saved), then the player's saved choice, then the browser language, then English; the header switch saves the choice in localStorage. Printed console labels (GAIN, SELECT, MAIN LR BUS…) stay in English as on the real desk, and the Spanish coach text names them as printed.

To add a language: copy `en.ts` to `<code>.ts`, translate it, and add it to `LOCALES` and `messages` in `src/i18n/index.ts`. `src/i18n/i18n.test.ts` checks that every locale has the same keys, no empty strings, only known placeholders, and that every Level 1 text resolves.

## Browser validation

With the development server running, `npm run test:e2e` uses Playwright and Chromium to check playback, pre-fader metering, channel silence, master silence, restart, Level 1 stage 1 with hints and saved progress, the docs page, and mobile page bounds. Playwright must be available in the test environment; set CHROMIUM_PATH to use a specific Chromium binary.
