<script setup lang="ts">
import { computed } from 'vue'
import { ConsoleButton, ConsoleKnob } from 'audio-mixer-controls'
import LedLadder from './LedLadder.vue'
import { useI18n } from 'vue-i18n'
import { useHighlight } from './highlight'
import type { ConsoleProfile } from './profile'
import { selectedChannel, type ConsoleState } from './state'

const props = defineProps<{ state: ConsoleState; profile: ConsoleProfile; level: (index: number) => number }>()
const channel = computed(() => selectedChannel(props.state))
const gainText = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} dB`
const selectedLevel = () => (typeof props.state.selected === 'number' ? props.level(props.state.selected) : 0)
const noop = () => {}
const lit = useHighlight()
const { t } = useI18n()
</script>

<template>
  <div class="x32-channel-section">
    <section class="x32-panel x32-preamp" :aria-label="t('console.preamp')">
      <h3>CONFIG / PREAMP</h3>
      <div class="x32-preamp-body">
        <figure>
          <ConsoleKnob :model-value="channel?.gain ?? profile.gain.min" :label="t('console.gain')" control-id="sel.gain" :highlighted="lit('sel.gain')" :size="88"
                       :min="profile.gain.min" :max="profile.gain.max" :default-value="profile.gain.defaultValue" :step="0.5" :resolution="0.5"
                       :format="gainText" :disabled="!channel" @update:model-value="v => channel && (channel.gain = v)" />
          <figcaption>GAIN</figcaption>
        </figure>
        <figure class="x32-preamp-meter">
          <LedLadder :source="selectedLevel" :label="t('console.selectedMeter')" control-id="sel.meter" :width="12"
                     :segments="profile.preampMeter.segments" :labels="profile.preampMeter.labels" label-side="left" />
          <figcaption>LEVEL / dB</figcaption>
        </figure>
      </div>
      <div class="x32-panel-row">
        <ConsoleButton :model-value="false" printed label="48V" disabled @update:model-value="noop" />
        <ConsoleButton :model-value="false" printed label="Ø" disabled @update:model-value="noop" />
        <ConsoleButton :model-value="false" printed label="LOW CUT" disabled @update:model-value="noop" />
      </div>
    </section>
    <section class="x32-panel x32-bus-mixes" :aria-label="t('console.busMixes')">
      <h3>BUS MIXES</h3>
      <div class="x32-bus-spacer" />
      <ConsoleButton :model-value="!!channel?.mainLR" printed label="MAIN LR BUS" color="#ffd23a" control-id="sel.mainLR" :highlighted="lit('sel.mainLR')"
                     :disabled="!channel" @update:model-value="v => channel && (channel.mainLR = v)" />
    </section>
  </div>
</template>

<style>
.x32-channel-section{display:flex;gap:10px}
.x32-panel{background:var(--x32-panel,#2c2d30);border-radius:12px;padding:12px 16px 14px;display:flex;flex-direction:column;gap:12px}
.x32-panel h3{margin:0;text-align:center;font-weight:700;font-size:13px;line-height:1;letter-spacing:1px;color:var(--cc-print)}
.x32-panel figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}
.x32-panel figcaption{font-weight:700;font-size:10px;line-height:1;letter-spacing:.5px;color:var(--cc-print)}
.x32-preamp-body{display:flex;align-items:center;gap:22px}
.x32-preamp-meter .x32-ladder{height:100px}
.x32-panel-row{display:flex;gap:14px;justify-content:center}
.x32-bus-mixes{align-items:center;min-width:130px}
.x32-bus-spacer{flex:1}
</style>
