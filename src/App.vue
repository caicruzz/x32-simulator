<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { level1 } from './game/level1'
import { loadProgress, saveProgress, type Progress } from './game/progress'
import FreePlay from './screens/FreePlay.vue'
import HomeScreen from './screens/HomeScreen.vue'
import LevelScreen from './screens/LevelScreen.vue'

// Hash routes keep the app a static site: #/ home, #/level/1, #/free-play.
const hash = ref(location.hash)
const onHash = () => { hash.value = location.hash; window.scrollTo(0, 0) }
addEventListener('hashchange', onHash)
onBeforeUnmount(() => removeEventListener('hashchange', onHash))
const route = computed(() => (hash.value === '#/level/1' ? 'level' : hash.value === '#/free-play' ? 'free-play' : 'home'))

const progress = ref<Progress>(loadProgress())
function update(p: Progress) { progress.value = p; saveProgress(p) }
</script>

<template>
  <main>
    <header>
      <a href="#/" class="brand"><strong>▥ &nbsp; FIRST MIX</strong></a>
      <span>{{ route === 'level' ? `LEVEL ${level1.number} / ${level1.stages.length} STAGES` : route === 'free-play' ? 'FREE PLAY' : 'LIVE SOUND BASICS' }}</span>
    </header>
  </main>
  <HomeScreen v-if="route === 'home'" :progress="progress" @welcomed="update({ ...progress, welcomed: true })" />
  <LevelScreen v-else-if="route === 'level'" :key="hash" :level="level1" :progress="progress" @progress="update" />
  <FreePlay v-else :key="hash" />
  <main>
    <footer>FIRST MIX / FOUNDATIONS <span>Audio and progress stay in your browser</span></footer>
  </main>
</template>
