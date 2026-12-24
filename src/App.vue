<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { level1 } from './game/level1'
import { loadProgress, saveProgress, type Progress } from './game/progress'
import LanguageSwitch from './LanguageSwitch.vue'
import FreePlay from './screens/FreePlay.vue'
import HomeScreen from './screens/HomeScreen.vue'
import LevelScreen from './screens/LevelScreen.vue'

const { t } = useI18n()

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
      <a href="#/" class="brand"><strong>▥ &nbsp; {{ t('app.brand') }}</strong></a>
      <span class="header-end">
        <span>{{ route === 'level' ? t('app.levelBadge', { n: level1.number, stages: level1.stages.length }) : route === 'free-play' ? t('app.freePlayBadge') : t('app.tagline') }}</span>
        <LanguageSwitch />
      </span>
    </header>
  </main>
  <HomeScreen v-if="route === 'home'" :progress="progress" @welcomed="update({ ...progress, welcomed: true })" />
  <LevelScreen v-else-if="route === 'level'" :key="hash" :level="level1" :progress="progress" @progress="update" />
  <FreePlay v-else :key="hash" />
  <main>
    <footer>{{ t('app.footer') }} <span>{{ t('app.footerPrivacy') }}</span></footer>
  </main>
</template>
