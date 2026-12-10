<script setup lang="ts">
import { ref } from 'vue'
import { ConsoleButton, ConsoleFader, ConsoleKnob, LevelMeter, ScribbleStrip, SignalLed, SkinProvider, genericSkin, digitalConsoleSkin, consoleFaderTaper } from 'audio-mixer-controls'

// Dev-only page: every control in every state. Open with ?playground while running `npm run dev`.
const fader = ref(-12), law = ref(0), gain = ref(0), pan = ref(0)
const lr = ref(false), mute = ref(true), talk = ref(false)
const highlighted = ref(true), disabled = ref(false), skinName = ref<'generic' | 'console'>('generic')
const demoFader = ref<InstanceType<typeof ConsoleFader>>()
const demoKnob = ref<InstanceType<typeof ConsoleKnob>>()
const demoButton = ref<InstanceType<typeof ConsoleButton>>()

const start = performance.now()
const wave = (dbMid: number, swing: number, hz: number) => () => {
  const t = (performance.now() - start) / 1000
  return 10 ** ((dbMid + swing * Math.sin(2 * Math.PI * hz * t)) / 20) * (0.6 + 0.4 * Math.random())
}
const quiet = wave(-36, 8, 0.4), good = wave(-12, 5, 0.7), hot = wave(-4, 6, 0.3)
const pct = (v: number) => `${v > 0 ? 'R' : v < 0 ? 'L' : 'C'}${v ? Math.abs(v) : ''}`
</script>

<template>
  <SkinProvider :skin="skinName === 'console' ? digitalConsoleSkin : genericSkin">
    <main class="pg">
      <h1>Control kit playground</h1>
      <p>Dev only. Drag (Shift for fine), use the keyboard when focused, wheel when focused, double-click to reset.</p>
      <label><input v-model="highlighted" type="checkbox"> Highlighted state</label>
      <label><input v-model="disabled" type="checkbox"> Disabled state</label>
      <label>Skin <select v-model="skinName"><option value="generic">Generic</option><option value="console">Digital console</option></select></label>

      <section>
        <h2>Faders</h2>
        <div class="row">
          <figure><div class="tall"><ConsoleFader v-model="fader" label="Linear fader" controlId="pg.linear" /></div><figcaption>Linear −60..+6<br>{{ fader }} dB</figcaption></figure>
          <figure><div class="tall"><ConsoleFader v-model="law" label="Console law fader" :min="-90" :max="10" :taper="consoleFaderTaper" :marks="[10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90]" /></div><figcaption>Console fader law<br>{{ law }} dB</figcaption></figure>
          <figure><div class="tall"><ConsoleFader ref="demoFader" v-model="fader" label="Highlighted fader" :highlighted="highlighted" :disabled="disabled" /></div><figcaption>States<br><button @click="demoFader?.demo(0)">Show me 0 dB</button></figcaption></figure>
        </div>
      </section>

      <section>
        <h2>Knobs</h2>
        <div class="row">
          <figure><ConsoleKnob v-model="gain" label="Gain" :min="-24" :max="24" :step="1" :resolution="1" /><figcaption>Gain {{ gain }} dB</figcaption></figure>
          <figure><ConsoleKnob v-model="pan" label="Pan" bipolar :min="-100" :max="100" :step="5" :resolution="1" :format="pct" /><figcaption>Pan {{ pct(pan) }}</figcaption></figure>
          <figure><ConsoleKnob ref="demoKnob" v-model="gain" label="Highlighted gain" :min="-24" :max="24" :resolution="1" :highlighted="highlighted" :disabled="disabled" /><figcaption><button @click="demoKnob?.demo(12)">Show me +12</button></figcaption></figure>
        </div>
      </section>

      <section>
        <h2>Buttons and LEDs</h2>
        <div class="row">
          <ConsoleButton v-model="lr" label="MAIN LR" />
          <ConsoleButton v-model="mute" label="MUTE" color="#ee6a59" />
          <ConsoleButton v-model="talk" label="TALK (HOLD)" mode="momentary" />
          <ConsoleButton ref="demoButton" v-model="lr" label="HIGHLIGHTED" :highlighted="highlighted" :disabled="disabled" />
          <button @click="demoButton?.demo(true)">Show me</button>
          <ConsoleButton v-model="mute" printed label="MUTE" color="#ff5a2a" />
          <ScribbleStrip number="1" name="Vocal" color="#2f6dff" />
          <ScribbleStrip number="5" name="Ch05" color="#3a3b3f" dim />
          <SignalLed :on="lr" label="Main LR" tone="normal" />
          <SignalLed :on="mute" label="Mute" tone="clip" />
          <SignalLed :on="talk" label="Talk" tone="hot" />
        </div>
      </section>

      <section>
        <h2>Meters</h2>
        <div class="row meters">
          <figure><div class="tall"><LevelMeter :source="quiet" label="Quiet" /></div><figcaption>Quiet</figcaption></figure>
          <figure><div class="tall"><LevelMeter :source="good" label="Good" :target-zone="[-18, -6]" /></div><figcaption>Target zone</figcaption></figure>
          <figure><div class="tall"><LevelMeter :source="hot" label="Hot" /></div><figcaption>Clipping</figcaption></figure>
        </div>
      </section>
    </main>
  </SkinProvider>
</template>

<style>
.pg{max-width:900px;margin:auto;padding:24px}.pg h1{font-size:28px;margin:0 0 8px}.pg h2{font-size:14px;letter-spacing:1px;color:#e4e5e8;margin:28px 0 12px}
.pg label{display:inline-flex;gap:6px;margin-right:16px;font-size:12px}.pg .row{display:flex;gap:28px;align-items:center;flex-wrap:wrap}
.pg figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px}.pg figcaption{font-size:11px;text-align:center;color:#a9abaf}
.pg .tall{height:240px;display:flex}.pg .meters .tall{width:14px}.pg .meters .cc-meter{width:14px}
.pg button:not(.cc-button){font-size:11px;padding:4px 8px}
</style>
