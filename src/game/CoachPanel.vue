<script setup lang="ts">
import { computed } from 'vue'
import { useGameText } from './text'
import type { Objective, Stage } from './types'

const props = defineProps<{
  stage: Stage
  objective?: Objective
  index: number
  playing: boolean
  busy: boolean
  hintVisible: boolean
  /** 0..1 while the objective's check is holding. */
  hold: number
  /** The last completed objective, whose `learned` text is shown. */
  learned?: Objective
  wrongAnswer: string
  showingMe: boolean
  /** "Show me" stays hidden until the learner has had the hint for a while. */
  showMeReady: boolean
}>()
const emit = defineEmits<{ start: []; hint: []; showMe: []; answer: [string] }>()
const { t, objectiveText, stageText } = useGameText()
const text = computed(() => props.objective && objectiveText(props.objective))
const learnedText = computed(() => props.learned && objectiveText(props.learned).learned)
</script>

<template>
  <section class="coach" :aria-label="t('coach.label')">
    <p class="coach-intro" v-if="index === 0">{{ stageText(stage).intro }}</p>
    <p v-if="learnedText" class="coach-learned" role="status">✓ {{ learnedText }}</p>
    <div v-if="!playing" class="coach-start">
      <p>{{ t('coach.startPrompt') }}</p>
      <button :disabled="busy" @click="emit('start')">{{ busy ? t('audio.preparing') : t('coach.start') }}</button>
    </div>
    <article v-if="objective && text" class="coach-objective" :aria-label="t('coach.objectiveLabel', { n: index + 1, total: stage.objectives.length })">
      <small>{{ t('coach.objective', { n: index + 1, total: stage.objectives.length }) }}</small>
      <h2>{{ text.title }}</h2>
      <p class="coach-why">{{ text.why }}</p>
      <div v-if="text.quiz" class="coach-quiz" role="group" :aria-label="text.quiz.question">
        <p class="coach-question">{{ text.quiz.question }}</p>
        <button v-for="o in text.quiz.options" :key="o.id" class="secondary" @click="emit('answer', o.id)">{{ o.text }}</button>
        <p v-if="wrongAnswer" class="coach-wrong" role="alert">{{ t('coach.notQuite') }} {{ text.hint }}</p>
      </div>
      <div class="coach-hold" :style="{ '--hold': hold }" aria-hidden="true"><span /></div>
      <p v-if="hintVisible && !objective.quiz" class="coach-hint" role="note"><b>{{ t('coach.hintLabel') }}</b> {{ text.hint }}</p>
      <div class="coach-actions" v-if="!objective.quiz">
        <button class="secondary" :disabled="hintVisible" @click="emit('hint')">{{ t('coach.hint') }}</button>
        <button v-if="objective.showMe && (showMeReady || showingMe)" class="secondary" :disabled="showingMe || !playing" @click="emit('showMe')">{{ showingMe ? t('coach.watching') : t('coach.showMe') }}</button>
      </div>
    </article>
  </section>
</template>

<style>
.coach{display:flex;flex-direction:column;gap:10px}
.coach-intro{margin:0;font-size:14px;color:#d6d7da}
.coach-learned{margin:0;padding:8px 12px;border-radius:8px;background:#203826;color:#a9f5b4;font-size:13px}
.coach-start{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:8px;background:#333438}
.coach-start p{margin:0}
.coach-objective{padding:16px;border-radius:10px;background:#2a2b2e;border:1px solid #45474b}
.coach-objective h2{margin:6px 0;font-size:20px;font-weight:500;line-height:1.3}
.coach-why{margin:0}
.coach-hint{margin:10px 0 0;padding:8px 12px;border-left:3px solid #ffd23a;background:#33302a;color:#eadfb8}
.coach-actions{display:flex;gap:8px;margin-top:12px}
.coach-quiz{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.coach-question{flex-basis:100%;margin:0;color:#e4e5e8}
.coach-wrong{flex-basis:100%;margin:0;color:#ff8a66}
.coach-hold{height:3px;margin-top:12px;background:#3a3c40;border-radius:2px;overflow:hidden}
.coach-hold span{display:block;height:100%;width:calc(var(--hold) * 100%);background:#7dff8f}
</style>
