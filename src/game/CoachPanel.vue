<script setup lang="ts">
import type { Objective, Stage } from './types'

defineProps<{
  stage: Stage
  objective?: Objective
  index: number
  playing: boolean
  busy: boolean
  hintVisible: boolean
  /** 0..1 while the objective's check is holding. */
  hold: number
  /** What the last completed objective taught. */
  learned: string
  wrongAnswer: string
  showingMe: boolean
}>()
const emit = defineEmits<{ start: []; hint: []; showMe: []; answer: [string] }>()
</script>

<template>
  <section class="coach" aria-label="Coach">
    <p class="coach-intro" v-if="index === 0">{{ stage.intro }}</p>
    <p v-if="learned" class="coach-learned" role="status">✓ {{ learned }}</p>
    <div v-if="!playing" class="coach-start">
      <p>The band is on stage. Start the music to begin.</p>
      <button :disabled="busy" @click="emit('start')">{{ busy ? 'Preparing audio…' : '▶ Start the band' }}</button>
    </div>
    <article v-if="objective" class="coach-objective" :aria-label="`Objective ${index + 1} of ${stage.objectives.length}`">
      <small>OBJECTIVE {{ index + 1 }} / {{ stage.objectives.length }}</small>
      <h2>{{ objective.title }}</h2>
      <p class="coach-why">{{ objective.why }}</p>
      <div v-if="objective.quiz" class="coach-quiz" role="group" :aria-label="objective.quiz.question">
        <p class="coach-question">{{ objective.quiz.question }}</p>
        <button v-for="o in objective.quiz.options" :key="o.id" class="secondary" @click="emit('answer', o.id)">{{ o.text }}</button>
        <p v-if="wrongAnswer" class="coach-wrong" role="alert">Not quite. {{ objective.hint }}</p>
      </div>
      <div class="coach-hold" :style="{ '--hold': hold }" aria-hidden="true"><span /></div>
      <p v-if="hintVisible && !objective.quiz" class="coach-hint" role="note"><b>Hint:</b> {{ objective.hint }}</p>
      <div class="coach-actions" v-if="!objective.quiz">
        <button class="secondary" :disabled="hintVisible" @click="emit('hint')">Hint</button>
        <button v-if="objective.showMe" class="secondary" :disabled="showingMe || !playing" @click="emit('showMe')">{{ showingMe ? 'Watch the console…' : 'Show me' }}</button>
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
