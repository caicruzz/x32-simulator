import type { ConsoleProfile } from '../console/profile'
import type { ConsoleState } from '../console/state'
import type { Level, Objective, ObjectiveContext, Step } from './types'

/**
 * Stems in channel order. Gains put each stem's loudest peak in the chorus loop near −12 dBFS on
 * its input meter, as SignalMonitor.inputLevelDb judges it.
 */
export const LEVEL1_SOURCES = [
  { name: 'Vocal', color: '#2f6dff', stem: 'vocal', gain: 32 },
  { name: 'Guitar', color: '#f0a531', stem: 'guitar', gain: 36 },
  { name: 'Bass', color: '#a44df0', stem: 'bass', gain: 35 },
  { name: 'Drums', color: '#2fc65a', stem: 'drums', gain: 29 },
  { name: 'Piano', color: '#25b8c4', stem: 'piano', gain: 45 },
]
/**
 * The part of the song levels loop, in seconds: 8 bars of the chorus (bars 70–77 at about 134.5 BPM),
 * the longest stretch where all five tracks play steadily. The end is matched to the start by
 * cross-correlating the drums, so the loop doesn't stumble.
 */
export const LEVEL1_LOOP = [125.39, 139.667] as const

const VOCAL = 0, GUITAR = 1, BASS = 2, DRUMS = 3, PIANO = 4
const BAND = [GUITAR, BASS, DRUMS, PIANO]
const ALL = [VOCAL, ...BAND]
/** The piano is optional in stage 3: its gain is preset and it waits, unsent, for the learner to bring it in. */
const REQUIRED_BAND = [GUITAR, BASS, DRUMS]
const GOOD_GAIN = LEVEL1_SOURCES.map(s => s.gain)
const LOW_GAIN_DROP = 20

// ---- Checks -------------------------------------------------------------

const ch = (c: ObjectiveContext, i: number) => c.state.channels[i]!
const faderNear = (db: number, lo: number, hi: number) => db >= lo && db <= hi
/** Input peaks sit in the target zone with no clipping. */
export const gainGood = (c: ObjectiveContext, i: number) => {
  const peak = c.signal.inputLevelDb(i, ch(c, i).gain)
  return c.signal.warm() && peak >= c.profile.targetZone[0] && peak <= c.profile.targetZone[1] && !c.signal.inputClipped(i)
}
/** The whole chain for one channel is open and set sensibly. */
const channelReady = (c: ObjectiveContext, i: number) =>
  gainGood(c, i) && ch(c, i).fader > -20 && ch(c, i).mainLR && !ch(c, i).mute
const mainOpen = (c: ObjectiveContext) => c.state.main.fader > c.profile.fader.min && !c.state.main.mute
/** Level a channel contributes to the mix: its input level plus its fader, or silence. */
export const postFaderDb = (c: ObjectiveContext, i: number) => {
  const x = ch(c, i)
  if (!x.mainLR || x.mute || x.fader <= c.profile.fader.min) return -Infinity
  return c.signal.inputLevelDb(i, x.gain) + x.fader
}

/** The vocal is within 3 dB of the loudest channel in the mix. */
const vocalOnTop = (c: ObjectiveContext) => {
  const levels = ALL.map(i => postFaderDb(c, i))
  return levels[VOCAL]! >= Math.max(...levels) - 3
}
const nothingClips = (c: ObjectiveContext) => !c.signal.outputClipped() && ALL.every(i => !c.signal.inputClipped(i))

// ---- Console set-up helpers ---------------------------------------------

function silentConsole(s: ConsoleState, p: ConsoleProfile) {
  s.channels.forEach((c, i) => {
    c.gain = GOOD_GAIN[i] ?? p.gain.defaultValue
    c.fader = p.fader.min; c.mainLR = false; c.mute = false
  })
  s.main.fader = p.fader.min; s.main.mute = false; s.selected = VOCAL
}
function vocalUp(s: ConsoleState) {
  const v = s.channels[VOCAL]!; v.fader = 0; v.mainLR = true; s.main.fader = -5
}
function bandUp(s: ConsoleState) {
  for (const i of BAND) { const c = s.channels[i]!; c.gain = GOOD_GAIN[i]!; c.fader = -5; c.mainLR = true }
}

// ---- Steps --------------------------------------------------------------

/** Select channel i. Also done once a later step shows the channel was handled, so it doesn't untick. */
const selectStep = (i: number, alsoDone: (c: ObjectiveContext) => boolean = () => false): Step =>
  ({ id: 'select', done: c => c.state.selected === i || alsoDone(c), target: () => `ch${i + 1}.select` })
const gainStep = (i: number): Step => ({ id: 'gain', done: c => gainGood(c, i), target: () => 'sel.gain' })
const faderStep = (i: number): Step => ({ id: 'fader', done: c => ch(c, i).fader > -20, target: () => `ch${i + 1}.fader` })
const sendStep = (i: number): Step => ({ id: 'send', done: c => ch(c, i).mainLR, target: () => 'sel.mainLR' })

// ---- Show-me moves --------------------------------------------------------

const select = (c: ObjectiveContext, i: number | 'main') => { c.state.selected = i }

function stripObjectives(i: number, guided: boolean): Objective[] {
  const source = LEVEL1_SOURCES[i]!.stem
  const vars = { n: i + 1, source }
  const n = vars.n
  const ready: Objective = {
    id: `${source}-ready`,
    msg: 'level1.strip.ready', vars,
    highlight: () => [`ch${n}.select`, 'sel.gain', `ch${n}.fader`, 'sel.mainLR'],
    check: c => channelReady(c, i),
    holdMs: 2000,
    steps: [selectStep(i, c => gainGood(c, i)), gainStep(i), faderStep(i), sendStep(i)],
    showMe: async (c, t) => {
      select(c, i)
      await t.animate(() => ch(c, i).gain, v => (ch(c, i).gain = v), GOOD_GAIN[i]!)
      await t.animate(() => ch(c, i).fader, v => (ch(c, i).fader = v), -5)
      ch(c, i).mainLR = true
    },
  }
  if (!guided) return [ready]
  return [
    {
      id: `${source}-gain`,
      msg: 'level1.strip.gain', vars,
      highlight: c => (c.state.selected === i ? ['sel.gain', 'sel.meter'] : [`ch${n}.select`]),
      check: c => gainGood(c, i),
      holdMs: 3000,
      steps: [selectStep(i, c => gainGood(c, i)), gainStep(i)],
      showMe: async (c, t) => { select(c, i); await t.animate(() => ch(c, i).gain, v => (ch(c, i).gain = v), GOOD_GAIN[i]!) },
    },
    {
      id: `${source}-fader`,
      msg: 'level1.strip.fader', vars,
      highlight: () => [`ch${n}.fader`],
      check: c => ch(c, i).fader > -20,
      steps: [faderStep(i)],
      showMe: async (c, t) => { await t.animate(() => ch(c, i).fader, v => (ch(c, i).fader = v), 0) },
    },
    {
      id: `${source}-send`,
      msg: 'level1.strip.send', vars,
      highlight: c => (c.state.selected === i ? ['sel.mainLR'] : [`ch${n}.select`]),
      check: c => channelReady(c, i),
      holdMs: 1000,
      steps: [selectStep(i, c => ch(c, i).mainLR), sendStep(i)],
      showMe: async (c, t) => { select(c, i); await t.wait(300); ch(c, i).mainLR = true },
    },
  ]
}

// ---- The level ------------------------------------------------------------

export const level1: Level = {
  id: 'level-1',
  number: 1,
  msg: 'level1',
  terms: ['signal', 'gain', 'clipping', 'channelFader', 'mainBus', 'mainFader', 'foh'],
  stages: [
    {
      id: 'singer',
      msg: 'level1.stages.singer',
      init: silentConsole,
      objectives: [
        {
          id: 'find-signal',
          msg: 'level1.objectives.find-signal',
          highlight: () => ['ch1.meter'],
          check: c => c.playing && c.signal.inputPresent(VOCAL),
          holdMs: 2500,
          steps: [{ id: 'watch', done: c => c.playing && c.signal.inputPresent(VOCAL) }],
        },
        {
          id: 'vocal-fader',
          msg: 'level1.objectives.vocal-fader',
          highlight: () => ['ch1.fader'],
          check: c => faderNear(ch(c, VOCAL).fader, -5, 3),
          steps: [{ id: 'fader', done: c => faderNear(ch(c, VOCAL).fader, -5, 3) }],
          showMe: async (c, t) => { await t.animate(() => ch(c, VOCAL).fader, v => (ch(c, VOCAL).fader = v), 0) },
        },
        {
          id: 'vocal-send',
          msg: 'level1.objectives.vocal-send',
          highlight: c => (c.state.selected === VOCAL ? ['sel.mainLR'] : ['ch1.select']),
          check: c => ch(c, VOCAL).mainLR,
          steps: [selectStep(VOCAL, c => ch(c, VOCAL).mainLR), sendStep(VOCAL)],
          showMe: async (c, t) => { select(c, VOCAL); await t.wait(300); ch(c, VOCAL).mainLR = true },
        },
        {
          id: 'main-up',
          msg: 'level1.objectives.main-up',
          highlight: () => ['main.fader'],
          check: c => faderNear(c.state.main.fader, -10, 3) && mainOpen(c) && c.signal.outputPresent(),
          steps: [{ id: 'main' }],
          showMe: async (c, t) => { await t.animate(() => c.state.main.fader, v => (c.state.main.fader = v), -5) },
        },
      ],
    },
    {
      id: 'gain',
      msg: 'level1.stages.gain',
      init: (s, p) => { silentConsole(s, p); vocalUp(s); s.channels[VOCAL]!.gain = GOOD_GAIN[VOCAL]! - LOW_GAIN_DROP },
      objectives: [
        {
          id: 'gain-green',
          msg: 'level1.objectives.gain-green',
          highlight: c => (c.state.selected === VOCAL ? ['sel.gain', 'sel.meter'] : ['ch1.select']),
          check: c => gainGood(c, VOCAL),
          holdMs: 3000,
          steps: [selectStep(VOCAL, c => gainGood(c, VOCAL)), gainStep(VOCAL)],
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), GOOD_GAIN[VOCAL]!) },
        },
        {
          id: 'gain-clip',
          msg: 'level1.objectives.gain-clip',
          highlight: () => ['sel.gain', 'sel.meter'],
          check: c => c.signal.inputClipped(VOCAL),
          holdMs: 300,
          steps: [{ id: 'gain', target: () => 'sel.gain' }],
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), 60) },
        },
        {
          id: 'gain-back',
          msg: 'level1.objectives.gain-back',
          highlight: () => ['sel.gain', 'sel.meter'],
          check: c => gainGood(c, VOCAL),
          holdMs: 3000,
          steps: [{ id: 'gain', target: () => 'sel.gain' }],
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), GOOD_GAIN[VOCAL]!) },
        },
        {
          id: 'gain-quiz',
          msg: 'level1.objectives.gain-quiz',
          highlight: () => [],
          check: c => c.answers['gain-quiz'] === 'fader',
          holdMs: 0,
          quiz: { options: ['gain', 'fader', 'main'], answer: 'fader' },
        },
      ],
    },
    {
      id: 'band',
      msg: 'level1.stages.band',
      init: (s, p) => {
        silentConsole(s, p); vocalUp(s)
        for (const i of REQUIRED_BAND) s.channels[i]!.gain = GOOD_GAIN[i]! - LOW_GAIN_DROP
      },
      objectives: [...stripObjectives(GUITAR, true), ...stripObjectives(BASS, false), ...stripObjectives(DRUMS, false)],
    },
    {
      id: 'balance',
      msg: 'level1.stages.balance',
      init: (s, p) => { silentConsole(s, p); vocalUp(s); bandUp(s); s.channels[VOCAL]!.fader = -25; for (const i of BAND) s.channels[i]!.fader = 0 },
      objectives: [
        {
          id: 'balance',
          msg: 'level1.objectives.balance',
          highlight: () => ALL.map(i => `ch${i + 1}.fader`),
          check: c => c.signal.warm() && vocalOnTop(c) && c.signal.outputPeakDb() >= -24 && nothingClips(c),
          holdMs: 5000,
          steps: [{ id: 'vocal', done: vocalOnTop, target: () => 'ch1.fader' }, { id: 'red', done: nothingClips, target: () => 'main.fader' }],
          showMe: async (c, t) => { await t.animate(() => ch(c, VOCAL).fader, v => (ch(c, VOCAL).fader = v), 0) },
        },
      ],
    },
    {
      id: 'faults',
      msg: 'level1.stages.faults',
      hintDelayMs: 30000,
      init: (s, p) => { silentConsole(s, p); vocalUp(s); bandUp(s); s.selected = 'main' },
      objectives: [
        {
          id: 'fault-guitar',
          msg: 'level1.objectives.fault-guitar',
          steps: [{ id: 'find' }],
          highlight: c => (c.state.selected === GUITAR ? ['sel.mainLR'] : ['ch2.select']),
          setup: s => { s.channels[GUITAR]!.mainLR = false },
          check: c => channelReady(c, GUITAR) && mainOpen(c),
          holdMs: 1500,
          showMe: async (c, t) => { select(c, GUITAR); await t.wait(300); ch(c, GUITAR).mainLR = true },
        },
        {
          id: 'fault-bass',
          msg: 'level1.objectives.fault-bass',
          steps: [{ id: 'find' }],
          highlight: c => (c.state.selected === BASS ? ['sel.gain', 'sel.meter'] : ['ch3.select', 'ch3.meter']),
          setup: s => { s.channels[BASS]!.gain = GOOD_GAIN[BASS]! + 18 },
          check: c => gainGood(c, BASS),
          holdMs: 3000,
          showMe: async (c, t) => { select(c, BASS); await t.animate(() => ch(c, BASS).gain, v => (ch(c, BASS).gain = v), GOOD_GAIN[BASS]!) },
        },
        {
          id: 'fault-main',
          msg: 'level1.objectives.fault-main',
          steps: [{ id: 'find' }],
          highlight: () => ['main.fader'],
          setup: (s, p) => { s.main.fader = p.fader.min },
          check: c => faderNear(c.state.main.fader, -15, 3) && mainOpen(c) && c.signal.outputPresent(),
          holdMs: 1500,
          showMe: async (c, t) => { await t.animate(() => c.state.main.fader, v => (c.state.main.fader = v), -5) },
        },
      ],
    },
  ],
}
