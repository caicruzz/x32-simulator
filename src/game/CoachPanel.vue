<script setup lang="ts">
import { computed } from 'vue'
import { useGameText } from './text'
import StepText from './StepText.vue'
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
  /** Per step of the objective: done now. */
  stepsDone: boolean[]
  /** Index of the step to do next. */
  currentStep: number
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
      <ol v-if="text.steps.length" class="coach-steps" :aria-label="t('coach.steps')">
        <li v-for="(step, i) in text.steps" :key="step.id"
            :class="stepsDone[i] ? 'done' : i === currentStep ? 'current' : 'next'" :aria-current="i === currentStep ? 'step' : undefined">
          <span class="coach-step-n" aria-hidden="true">{{ stepsDone[i] ? '✓' : i + 1 }}</span>
          <span v-if="stepsDone[i]" class="visually-hidden">{{ t('coach.stepDone') }}</span>
          <StepText :text="step.text" />
        </li>
      </ol>
      <p class="coach-why"><b>{{ t('coach.whyLabel') }}</b> {{ text.why }}</p>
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
.coach-objective{padding:16px 18px;border-radius:10px;background:#1b2533;border:1px solid #34506f;border-left:4px solid #4d8dff}
.coach-objective small{color:#8fb4e8;letter-spacing:.08em}
.coach-objective h2{margin:6px 0 12px;font-size:21px;font-weight:500;line-height:1.3;color:#f2f4f7}
.coach-steps{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:6px}
.coach-steps li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;font-size:15px;line-height:1.5;color:#e6e9ee}
.coach-steps li.current{background:#22314a}
.coach-steps li.next{color:#aab4c3}
.coach-steps li.done{color:#8a96a8;text-decoration:line-through;text-decoration-color:#56657a}
.coach-steps li.done .step-key{background:#5a6272;color:#c9ced6;box-shadow:none}
.coach-step-n{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font-size:13px;font-weight:700;background:#34445c;color:#c9d3e0;text-decoration:none}
.current .coach-step-n{background:#4d8dff;color:#0d1622}
.done .coach-step-n{background:#2f7a43;color:#c8ffd2}
.coach-why{margin:0;font-size:13px;color:#9aa6b6}
.coach-why b{color:#c3cede;font-weight:600}
.coach-objective .coach-hold{background:#2a3a52}
.visually-hidden{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.coach-hint{margin:10px 0 0;padding:8px 12px;border-left:3px solid #ffd23a;background:#33302a;color:#eadfb8}
.coach-actions{display:flex;gap:8px;margin-top:12px}
.coach-quiz{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.coach-question{flex-basis:100%;margin:0;color:#e4e5e8}
.coach-wrong{flex-basis:100%;margin:0;color:#ff8a66}
.coach-hold{height:3px;margin-top:12px;background:#3a3c40;border-radius:2px;overflow:hidden}
.coach-hold span{display:block;height:100%;width:calc(var(--hold) * 100%);background:#7dff8f}
</style>
