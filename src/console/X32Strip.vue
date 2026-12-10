<script setup lang="ts">
import { ConsoleButton, ConsoleFader, ScribbleStrip } from 'audio-mixer-controls'
import LedLadder from './LedLadder.vue'
import { useI18n } from 'vue-i18n'
import { useHighlight } from './highlight'
import type { ConsoleProfile } from './profile'

withDefaults(defineProps<{
  profile: ConsoleProfile
  number: number | string
  name: string
  color: string
  fader: number
  mute: boolean
  selected: boolean
  level: () => number
  /** Inactive strips render for realism but take no input. */
  inactive?: boolean
  dim?: boolean
  /** Accessible name prefix, e.g. "Vocal" → "Vocal fader". */
  label: string
  controlId?: string
  meterLabels?: string[]
}>(), {})

const emit = defineEmits<{ 'update:fader': [number]; 'update:mute': [boolean]; select: [] }>()
const noop = () => {}
const lit = useHighlight()
const { t } = useI18n()
</script>

<template>
  <div class="x32-strip" :class="{ 'x32-strip-inactive': inactive }" :data-control-id="controlId">
    <ConsoleButton :model-value="selected" printed label="SELECT" :accessible-name="t('console.select', { name: label })" color="#7dff8f" :disabled="inactive"
                   :control-id="controlId && `${controlId}.select`" :highlighted="lit(controlId && `${controlId}.select`)" @update:model-value="emit('select')" />
    <div class="x32-strip-meter">
      <LedLadder :source="level" :label="t('console.meter', { name: label })" :segments="profile.stripMeter.segments" :labels="meterLabels ?? profile.stripMeter.labels"
                 :control-id="controlId && `${controlId}.meter`" />
    </div>
    <ConsoleButton :model-value="false" printed label="SOLO" :accessible-name="t('console.solo', { name: label })" disabled color="#ffd23a" @update:model-value="noop" />
    <ScribbleStrip :number="number" :name="name" :color="color" :dim="dim" />
    <ConsoleButton :model-value="mute" printed label="MUTE" :accessible-name="t('console.mute', { name: label })" color="#ff5a2a" :disabled="inactive"
                   :control-id="controlId && `${controlId}.mute`" :highlighted="lit(controlId && `${controlId}.mute`)" @update:model-value="emit('update:mute', $event)" />
    <div class="x32-strip-fader">
      <ConsoleFader :model-value="fader" :label="t('console.fader', { name: label })" :control-id="controlId && `${controlId}.fader`" :highlighted="lit(controlId && `${controlId}.fader`)"
                    :min="profile.fader.min" :max="profile.fader.max" :default-value="profile.fader.defaultValue" :taper="profile.fader.taper"
                    :marks="profile.fader.marks" :step="1" :resolution="0.5" :disabled="inactive"
                    @update:model-value="emit('update:fader', $event)" />
    </div>
  </div>
</template>

<style>
.x32-strip{display:flex;flex-direction:column;align-items:center;gap:10px;width:var(--x32-strip-width,74px);padding:12px 4px 14px;background:var(--x32-strip-bg,#2c2d30);border-radius:10px}
.x32-strip:nth-child(even){background:var(--x32-strip-bg-alt,#3a3b3e)}
.x32-strip-meter{height:84px}
.x32-strip-fader{height:330px;display:flex;padding:18px 0}
.x32-strip-inactive .cc-disabled{opacity:.55}
.x32-strip .cc-button-wrap .cc-button.cc-disabled{opacity:.7}
</style>
