<script setup lang="ts">
import { computed } from 'vue'
import { level1 } from '../game/level1'
import { completedStages, type Progress } from '../game/progress'
import { useGameText } from '../game/text'
import AboutSection from './AboutSection.vue'
import WelcomeCard from './WelcomeCard.vue'

const props = defineProps<{ progress: Progress }>()
const emit = defineEmits<{ welcomed: [] }>()
const done = computed(() => completedStages(props.progress, level1.id).length)
const total = level1.stages.length
const { t, levelText } = useGameText()
const text = computed(() => levelText(level1))
</script>

<template>
  <main class="home">
    <section class="intro">
      <div>
        <small>{{ t('home.kicker') }}</small>
        <h1>{{ t('home.title1') }}<br><em>{{ t('home.title2') }}</em></h1>
        <p>{{ t('home.lead1') }}<br>{{ t('home.lead2') }}</p>
      </div>
      <aside><small>{{ t('signalPath.label') }}</small><p>{{ t('signalPath.steps') }}<br>{{ t('signalPath.steps2') }}</p></aside>
    </section>
    <WelcomeCard v-if="!progress.welcomed" @done="emit('welcomed')" />
    <div class="level-cards">
      <a class="level-card" href="#/level/1">
        <small>{{ t('home.levelCard', { n: level1.number, done, total }) }}</small>
        <h2>{{ text.title }}</h2>
        <p>{{ text.summary }}</p>
        <div class="level-progress" role="progressbar" :aria-valuenow="done" :aria-valuemax="total" :aria-label="t('home.levelProgress', { n: level1.number })">
          <span v-for="s in level1.stages" :key="s.id" :class="{ done: progress.levels[level1.id]?.completedStages.includes(s.id) }" />
        </div>
        <span class="level-cta">{{ done === 0 ? t('home.start', { n: level1.number }) : done === total ? t('home.again') : t('home.continue') }}</span>
      </a>
      <div class="level-card level-card-locked" aria-disabled="true">
        <small>{{ t('home.level2Kicker') }}</small>
        <h2>{{ t('home.level2Title') }}</h2>
        <p>{{ t('home.level2Summary') }}</p>
      </div>
      <a class="level-card level-card-free" href="#/free-play">
        <small>{{ t('home.freeKicker') }}</small>
        <h2>{{ t('home.freeTitle') }}</h2>
        <p>{{ t('home.freeSummary') }}</p>
        <span class="level-cta">{{ t('home.freeCta') }}</span>
      </a>
    </div>
    <AboutSection />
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
