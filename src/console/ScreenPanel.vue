<script setup lang="ts">
import { computed } from 'vue'
import LedLadder from './LedLadder.vue'
import type { ConsoleProfile } from './profile'
import { selectedChannel, type ConsoleState } from './state'
import { formatDb } from 'audio-mixer-controls'
import { useGameText } from '../game/text'

const props = defineProps<{ state: ConsoleState; profile: ConsoleProfile; output: (side: number) => number }>()
const channel = computed(() => selectedChannel(props.state))
const db = computed(() => formatDb(props.profile.fader.min))
const { t, channelName } = useGameText()
const gain = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`
</script>

<template>
  <div class="x32-screen-area">
    <div class="x32-screen" role="status" aria-live="polite" :aria-label="t('console.screen')">
      <div class="x32-screen-head">
        <span class="x32-screen-ch" :style="{ background: channel?.color ?? '#e9eaec' }">{{ channel ? `CH${channel.number}` : 'MAIN' }}<b>{{ channel ? channelName(channel) : 'LR' }}</b></span>
        <span class="x32-screen-tab">HOME</span>
      </div>
      <dl v-if="channel" class="x32-screen-body">
        <div><dt>GAIN</dt><dd>{{ gain(channel.gain) }}</dd></div>
        <div><dt>FADER</dt><dd>{{ db(channel.fader) }}</dd></div>
        <div><dt>MAIN LR</dt><dd :class="{ off: !channel.mainLR }">{{ channel.mainLR ? 'ON' : 'OFF' }}</dd></div>
        <div><dt>MUTE</dt><dd :class="{ on: channel.mute }">{{ channel.mute ? 'MUTED' : 'OFF' }}</dd></div>
      </dl>
      <dl v-else class="x32-screen-body">
        <div><dt>MAIN FADER</dt><dd>{{ db(state.main.fader) }}</dd></div>
        <div><dt>MUTE</dt><dd :class="{ on: state.main.mute }">{{ state.main.mute ? 'MUTED' : 'OFF' }}</dd></div>
      </dl>
    </div>
    <div class="x32-meter-bridge" :aria-label="t('console.mainMeters')">
      <LedLadder :source="() => output(0)" :label="t('console.mainLeft')" control-id="main.meterL" :segments="profile.mainMeter.segments" :labels="profile.mainMeter.labels" label-side="right" :width="10" />
      <LedLadder :source="() => output(1)" :label="t('console.mainRight')" control-id="main.meterR" :segments="profile.mainMeter.segments" :width="10" />
      <div class="x32-bridge-foot" aria-hidden="true"><span>L</span><span>R</span></div>
    </div>
  </div>
</template>

<style>
.x32-screen-area{display:flex;gap:16px;background:#151617;border-radius:14px;padding:14px;min-width:420px}
.x32-screen{flex:1;background:#c9ced6;border-radius:4px;color:#1d2228;font-weight:700;font-size:13px;line-height:1.2;display:flex;flex-direction:column;overflow:hidden;min-height:200px}
.x32-screen-head{display:flex;justify-content:space-between;align-items:stretch;background:#25292e}
.x32-screen-ch{display:flex;flex-direction:column;padding:6px 12px;color:#111;min-width:110px}
.x32-screen-ch b{font-size:15px}
.x32-screen-tab{align-self:center;padding:0 14px;color:#7dff8f;letter-spacing:1px}
.x32-screen-body{margin:0;padding:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px 18px}
.x32-screen-body div{background:#b7bdc6;border-radius:3px;padding:8px 10px}
.x32-screen-body dt{font-size:10px;letter-spacing:1px;color:#3a424c}
.x32-screen-body dd{margin:2px 0 0;font-size:20px}
.x32-screen-body dd.off{color:#8a929c}.x32-screen-body dd.on{color:#c4261a}
.x32-meter-bridge{position:relative;display:flex;gap:6px;height:220px;padding-bottom:18px}
.x32-bridge-foot{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;font-weight:700;font-size:10px;line-height:1;color:var(--cc-print)}
</style>
