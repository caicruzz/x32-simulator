<script setup lang="ts">
import { computed } from 'vue'
import { level1 } from '../game/level1'
import { completedStages, type Progress } from '../game/progress'
import WelcomeCard from './WelcomeCard.vue'

const props = defineProps<{ progress: Progress }>()
const emit = defineEmits<{ welcomed: [] }>()
const done = computed(() => completedStages(props.progress, level1.id).length)
const total = level1.stages.length
</script>

<template>
  <main class="home">
    <section class="intro">
      <div>
        <small>LEARN LIVE SOUND ON A REAL-LOOKING CONSOLE</small>
        <h1>From the stage.<br><em>To the room.</em></h1>
        <p>Short, hands-on levels with a real band playing through a digital console.<br>No experience needed.</p>
      </div>
      <aside><small>LEVEL 1 SIGNAL PATH</small><p>Source → Gain → Channel fader<br>→ Main LR bus → Main fader → FOH</p></aside>
    </section>
    <WelcomeCard v-if="!progress.welcomed" @done="emit('welcomed')" />
    <div class="level-cards">
      <a class="level-card" href="#/level/1">
        <small>LEVEL 1 · {{ done }}/{{ total }} STAGES</small>
        <h2>{{ level1.title }}</h2>
        <p>{{ level1.summary }}</p>
        <div class="level-progress" role="progressbar" :aria-valuenow="done" :aria-valuemax="total" aria-label="Level 1 progress">
          <span v-for="s in level1.stages" :key="s.id" :class="{ done: progress.levels[level1.id]?.completedStages.includes(s.id) }" />
        </div>
        <span class="level-cta">{{ done === 0 ? 'Start level 1 →' : done === total ? 'Play again →' : 'Continue →' }}</span>
      </a>
      <div class="level-card level-card-locked" aria-disabled="true">
        <small>LEVEL 2 · COMING LATER</small>
        <h2>Place it and quiet it</h2>
        <p>Panning and mutes: put each instrument in its place and silence what shouldn’t be heard.</p>
      </div>
      <a class="level-card level-card-free" href="#/free-play">
        <small>FREE PLAY</small>
        <h2>Just mix</h2>
        <p>The full console with every channel live. No objectives, no hints.</p>
        <span class="level-cta">Open free play →</span>
      </a>
    </div>
  </main>
</template>

<style>
.level-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:8px 0 40px}
.level-card{display:flex;flex-direction:column;gap:6px;padding:22px;background:#2a2b2e;border:1px solid #45474b;border-radius:12px;color:inherit;text-decoration:none}
.level-card h2{margin:6px 0 0;font-size:22px}
.level-card p{margin:0;flex:1}
a.level-card:hover{border-color:#7d8794}
.level-card-locked{opacity:.55}
.level-cta{margin-top:10px;font-weight:600;color:#e4e5e8}
.level-progress{display:flex;gap:6px;margin-top:6px}
.level-progress span{flex:1;height:5px;border-radius:3px;background:#45474b}
.level-progress span.done{background:#7dff8f}
@media(max-width:850px){.level-cards{grid-template-columns:1fr}}
</style>
