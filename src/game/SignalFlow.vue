<script setup lang="ts">
import { computed } from 'vue'
import type { ConsoleProfile } from '../console/profile'
import type { ConsoleState } from '../console/state'
import { flowSteps, type SignalSnapshot } from './flow'
import { useGameText } from './text'

const props = defineProps<{ state: ConsoleState; profile: ConsoleProfile; signal: SignalSnapshot; channel: number }>()
const { t, channelName } = useGameText()
const name = computed(() => channelName(props.state.channels[props.channel]!))
const steps = computed(() => flowSteps(props.state, props.profile, props.signal, props.channel, t, name.value))
</script>

<template>
  <ol class="flow" :aria-label="t('flow.label', { name })">
    <li v-for="s in steps" :key="s.id" class="flow-step" :class="[`flow-${s.status}`, { 'flow-warn': s.warn }]" :data-flow="s.id" :data-status="s.status">
      <span class="flow-dot" aria-hidden="true" />
      <b>{{ s.label }}</b>
      <small>{{ s.detail }}</small>
    </li>
  </ol>
</template>

<style>
.flow{display:flex;list-style:none;margin:0;padding:0;gap:0;overflow-x:auto}
.flow-step{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;text-align:center}
.flow-step::before{content:'';position:absolute;top:13px;left:-50%;width:100%;height:3px;background:#46484c;z-index:0}
.flow-step:first-child::before{display:none}
.flow-flowing::before{background:#7dff8f}
.flow-dot{position:relative;z-index:1;width:16px;height:16px;border-radius:50%;background:#2a2b2e;border:2px solid #5a5c60}
.flow-flowing .flow-dot{background:#7dff8f;border-color:#7dff8f;box-shadow:0 0 10px #7dff8f88}
.flow-warn .flow-dot{background:#ffd23a;border-color:#ffd23a;box-shadow:0 0 10px #ffd23a88}
.flow-blocked .flow-dot{border-color:#ff5a2a}
.flow-step b{font-size:12px;font-weight:600;color:#e4e5e8}
.flow-step small{font-size:10px;letter-spacing:.5px;color:#a9abaf}
.flow-blocked small{color:#ff8a66}
.flow-waiting b{color:#8e9195}
@media(max-width:600px){.flow-step b{font-size:10px}.flow-step small{font-size:9px}}
@media (prefers-reduced-motion:no-preference){.flow-dot,.flow-step::before{transition:background .2s,border-color .2s}}
</style>
