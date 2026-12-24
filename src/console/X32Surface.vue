<script setup lang="ts">
import { ConsoleButton, ConsoleFader, ScribbleStrip, SkinProvider, digitalConsoleSkin } from 'audio-mixer-controls'
import ChannelSection from './ChannelSection.vue'
import ScreenPanel from './ScreenPanel.vue'
import X32Strip from './X32Strip.vue'
import { provideHighlight } from './highlight'
import { useGameText } from '../game/text'
import type { ConsoleProfile } from './profile'
import type { ConsoleState } from './state'

const props = defineProps<{
  state: ConsoleState
  profile: ConsoleProfile
  /** Pre-fader peak for channel index. */
  level: (index: number) => number
  /** Main output peak, 0 = left, 1 = right. */
  output: (side: number) => number
  /** Control ids to glow, e.g. 'ch1.fader', 'sel.gain', 'main.fader'. */
  highlight?: readonly string[]
}>()
provideHighlight(() => props.highlight)
const lit = (id: string) => !!props.highlight?.includes(id)
const layers = ['CH 1-8', 'CH 9-16', 'CH 17-24', 'CH 25-32', 'AUX IN 1-6 / USB REC', 'EFFECTS RETURNS', 'BUS 1-8 MASTER', 'BUS 9-16 MASTER']
const silent = () => 0
const noop = () => {}
const { t, channelName } = useGameText()
</script>

<template>
  <SkinProvider :skin="digitalConsoleSkin">
    <div class="x32-scroll">
      <div class="x32-surface" role="group" :aria-label="t('console.surface', { name: profile.name })">
        <div class="x32-top">
          <ChannelSection :state="state" :profile="profile" :level="level" />
          <ScreenPanel :state="state" :profile="profile" :output="output" />
        </div>
        <div class="x32-bottom">
          <section class="x32-layers" :aria-label="t('console.layers')">
            <h3>INPUTS</h3>
            <ConsoleButton v-for="(l, i) in layers" :key="l" :model-value="i === 0" printed :label="l" :disabled="i !== 0" color="#7dff8f" @update:model-value="noop" />
          </section>
          <div class="x32-bank" :aria-label="t('console.inputs')">
            <X32Strip v-for="(c, i) in state.channels" :key="c.number" :profile="profile" :number="c.number" :name="channelName(c)" :color="c.color"
                      :fader="c.fader" :mute="c.mute" :selected="state.selected === i" :level="() => level(i)"
                      :label="c.stem ? channelName(c) : t('console.channel', { n: c.number })" :control-id="`ch${c.number}`" :dim="!c.stem"
                      @update:fader="v => (c.fader = v)" @update:mute="v => (c.mute = v)" @select="state.selected = i" />
          </div>
          <div class="x32-bank x32-bus-bank" :aria-label="t('console.busBank')">
            <X32Strip v-for="n in profile.busStrips" :key="n" :profile="profile" :number="n" :name="`DCA ${n}`" color="#3a3b3f" dim inactive
                      :fader="profile.fader.min" :mute="false" :selected="false" :level="silent" :label="t('console.dca', { n })" />
          </div>
          <div class="x32-main-strip" :aria-label="t('console.mainStrip')">
            <ConsoleButton :model-value="state.selected === 'main'" printed label="SELECT" :accessible-name="t('console.selectMain')" color="#7dff8f" control-id="main.select" :highlighted="lit('main.select')" @update:model-value="state.selected = 'main'" />
            <ConsoleButton :model-value="false" printed label="CLEAR SOLO" disabled @update:model-value="noop" />
            <ConsoleButton :model-value="false" printed label="SOLO" disabled @update:model-value="noop" />
            <ScribbleStrip number="LR" name="Main" color="#7d8794" />
            <ConsoleButton v-model="state.main.mute" printed label="MUTE" :accessible-name="t('console.muteMain')" color="#ff5a2a" control-id="main.mute" :highlighted="lit('main.mute')" />
            <div class="x32-strip-fader">
              <ConsoleFader v-model="state.main.fader" :label="t('console.mainFader')" control-id="main.fader" :highlighted="lit('main.fader')" :min="profile.fader.min" :max="profile.fader.max"
                            :default-value="profile.fader.defaultValue" :taper="profile.fader.taper" :marks="profile.fader.marks" :step="1" :resolution="0.5" />
            </div>
            <span class="x32-main-print">MAIN</span>
          </div>
        </div>
      </div>
    </div>
  </SkinProvider>
</template>

<style>
.x32-scroll{overflow-x:auto;padding-bottom:6px}
.x32-surface{width:max-content;margin:0 auto;padding:22px;border-radius:18px;background:linear-gradient(#55575b,#46484c);box-shadow:0 30px 60px #0007,inset 0 1px 0 #ffffff22;font-family:Arial,sans-serif}
.x32-top{display:flex;gap:16px;justify-content:space-between;margin-bottom:18px}
.x32-bottom{display:flex;gap:10px;align-items:stretch}
.x32-bank{display:flex;gap:4px}
.x32-bus-bank{margin-left:14px}
.x32-layers{display:flex;flex-direction:column;align-items:center;gap:9px;padding:12px 8px;background:#2c2d30;border-radius:10px;width:84px}
.x32-layers h3{margin:0;font-weight:700;font-size:12px;line-height:1;color:var(--cc-print)}
.x32-layers .cc-button-print{white-space:normal;text-align:center;max-width:74px;line-height:1.2}
.x32-layers .cc-printed .cc-button{height:26px}
.x32-main-strip{display:flex;flex-direction:column;align-items:center;gap:10px;width:84px;padding:12px 4px 10px;margin-left:14px;background:#2c2d30;border-radius:10px}
.x32-main-print{font-weight:700;font-size:10px;line-height:1;color:#222;background:#d9dbde;border-radius:3px;padding:3px 6px}
</style>
