<script setup lang="ts">
import { ref } from 'vue'
import {
  ConsoleButton, ConsoleFader, ConsoleKnob, LevelMeter, ScribbleStrip, SignalLed, SkinProvider,
  consoleFaderTaper, digitalConsoleSkin, genericSkin,
} from 'audio-mixer-controls'
import DocSection from './DocSection.vue'
import pkg from '../../packages/audio-mixer-controls/package.json'

const skinName = ref<'console' | 'generic'>('console')
const highlighted = ref(false)

// Demo state
const fader = ref(0), law = ref(-10), gain = ref(30), pan = ref(0)
const lr = ref(true), mute = ref(false), talk = ref(false)
const demoFader = ref<InstanceType<typeof ConsoleFader>>()
const demoKnob = ref<InstanceType<typeof ConsoleKnob>>()

// Fake signals for the meters: a level in dB that wanders, with a little noise.
const t0 = performance.now()
const wave = (mid: number, swing: number, hz: number) => () => {
  const t = (performance.now() - t0) / 1000
  return 10 ** ((mid + swing * Math.sin(2 * Math.PI * hz * t)) / 20) * (0.6 + 0.4 * Math.random())
}
const quiet = wave(-36, 8, 0.4), good = wave(-12, 5, 0.7), hot = wave(-4, 6, 0.3)
// The fader demo meter follows the fader, like a post-fader meter.
const postFader = () => good() * (fader.value <= -60 ? 0 : 10 ** (fader.value / 20))
const panText = (v: number) => (v === 0 ? 'C' : `${v < 0 ? 'L' : 'R'}${Math.abs(v)}`)
const gainText = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`

const end = '</' + 'script>'
const code = {
  install: 'npm install audio-mixer-controls vue',
  quick: `
<script setup lang="ts">
import { ref } from 'vue'
import { ConsoleFader, SkinProvider, digitalConsoleSkin, consoleFaderTaper } from 'audio-mixer-controls'
import 'audio-mixer-controls/style.css'

const level = ref(0)
${end}

<template>
  <SkinProvider :skin="digitalConsoleSkin">
    <div style="height: 300px; display: flex">
      <ConsoleFader v-model="level" label="Channel 1" :min="-90" :max="10" :taper="consoleFaderTaper" />
    </div>
  </SkinProvider>
</template>`,
  fader: `
<!-- A fader fills the height of its container. -->
<div style="height: 260px; display: flex">
  <ConsoleFader v-model="fader" label="Channel 1" />
</div>

<!-- Digital console fader law: −∞..+10 dB, unity at three quarters of travel. -->
<ConsoleFader v-model="db" label="Main" :min="-90" :max="10" :taper="consoleFaderTaper"
              :marks="[10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90]" />

<!-- Animate to a value, e.g. for a tutorial's "show me". -->
<ConsoleFader ref="f" v-model="fader" label="Demo" />
<button @click="f.demo(0)">Show me 0 dB</button>`,
  knob: `
<ConsoleKnob v-model="gain" label="Gain" :min="-12" :max="60" :step="0.5" :resolution="0.5" :size="72" />
<ConsoleKnob v-model="pan" label="Pan" bipolar :min="-100" :max="100" :step="5" :format="v => v ? (v < 0 ? 'L' : 'R') + Math.abs(v) : 'C'" />`,
  button: `
<ConsoleButton v-model="mainLR" label="MAIN LR" />
<ConsoleButton v-model="mute" label="MUTE" printed color="#ff5a2a" />
<ConsoleButton v-model="talk" label="TALK" mode="momentary" />`,
  meter: `
<script setup lang="ts">
// Feed the meter from an AnalyserNode. source() is called every animation frame.
const samples = new Float32Array(analyser.fftSize)
function peak() {
  analyser.getFloatTimeDomainData(samples)
  let max = 0
  for (const s of samples) max = Math.max(max, Math.abs(s))
  return max
}
${end}

<template>
  <div style="height: 240px; width: 14px">
    <LevelMeter :source="peak" label="Vocal level" :target-zone="[-18, -6]" />
  </div>
</template>`,
  misc: `
<ScribbleStrip number="1" name="Vocal" color="#2f6dff" />
<ScribbleStrip number="5" name="Ch05" color="#3a3b3f" dim />
<SignalLed :on="hasSignal" label="Signal" />
<SignalLed :on="clipping" label="Clip" tone="clip" />`,
  skins: `
import { genericSkin, digitalConsoleSkin, type Skin } from 'audio-mixer-controls'

// A skin is a plain object: CSS tokens, default fader marks and a meter ladder.
const mySkin: Skin = {
  ...digitalConsoleSkin,
  name: 'blue',
  tokens: { ...digitalConsoleSkin.tokens, '--cc-accent': '#3a8bff', '--cc-highlight': '#9cc4ff' },
}

// <SkinProvider :skin="mySkin"> … </SkinProvider>`,
  elements: `
<script type="module">
  import { defineAudioMixerElements } from 'audio-mixer-controls/elements'
  import 'audio-mixer-controls/style.css'
  defineAudioMixerElements() // <amc-fader>, <amc-knob>, <amc-button>, <amc-led>, <amc-meter>, <amc-scribble>

  const fader = document.querySelector('amc-fader')
  fader.modelValue = -12
  fader.addEventListener('update:modelValue', e => { fader.modelValue = e.detail[0] })
${end}

<amc-fader label="Channel 1" style="height: 300px"></amc-fader>`,
}
const nav = [
  ['install', 'Install'], ['fader', 'ConsoleFader'], ['knob', 'ConsoleKnob'], ['button', 'ConsoleButton'],
  ['meter', 'LevelMeter'], ['misc', 'Scribble strip and LED'], ['skins', 'Skins'], ['elements', 'Without Vue'], ['a11y', 'Accessibility'],
]
const base = import.meta.env.BASE_URL
</script>

<template>
  <SkinProvider :skin="skinName === 'console' ? digitalConsoleSkin : genericSkin">
    <main class="docs">
      <header>
        <strong>audio-mixer-controls <small>v{{ pkg.version }}</small></strong>
        <span><a href="https://github.com/caicruzz/x32-simulator/tree/main/packages/audio-mixer-controls">GitHub</a> · <a href="https://www.npmjs.com/package/audio-mixer-controls">npm</a> · <a :href="base">Built for First Mix ↗</a></span>
      </header>
      <section class="docs-hero">
        <div>
          <small>VUE 3 · WEB COMPONENTS · MIT</small>
          <h1>Faders, knobs and meters<br><em>that feel like a real console.</em></h1>
          <p>Accessible, skinnable controls for audio mixer interfaces. Console fader law, LED meters with real ballistics, and a highlight state for tutorials. No dependencies besides Vue.</p>
        </div>
        <div class="docs-hero-demo" aria-label="Live example">
          <div class="docs-strip">
            <ScribbleStrip number="1" name="Vocal" color="#2f6dff" />
            <ConsoleKnob v-model="gain" label="Hero gain" :min="-12" :max="60" :step="0.5" :resolution="0.5" :format="gainText" />
            <ConsoleButton v-model="mute" printed label="MUTE" accessible-name="Hero mute" color="#ff5a2a" />
            <div class="docs-strip-fader">
              <ConsoleFader v-model="law" label="Hero fader" :min="-90" :max="10" :taper="consoleFaderTaper" :marks="[10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90]" :resolution="0.5" />
              <div class="docs-meter"><LevelMeter :source="good" label="Hero level" :target-zone="[-18, -6]" /></div>
            </div>
          </div>
        </div>
      </section>

      <div class="docs-layout">
        <nav class="docs-nav" aria-label="Contents">
          <a v-for="[id, title] in nav" :key="id" :href="`#${id}`">{{ title }}</a>
          <div class="docs-options">
            <label>Skin <select v-model="skinName"><option value="console">Digital console</option><option value="generic">Generic</option></select></label>
            <label><input v-model="highlighted" type="checkbox"> Highlight all</label>
          </div>
        </nav>
        <div class="docs-body">
          <section id="install" class="doc-section">
            <h2>Install</h2>
            <pre><code>{{ code.install }}</code></pre>
            <p class="doc-lead">Status: 0.x. The API may still change before 1.0. Vue 3.5+ is a peer dependency. Import the stylesheet once.</p>
            <pre><code>{{ code.quick.trim() }}</code></pre>
          </section>

          <DocSection id="fader" title="ConsoleFader" component="ConsoleFader" :code="code.fader">
            <template #lead>Vertical fader with a printed scale. Drag the cap (hold Shift for fine moves), press the track to jump, use arrow keys, Page Up/Down, Home/End, the wheel when focused, or double-click to reset.</template>
            <figure><div class="tall"><ConsoleFader v-model="fader" label="Linear fader" :highlighted="highlighted" /></div><figcaption>Linear −60..+6</figcaption></figure>
            <figure><div class="tall"><ConsoleFader v-model="law" label="Console law fader" :min="-90" :max="10" :taper="consoleFaderTaper" :marks="[10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90]" :resolution="0.5" :highlighted="highlighted" /></div><figcaption>Console fader law</figcaption></figure>
            <figure><div class="tall"><LevelMeter :source="postFader" label="Post-fader level" /></div><figcaption>Follows the<br>linear fader</figcaption></figure>
            <figure><div class="tall"><ConsoleFader ref="demoFader" v-model="fader" label="Demo fader" :highlighted="highlighted" /></div><figcaption><button @click="demoFader?.demo(0)">Show me 0 dB</button></figcaption></figure>
            <figure><div class="tall"><ConsoleFader :model-value="-20" label="Disabled fader" disabled /></div><figcaption>Disabled</figcaption></figure>
          </DocSection>

          <DocSection id="knob" title="ConsoleKnob" component="ConsoleKnob" :code="code.knob">
            <template #lead>Rotary control with a value ring. Drag up and down, or use the same keys as the fader. <code>bipolar</code> grows the ring from the centre, for pan.</template>
            <figure><ConsoleKnob v-model="gain" label="Gain" :min="-12" :max="60" :step="0.5" :resolution="0.5" :size="72" :format="gainText" :highlighted="highlighted" /><figcaption>Gain {{ gainText(gain) }}</figcaption></figure>
            <figure><ConsoleKnob v-model="pan" label="Pan" bipolar :min="-100" :max="100" :step="5" :resolution="1" :format="panText" :highlighted="highlighted" /><figcaption>Pan {{ panText(pan) }}</figcaption></figure>
            <figure><ConsoleKnob ref="demoKnob" v-model="gain" label="Demo gain" :min="-12" :max="60" :resolution="0.5" :format="gainText" /><figcaption><button @click="demoKnob?.demo(40)">Show me +40</button></figcaption></figure>
          </DocSection>

          <DocSection id="button" title="ConsoleButton" component="ConsoleButton" :code="code.button">
            <template #lead>Latching or momentary button with a lit state. Renders a native <code>&lt;button&gt;</code>; latching buttons are switches with <code>aria-checked</code>. <code>printed</code> puts the label on the panel below it, like hardware.</template>
            <ConsoleButton v-model="lr" label="MAIN LR" :highlighted="highlighted" />
            <ConsoleButton v-model="mute" printed label="MUTE" color="#ff5a2a" :highlighted="highlighted" />
            <ConsoleButton v-model="talk" label="TALK (HOLD)" mode="momentary" :highlighted="highlighted" />
            <ConsoleButton :model-value="false" printed label="SOLO" disabled />
          </DocSection>

          <DocSection id="meter" title="LevelMeter" component="LevelMeter" :code="code.meter">
            <template #lead>Canvas LED ladder with instant attack, smooth release, peak hold, a latching clip light and an optional target zone. Levels are pulled each frame through <code>source</code>, so a running meter never triggers Vue re-renders.</template>
            <figure><div class="tall meter"><LevelMeter :source="quiet" label="Quiet signal" /></div><figcaption>Quiet</figcaption></figure>
            <figure><div class="tall meter"><LevelMeter :source="good" label="Good signal" :target-zone="[-18, -6]" /></div><figcaption>Target zone</figcaption></figure>
            <figure><div class="tall meter"><LevelMeter :source="hot" label="Hot signal" /></div><figcaption>Clipping</figcaption></figure>
          </DocSection>

          <DocSection id="misc" title="Scribble strip and LED" component="ScribbleStrip" :code="code.misc">
            <template #lead>A backlit channel label and a single status LED (<code>SignalLed</code>: props <code>on</code>, <code>label</code>, <code>tone</code>).</template>
            <ScribbleStrip number="1" name="Vocal" color="#2f6dff" />
            <ScribbleStrip number="2" name="Guitar" color="#f0a531" />
            <ScribbleStrip number="5" name="Ch05" color="#3a3b3f" dim />
            <SignalLed :on="lr" label="Main LR on" tone="normal" />
            <SignalLed :on="mute" label="Muted" tone="clip" />
            <SignalLed :on="talk" label="Talking" tone="hot" />
          </DocSection>

          <DocSection id="skins" title="Skins" :code="code.skins">
            <template #lead>Everything visual comes from a skin: CSS custom properties (<code>--cc-*</code>) set by <code>SkinProvider</code>, default fader marks and the meter ladder. Two ship today: <code>digitalConsoleSkin</code> and <code>genericSkin</code>. Switch skins in the sidebar to restyle this whole page. <code>skinCss(skin, selector)</code> turns a skin into a CSS rule, for use without the provider.</template>
            <div class="docs-skin-pair">
              <SkinProvider :skin="digitalConsoleSkin"><div class="docs-skin"><small>digitalConsoleSkin</small><ConsoleKnob v-model="gain" label="Gain, console skin" :min="-12" :max="60" :resolution="0.5" :format="gainText" /><ConsoleButton v-model="lr" label="MAIN LR" accessible-name="Main LR, console skin" /></div></SkinProvider>
              <SkinProvider :skin="genericSkin"><div class="docs-skin"><small>genericSkin</small><ConsoleKnob v-model="gain" label="Gain, generic skin" :min="-12" :max="60" :resolution="0.5" :format="gainText" /><ConsoleButton v-model="lr" label="MAIN LR" accessible-name="Main LR, generic skin" /></div></SkinProvider>
            </div>
          </DocSection>

          <DocSection id="elements" title="Without Vue (custom elements)" :code="code.elements">
            <template #lead>The <code>audio-mixer-controls/elements</code> entry registers every control as a standard custom element. Set function and object props (<code>source</code>, <code>taper</code>, <code>format</code>) as JavaScript properties. Events are <code>CustomEvent</code>s whose <code>detail</code> is the argument list. Vue must still be resolvable as <code>vue</code>.</template>
          </DocSection>

          <section id="a11y" class="doc-section">
            <h2>Accessibility</h2>
            <ul class="doc-list">
              <li>Faders and knobs are <code>role="slider"</code> with <code>aria-valuenow</code> and readable <code>aria-valuetext</code> (“−5.0 dB”, “L30”).</li>
              <li>Buttons are native buttons; latching ones have <code>role="switch"</code> and <code>aria-checked</code>.</li>
              <li>Meters are <code>role="meter"</code>; the value updates about ten times a second so screen readers aren’t flooded.</li>
              <li>Everything works from the keyboard. The highlight pulse turns off under <code>prefers-reduced-motion</code>.</li>
            </ul>
          </section>
        </div>
      </div>
      <footer>audio-mixer-controls · MIT licensed <span>Part of the <a :href="base">First Mix</a> project</span></footer>
    </main>
  </SkinProvider>
</template>

<style>
.docs{max-width:1200px;margin:auto;padding:0 36px}
.docs a{color:#d6d7da}
.docs header strong small{font-weight:400;color:#a9abaf;letter-spacing:0;margin-left:6px}
.docs-hero{display:flex;gap:40px;align-items:center;justify-content:space-between;padding:24px 0 20px}
.docs-hero p{max-width:560px}
.docs-hero h1{font-size:46px}
.docs-hero-demo{padding:18px 22px;border-radius:14px;background:linear-gradient(#55575b,#46484c);box-shadow:0 20px 40px #0006}
.docs-strip{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 8px;border-radius:10px;background:#2c2d30;width:110px}
.docs-strip-fader{display:flex;gap:6px;height:240px;padding:12px 0}
.docs-meter{width:10px;display:flex}.docs-meter .cc-meter{width:10px}
.docs-layout{display:grid;grid-template-columns:190px minmax(0,1fr);gap:36px;padding-bottom:40px}
.docs-nav{position:sticky;top:16px;align-self:start;display:flex;flex-direction:column;gap:8px;font-size:13px}
.docs-nav a{text-decoration:none;color:#a9abaf}.docs-nav a:hover{color:#fff}
.docs-options{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid #3a3c40;font-size:12px}
.doc-section{padding:8px 0 28px;border-bottom:1px solid #303236}
.doc-section h2{font-size:24px;font-weight:500;margin:22px 0 6px}
.doc-lead{margin:0 0 14px}
.doc-demo{display:flex;flex-wrap:wrap;align-items:center;gap:28px;padding:22px;border-radius:12px;background:#2a2b2e;border:1px solid #45474b}
.doc-demo:empty{display:none}
.doc-demo figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px}
.doc-demo figcaption{font-size:11px;text-align:center;color:#a9abaf}
.doc-demo .tall{height:240px;display:flex}
.doc-demo .tall.meter,.doc-demo .tall.meter .cc-meter{width:14px}
.doc-demo button:not(.cc-button){font-size:11px;padding:5px 9px}
.doc-code{margin:10px 0}
.doc-code-toggle{background:transparent;color:#d6d7da;border:1px solid #55575b;padding:6px 10px;font-size:12px}
.docs pre{margin:10px 0;padding:14px 16px;border-radius:8px;background:#121315;border:1px solid #303236;overflow-x:auto;font-size:12px;line-height:1.6;color:#d6d7da}
.docs code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em}
.doc-props{width:100%;border-collapse:collapse;margin-top:14px;font-size:12px}
.doc-props th{text-align:left;font-weight:600;color:#e4e5e8;border-bottom:1px solid #45474b;padding:6px 8px}
.doc-props td{border-bottom:1px solid #303236;padding:6px 8px;color:#b9bbbf;vertical-align:top}
.doc-props td code{color:#e4e5e8}
.doc-events{font-size:12px}
.doc-list{font-size:13px;line-height:1.9;color:#b9bbbf}
.docs-skin-pair{display:flex;gap:16px;flex-wrap:wrap}
.docs-skin{display:flex;align-items:center;gap:18px;padding:14px 18px;border-radius:10px;background:#1c1d1f}
.docs-skin small{writing-mode:vertical-rl;transform:rotate(180deg)}
@media(max-width:850px){.docs{padding:0 18px}.docs-hero{flex-direction:column;align-items:flex-start}.docs-hero h1{font-size:34px}.docs-layout{grid-template-columns:minmax(0,1fr)}.docs-nav{position:static;flex-direction:row;flex-wrap:wrap}.doc-props{display:block;overflow-x:auto}}
</style>
