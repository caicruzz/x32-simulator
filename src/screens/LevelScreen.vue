<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'
import { x32Compact } from '../console/profile'
import { createConsoleState } from '../console/state'
import X32Surface from '../console/X32Surface.vue'
import CoachPanel from '../game/CoachPanel.vue'
import SignalFlow from '../game/SignalFlow.vue'
import type { SignalSnapshot } from '../game/flow'
import { LEVEL1_SOURCES } from '../game/level1'
import { completedStages, completeStage, type Progress } from '../game/progress'
import { StageRunner } from '../game/runner'
import { SignalMonitor } from '../game/signal'
import type { Level, ObjectiveContext, ShowMeTools } from '../game/types'
import { useConsoleAudio } from '../useConsoleAudio'

const props = defineProps<{ level: Level; progress: Progress }>()
const emit = defineEmits<{ progress: [Progress] }>()

const profile = x32Compact
const sources = LEVEL1_SOURCES
const state = createConsoleState(profile, sources, {})
const audio = useConsoleAudio(state, profile, sources)
const monitor = new SignalMonitor()
const answers = reactive<Record<string, string>>({})
const ctx: ObjectiveContext = {
  state, profile, signal: monitor, answers,
  get playing() { return audio.playing.value },
}

const done = computed(() => completedStages(props.progress, props.level.id))
const firstOpen = props.level.stages.findIndex(s => !done.value.includes(s.id))
const stageIndex = ref(firstOpen < 0 ? 0 : firstOpen)
const stage = computed(() => props.level.stages[stageIndex.value]!)
const runner = shallowRef<StageRunner>()
const view = reactive({ index: 0, hint: false, hold: 0, learned: '', wrong: '', stageDone: false, showingMe: false })
const snapshot = reactive<SignalSnapshot>({ playing: false, inputDb: [], inputClip: [], outputDb: -Infinity })
const levelDone = computed(() => props.level.stages.every(s => done.value.includes(s.id)))
const isLast = computed(() => stageIndex.value === props.level.stages.length - 1)

function startStage(i: number) {
  stageIndex.value = i
  const r = new StageRunner(props.level.stages[i]!, performance.now())
  r.start(state, profile)
  runner.value = r
  monitor.reset()
  for (const k of Object.keys(answers)) delete answers[k]
  Object.assign(view, { index: 0, hint: false, hold: 0, learned: '', wrong: '', stageDone: false, showingMe: false })
}

const objective = computed(() => { void view.index; return view.stageDone ? undefined : runner.value?.current })
/** The channel the flow strip follows: the selected one, or the first. */
const focus = computed(() => (typeof state.selected === 'number' && state.channels[state.selected]?.stem ? state.selected : 0))
const highlight = computed(() => (view.hint && objective.value ? objective.value.highlight(ctx) : []))

// ---- Frame loop: measure, judge, report -----------------------------------
let raf = 0, lastSnapshot = 0
function frame(now: number) {
  raf = requestAnimationFrame(frame)
  const r = runner.value
  if (!r) return
  const live = sources.length
  const inputs = Array.from({ length: live }, (_, i) => (audio.playing.value ? audio.level(i) : 0))
  const outputs = audio.playing.value ? [audio.output(0), audio.output(1)] : [0, 0]
  monitor.push(now, inputs, outputs)
  for (const e of r.tick(now, ctx)) {
    if (e.type === 'objective-complete') { view.learned = e.objective.learned; view.wrong = ''; audio.chime() }
    else { view.stageDone = true; emit('progress', completeStage(props.progress, props.level.id, r.stage.id)) }
  }
  view.index = r.index
  view.hint = r.hintVisible(now)
  view.hold = r.holdProgress(now)
  if (now - lastSnapshot > 100) {
    lastSnapshot = now
    snapshot.playing = audio.playing.value
    snapshot.inputDb = inputs.map((_, i) => monitor.inputPeakDb(i))
    snapshot.inputClip = inputs.map((_, i) => monitor.inputClipped(i))
    snapshot.outputDb = monitor.outputPeakDb()
  }
}
// The console is taller than most screens: when the coach scrolls away, a slim bar keeps the objective in view.
const coachEl = ref<HTMLElement>()
const coachHidden = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  startStage(stageIndex.value); raf = requestAnimationFrame(frame)
  if (typeof IntersectionObserver === 'function' && coachEl.value) {
    observer = new IntersectionObserver(([e]) => { coachHidden.value = !e!.isIntersecting })
    observer.observe(coachEl.value)
  }
})
onBeforeUnmount(() => { cancelAnimationFrame(raf); observer?.disconnect() })

// ---- Coach actions --------------------------------------------------------
async function requestHint() {
  runner.value?.requestHint(); view.hint = true
  await nextTick()
  document.querySelector('.x32-surface .cc-highlighted, .x32-surface .x32-ladder-highlighted')
    ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
}

const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const tools: ShowMeTools = {
  wait: ms => new Promise(r => setTimeout(r, ms)),
  animate: (get, set, target, ms = 900) => new Promise(resolve => {
    const from = get(), t0 = performance.now()
    if (reduceMotion || from === target) { set(target); resolve(); return }
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms), ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      set(from + (target - from) * ease)
      if (k < 1) requestAnimationFrame(step); else resolve()
    }
    requestAnimationFrame(step)
  }),
}
async function showMe() {
  const o = objective.value
  if (!o?.showMe || view.showingMe) return
  view.showingMe = true
  runner.value?.requestHint(); view.hint = true
  try { await o.showMe(ctx, tools) } finally { view.showingMe = false }
}
function answer(id: string) {
  const o = objective.value
  if (!o?.quiz) return
  answers[o.id] = id
  view.wrong = id === o.quiz.answer ? '' : id
}
</script>

<template>
  <main class="level">
    <nav class="stage-nav" aria-label="Stages">
      <small>LEVEL {{ level.number }} · {{ level.title.toUpperCase() }}</small>
      <ol>
        <li v-for="(s, i) in level.stages" :key="s.id">
          <button class="stage-tab" :class="{ current: i === stageIndex, done: done.includes(s.id) }" :aria-current="i === stageIndex ? 'step' : undefined" @click="startStage(i)">
            <span aria-hidden="true">{{ done.includes(s.id) ? '✓' : i + 1 }}</span> {{ s.title }}
          </button>
        </li>
      </ol>
    </nav>

    <div class="level-grid">
      <div ref="coachEl">
        <section v-if="view.stageDone" class="stage-done" aria-live="polite">
          <small>STAGE {{ stageIndex + 1 }} COMPLETE</small>
          <h2>{{ stage.title }} ✓</h2>
          <p>{{ view.learned }}</p>
          <template v-if="isLast || levelDone">
            <div v-if="levelDone" class="recap">
              <h3>Level {{ level.number }} complete. Here’s what you learned:</h3>
              <dl><template v-for="t in level.terms" :key="t.term"><dt>{{ t.term }}</dt><dd>{{ t.meaning }}</dd></template></dl>
            </div>
            <div class="stage-done-actions">
              <button v-if="!isLast" @click="startStage(stageIndex + 1)">Next: {{ level.stages[stageIndex + 1]!.title }} →</button>
              <a class="button" href="#/">Back to home</a>
              <a class="button secondary" href="#/free-play">Free play</a>
            </div>
          </template>
          <div v-else class="stage-done-actions">
            <button @click="startStage(stageIndex + 1)">Next: {{ level.stages[stageIndex + 1]!.title }} →</button>
            <button class="secondary" @click="startStage(stageIndex)">Replay this stage</button>
          </div>
        </section>
        <CoachPanel v-else :stage="stage" :objective="objective" :index="view.index" :playing="audio.playing.value" :busy="audio.busy.value"
                    :hint-visible="view.hint" :hold="view.hold" :learned="view.learned" :wrong-answer="view.wrong" :showing-me="view.showingMe"
                    @start="audio.start" @hint="requestHint" @show-me="showMe" @answer="answer" />
        <p v-if="audio.error.value" role="alert">{{ audio.error.value }}</p>
      </div>
      <section class="level-flow" aria-label="Signal flow">
        <div class="level-flow-head">
          <small>SIGNAL FLOW · {{ state.channels[focus]!.name.toUpperCase() }}</small>
          <button class="secondary small" @click="audio.toggle" :disabled="audio.busy.value">{{ audio.playing.value ? '■ Stop band' : '▶ Play band' }}</button>
        </div>
        <SignalFlow :state="state" :profile="profile" :signal="snapshot" :channel="focus" />
        <p class="level-flow-note">Follows the selected channel. Press SELECT on another channel to trace it.</p>
      </section>
    </div>
  </main>
  <div v-if="coachHidden && (objective || view.stageDone)" class="objective-bar" role="status">
    <span v-if="view.stageDone">✓ Stage complete. <a href="#" @click.prevent="coachEl?.scrollIntoView({ behavior: 'smooth' })">See what’s next ↑</a></span>
    <template v-else-if="objective">
      <span class="objective-bar-text"><small>{{ view.index + 1 }}/{{ stage.objectives.length }}</small> {{ objective.title }}</span>
      <span class="objective-bar-hint" v-if="view.hint && !objective.quiz">{{ objective.hint }}</span>
      <span class="objective-bar-actions">
        <button v-if="objective.quiz" class="small" @click="coachEl?.scrollIntoView({ behavior: 'smooth' })">Answer ↑</button>
        <template v-else>
          <button class="secondary small" :disabled="view.hint" @click="requestHint">Hint</button>
          <button v-if="objective.showMe" class="secondary small" :disabled="view.showingMe || !audio.playing.value" @click="showMe">Show me</button>
        </template>
      </span>
      <span class="coach-hold objective-bar-hold" :style="{ '--hold': view.hold }" aria-hidden="true"><span /></span>
    </template>
  </div>
  <X32Surface :state="state" :profile="profile" :level="audio.level" :output="audio.output" :highlight="highlight" />
</template>

<style>
.level{padding-top:18px;padding-bottom:18px}
.stage-nav ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:8px 0 16px;padding:0}
.stage-tab{background:#2a2b2e;color:#c9cbce;border:1px solid #45474b;padding:8px 12px;font-size:12px}
.stage-tab span{display:inline-block;min-width:16px;font-weight:700}
.stage-tab.done span{color:#7dff8f}
.stage-tab.current{background:#e4e5e8;color:#1c1d1f;border-color:#e4e5e8}
.stage-tab.current.done span{color:#1b7a2c}
.level-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:start;margin-bottom:18px}
.level-flow{padding:14px;border-radius:10px;background:#2a2b2e;border:1px solid #45474b}
.level-flow-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.level-flow-note{margin:6px 0 0;font-size:11px}
button.small{padding:6px 10px;font-size:11px}
.stage-done{padding:18px;border-radius:10px;background:#203826;border:1px solid #2f5a39}
.stage-done h2{margin:6px 0;font-size:22px;font-weight:500}
.stage-done p{color:#c9f2d0}
.stage-done-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
a.button{display:inline-block;background:#e4e5e8;color:#1c1d1f;border-radius:5px;padding:12px;text-decoration:none;font-size:13px}
a.button.secondary{background:transparent;color:#e4e5e8;border:1px solid #7d8794}
.recap h3{font-size:15px;color:#e4e5e8;margin:12px 0 8px}
.recap dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:0;font-size:13px}
.recap dt{font-weight:700;color:#e4e5e8}.recap dd{margin:0;color:#c9f2d0}
.objective-bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10;width:min(760px,calc(100vw - 24px));display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px 12px;border-radius:10px;background:#2a2b2eee;border:1px solid #6a6d72;box-shadow:0 10px 30px #000a;font-size:13px;backdrop-filter:blur(6px)}
.objective-bar a{color:#7dff8f}
.objective-bar-text{flex:1;min-width:200px;color:#e4e5e8}
.objective-bar-text small{color:#a9abaf;margin-right:6px}
.objective-bar-hint{flex-basis:100%;order:3;font-size:12px;color:#eadfb8}
.objective-bar-actions{display:flex;gap:6px}
.objective-bar-hold{position:absolute;left:0;right:0;bottom:0;margin:0;border-radius:0 0 10px 10px}
@media(max-width:850px){.level-grid{grid-template-columns:minmax(0,1fr)}}
</style>
