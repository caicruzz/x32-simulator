# audio-mixer-controls

Vue 3 controls for audio mixer interfaces: faders, knobs, buttons, LED meters and scribble strips. Every control is keyboard accessible, skinnable through CSS custom properties, and also ships as standard custom elements for use without Vue.

Status: 0.x. The API may still change before 1.0.

**Docs and live demos:** https://caicruzz.github.io/x32-simulator/controls/

## Install

```sh
npm install audio-mixer-controls vue
```

## Use with Vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ConsoleFader, ConsoleKnob, ConsoleButton, LevelMeter, SkinProvider, digitalConsoleSkin, consoleFaderTaper } from 'audio-mixer-controls'
import 'audio-mixer-controls/style.css'

const fader = ref(0), gain = ref(30), mute = ref(false)
const level = () => analyserPeak() // return a linear peak (0..1+) each frame
</script>

<template>
  <SkinProvider :skin="digitalConsoleSkin">
    <ConsoleKnob v-model="gain" label="Gain" :min="-12" :max="60" />
    <ConsoleButton v-model="mute" label="MUTE" printed color="#ff5a2a" />
    <div style="height: 300px; display: flex">
      <ConsoleFader v-model="fader" label="Channel 1" :min="-90" :max="10" :taper="consoleFaderTaper" />
      <LevelMeter :source="level" label="Channel 1 level" :target-zone="[-18, -6]" />
    </div>
  </SkinProvider>
</template>
```

## Use without Vue (custom elements)

```html
<script type="module">
  import { defineAudioMixerElements } from 'audio-mixer-controls/elements'
  defineAudioMixerElements() // registers <amc-fader>, <amc-knob>, <amc-button>, <amc-led>, <amc-meter>, <amc-scribble>

  const fader = document.querySelector('amc-fader')
  fader.modelValue = -12
  fader.addEventListener('update:modelValue', e => { fader.modelValue = e.detail[0] })
</script>

<amc-fader label="Channel 1" style="height: 300px"></amc-fader>
```

Vue must be resolvable as `vue` (it is a peer dependency). Set function and object props (`source`, `taper`, `format`) as JavaScript properties. Events are `CustomEvent`s whose `detail` is the argument list. To restyle, set tokens on the elements, for example with `skinCss(digitalConsoleSkin, 'amc-fader, amc-knob, amc-button, amc-meter')`.

## Controls

| Component | Element | What it is |
| --- | --- | --- |
| `ConsoleFader` | `amc-fader` | Vertical fader with printed scale. Drag the cap (Shift for fine), press the track to jump, keyboard, wheel when focused, double-click to reset. |
| `ConsoleKnob` | `amc-knob` | Rotary control with a value ring; `bipolar` for pan. Same behavior as the fader. |
| `ConsoleButton` | `amc-button` | Latching or momentary button with lit state; `printed` puts the label on the panel below it. |
| `LevelMeter` | `amc-meter` | Canvas LED ladder with release ballistics, peak hold, clip latch and an optional target zone. Exposes `reading` (dB, clipped, in zone). |
| `SignalLed` | `amc-led` | Single status LED. |
| `ScribbleStrip` | `amc-scribble` | Coloured channel label display. |
| `SkinProvider` | n/a | Applies a skin to everything inside it. |

Shared props: `label` (accessible name), `controlId` (stable id written to `data-control-id`), `highlighted` (pulsing glow for tutorials), `disabled`, `hidden`. Faders and knobs expose `demo(target)`, which animates to a value, and emit `interaction-start` / `interaction-end`.

## Tapers and skins

- `linearTaper(min, max)`, `breakpointTaper(points)` and `consoleFaderTaper` (four-segment digital console fader law, −90 to +10 dB) map travel to value.
- `genericSkin` and `digitalConsoleSkin` are plain objects: CSS tokens (`--cc-*`), default fader marks and a meter LED ladder. Make your own by copying one and changing values.
- `MeterState` and `toDb` are the meter math, usable on their own.

## Releasing (maintainers)

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Merge to main, then push a tag `audio-mixer-controls-v<version>`. The `publish-controls` workflow tests, builds and publishes with npm trusted publishing.

## License

MIT
