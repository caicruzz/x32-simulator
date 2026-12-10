<script setup lang="ts">
import { LevelMeter, type MeterSegment } from 'audio-mixer-controls'
import { useHighlight } from './highlight'
withDefaults(defineProps<{
  source: () => number
  label: string
  segments: MeterSegment[]
  /** Printed labels, bottom to top, one per segment. */
  labels?: string[]
  labelSide?: 'left' | 'right'
  controlId?: string
  targetZone?: readonly [number, number]
  width?: number
}>(), { labelSide: 'right', width: 9 })
const lit = useHighlight()
</script>
<template>
  <div class="x32-ladder" :class="[`x32-ladder-${labelSide}`, { 'x32-ladder-highlighted': lit(controlId) }]">
    <LevelMeter :source="source" :label="label" :segments="segments" :control-id="controlId" :target-zone="targetZone" :style="{ width: `${width}px` }" />
    <div v-if="labels" class="x32-ladder-labels" aria-hidden="true"><span v-for="l in labels" :key="l">{{ l }}</span></div>
  </div>
</template>
<style>
.x32-ladder{display:flex;gap:5px;height:100%}
.x32-ladder-left{flex-direction:row-reverse}
.x32-ladder-highlighted .cc-meter{box-shadow:0 0 0 2px var(--cc-highlight),0 0 14px 2px var(--cc-highlight);animation:cc-pulse 1.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.x32-ladder-highlighted .cc-meter{animation:none}}
.x32-ladder .cc-meter{height:100%;min-height:0}
.x32-ladder-labels{display:flex;flex-direction:column-reverse;justify-content:space-between;font-weight:600;font-size:8px;line-height:1;color:var(--cc-print)}
.x32-ladder-labels span{flex:1;display:flex;align-items:center}
.x32-ladder-left .x32-ladder-labels span{justify-content:flex-end}
</style>
