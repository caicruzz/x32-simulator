export const SILENCE_DB = -Infinity

/** Linear peak amplitude (0..1+) to dBFS. */
export const toDb = (linear: number) => (linear > 0 ? 20 * Math.log10(linear) : SILENCE_DB)

export interface MeterOptions {
  /** How long the peak-hold marker stays before falling, in ms. */
  peakHoldMs: number
  /** How long the clip light stays lit after a clip, in ms. */
  clipLatchMs: number
  /** How fast the bar falls, in dB per second. Rises are instant. */
  releaseDbPerSecond: number
  /** dBFS at or above which a sample counts as a clip. */
  clipDb: number
}

export const defaultMeterOptions: MeterOptions = {
  peakHoldMs: 1000,
  clipLatchMs: 2000,
  releaseDbPerSecond: 24,
  clipDb: -0.1,
}

export interface MeterReading {
  /** Raw peak for this frame, dBFS. */
  db: number
  /** Bar level after release ballistics, dBFS. */
  displayDb: number
  /** Peak-hold marker, dBFS. */
  holdDb: number
  /** Clip light is lit. */
  clipped: boolean
  /** Displayed level is inside the target zone (false when no zone). */
  inZone: boolean
}

/** Meter ballistics, peak hold, clip latch and target-zone check. Pure and time-driven, so it is testable. */
export class MeterState {
  private display = SILENCE_DB
  private hold = SILENCE_DB
  private holdUntil = 0
  private clipUntil = -Infinity
  private last?: number
  reading: MeterReading = { db: SILENCE_DB, displayDb: SILENCE_DB, holdDb: SILENCE_DB, clipped: false, inZone: false }

  constructor(public options: MeterOptions = defaultMeterOptions, public zone?: readonly [number, number]) {}

  update(linearPeak: number, now: number): MeterReading {
    const db = toDb(linearPeak)
    const elapsed = this.last === undefined ? 0 : Math.max(0, now - this.last) / 1000
    this.last = now
    const fallen = this.display - this.options.releaseDbPerSecond * elapsed
    this.display = db >= fallen ? db : fallen
    if (this.display < -120) this.display = SILENCE_DB
    if (db >= this.hold) {
      this.hold = db
      this.holdUntil = now + this.options.peakHoldMs
    } else if (now >= this.holdUntil) {
      this.hold = this.display
    }
    if (db >= this.options.clipDb) this.clipUntil = now + this.options.clipLatchMs
    const zone = this.zone
    this.reading = {
      db,
      displayDb: this.display,
      holdDb: this.hold,
      clipped: now < this.clipUntil,
      inZone: !!zone && this.display >= zone[0] && this.display <= zone[1],
    }
    return this.reading
  }
}
