import { toDb } from 'audio-mixer-controls'

interface Frame { t: number; inputs: number[]; outputs: number[] }

/**
 * Keeps a short history of measured peaks so objectives can judge levels the way a
 * person reads a meter: by the loudest recent peak, not a single 20 ms window.
 */
export class SignalMonitor {
  private frames: Frame[] = []
  constructor(public windowMs = 2000, public clipDb = -0.1) {}

  push(t: number, inputs: number[], outputs: number[]) {
    this.frames.push({ t, inputs, outputs })
    const cutoff = t - this.windowMs
    while (this.frames.length && this.frames[0]!.t < cutoff) this.frames.shift()
  }
  reset() { this.frames = [] }

  /** Loudest input peak on channel `i` in the window, dBFS. */
  inputPeakDb(i: number) { return toDb(Math.max(0, ...this.frames.map(f => f.inputs[i] ?? 0))) }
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
