import { toDb } from 'audio-mixer-controls'

interface Frame { t: number; inputs: number[]; outputs: number[] }
/** Loudest pre-gain source peak per channel over one bucket of time, dB relative to the gain stage. */
interface Bucket { t: number; source: number[] }

const BUCKET_MS = 100
/** After a gain change the audio graph and meter take a moment to catch up; peaks in that time aren't trusted. */
const GAIN_SETTLE_MS = 250

/**
 * Keeps a history of measured peaks so objectives can judge levels the way a person reads a meter:
 * by the loudest recent peak, not a single 20 ms window.
 *
 * Real songs have quiet passages, so gain and balance are judged on the loudest part of a longer
 * window (`levelWindowMs`). Peaks are stored with the gain that was set when they were measured
 * taken off, so a gain change is reflected at once instead of waiting for the window to roll over.
 */
export class SignalMonitor {
  private frames: Frame[] = []
  private buckets: Bucket[] = []
  /** Per channel: the gain last seen and when it last changed. */
  private gainSeen: { db: number; at: number }[] = []
  constructor(public windowMs = 2000, public clipDb = -0.1, public levelWindowMs = 30000) {}

  /** `gainsDb` is each channel's gain when `inputs` were measured. */
  push(t: number, inputs: number[], outputs: number[], gainsDb: number[] = []) {
    this.frames.push({ t, inputs, outputs })
    const cutoff = t - this.windowMs
    while (this.frames.length && this.frames[0]!.t < cutoff) this.frames.shift()

    const source = inputs.map((v, i) => {
      const db = gainsDb[i] ?? 0, seen = this.gainSeen[i]
      if (!seen || seen.db !== db) this.gainSeen[i] = { db, at: t }
      return t - this.gainSeen[i]!.at < GAIN_SETTLE_MS ? -Infinity : toDb(v) - db
    })
    const last = this.buckets.at(-1)
    if (last && t - last.t < BUCKET_MS) last.source = last.source.map((v, i) => Math.max(v, source[i] ?? -Infinity))
    else this.buckets.push({ t, source })
    const levelCutoff = t - this.levelWindowMs
    while (this.buckets.length && this.buckets[0]!.t < levelCutoff) this.buckets.shift()
  }
  reset() { this.frames = []; this.buckets = []; this.gainSeen = [] }

  /** Loudest input peak on channel `i` in the short window, dBFS: what the meter shows now. */
  inputPeakDb(i: number) { return toDb(Math.max(0, ...this.frames.map(f => f.inputs[i] ?? 0))) }
  /**
   * Channel `i`'s level at gain `gainDb`: the loudest peak of the long window, as it would read with
   * the current gain. This is the level to set gain and balance by.
   */
  inputLevelDb(i: number, gainDb: number) {
    return Math.max(-Infinity, ...this.buckets.map(b => b.source[i] ?? -Infinity)) + gainDb
  }
  /** Loudest main output peak (either side) in the window, dBFS. */
  outputPeakDb() { return toDb(Math.max(0, ...this.frames.flatMap(f => f.outputs))) }
  inputClipped(i: number) { return this.inputPeakDb(i) >= this.clipDb }
  outputClipped() { return this.outputPeakDb() >= this.clipDb }
  /** Any signal at all on channel `i` (above −60 dBFS) in the window. */
  inputPresent(i: number) { return this.inputPeakDb(i) > -60 }
  outputPresent() { return this.outputPeakDb() > -60 }
  /** True once the window holds at least `ms` of history, so judgements aren't made on a cold start. */
  warm(ms = 1000) { return this.frames.length > 1 && this.frames.at(-1)!.t - this.frames[0]!.t >= ms }
}
