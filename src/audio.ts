/** dB to linear amplitude. Anything at or below `floorDb` is silence. */
export const amplitude = (db: number, floorDb = -Infinity) => (db <= floorDb ? 0 : 10 ** (db / 20))

/** Input range the soft clipper accepts before hard limiting (linear). */
const SHAPER_RANGE = 4

/**
 * Transfer curve for the stage after gain: clean up to 0.8 (≈ −2 dBFS), a soft knee
 * to full scale, flat at full scale beyond. Over-gained signals distort audibly and
 * light the clip LEDs, like a real preamp. The curve is indexed over ±SHAPER_RANGE.
 */
export function softClipCurve(size = 4096) {
  const curve = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    const x = ((i / (size - 1)) * 2 - 1) * SHAPER_RANGE
    const a = Math.abs(x)
    curve[i] = Math.sign(x) * (a <= 0.8 ? a : 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2))
  }
  return curve
}

export interface MixerOptions {
  /** Level change applied to every stem before the gain stage, so sources arrive at mic level. */
  sourceTrimDb: number
  /** Fader value treated as −∞. */
  faderFloorDb: number
}

/**
 * Per channel: source → trim → gain → soft clip → pre-fader meter → mute → fader
 * → Main LR assign → main fader → main mute → speakers (and L/R meters).
 */
export class Mixer {
  context = new AudioContext()
  master = this.context.createGain()
  mainMute = this.context.createGain()
  splitter = this.context.createChannelSplitter(2)
  output = [this.context.createAnalyser(), this.context.createAnalyser()]
  channels
  sources: AudioBufferSourceNode[] = []
  private samples = new Float32Array(1024)
  private curve = softClipCurve()

  constructor(channelCount: number, public options: MixerOptions) {
    this.channels = Array.from({ length: channelCount }, () => {
      const c = this.context
      const trim = c.createGain(), input = c.createGain(), preShaper = c.createGain(), shaper = c.createWaveShaper(), postShaper = c.createGain()
      const meter = c.createAnalyser(), mute = c.createGain(), fader = c.createGain(), assign = c.createGain()
      trim.gain.value = amplitude(options.sourceTrimDb)
      preShaper.gain.value = 1 / SHAPER_RANGE
      shaper.curve = this.curve; shaper.oversample = '4x'
      trim.connect(input); input.connect(preShaper); preShaper.connect(shaper); shaper.connect(postShaper)
      postShaper.connect(meter); meter.connect(mute); mute.connect(fader); fader.connect(assign); assign.connect(this.master)
      meter.fftSize = 1024
      return { trim, input, meter, mute, fader, assign, buffer: null as AudioBuffer | null }
    })
    this.master.channelCount = 2; this.master.channelCountMode = 'explicit'
    this.master.connect(this.mainMute)
    this.mainMute.connect(this.context.destination); this.mainMute.connect(this.splitter)
    this.output.forEach((meter, i) => { meter.fftSize = 1024; this.splitter.connect(meter, i) })
  }

  private ramp(param: AudioParam, value: number) { param.setTargetAtTime(value, this.context.currentTime, 0.015) }
  setGain(i: number, db: number) { this.ramp(this.channels[i]!.input.gain, amplitude(db)) }
  setFader(i: number, db: number) { this.ramp(this.channels[i]!.fader.gain, amplitude(db, this.options.faderFloorDb)) }
  setMute(i: number, muted: boolean) { this.ramp(this.channels[i]!.mute.gain, muted ? 0 : 1) }
  setMainAssign(i: number, on: boolean) { this.ramp(this.channels[i]!.assign.gain, on ? 1 : 0) }
  setMaster(db: number) { this.ramp(this.master.gain, amplitude(db, this.options.faderFloorDb)) }
  setMainMute(muted: boolean) { this.ramp(this.mainMute.gain, muted ? 0 : 1) }

  /**
   * Start every stem in sync, `offset` seconds into the song. With `loop`, the song repeats until
   * stop() and `onEnd` never fires: the whole song, or only `loopRegion` ([start, end] seconds).
   */
  async start(onEnd: () => void, { loop = false, offset = 0, loopRegion }: { loop?: boolean; offset?: number; loopRegion?: readonly [number, number] } = {}) {
    await this.context.resume(); this.stop()
    const end = Math.max(...this.channels.map(c => c.buffer?.duration ?? 0))
    const when = this.context.currentTime + 0.08
    this.channels.forEach(c => {
      if (!c.buffer) return
      const source = this.context.createBufferSource(); source.buffer = c.buffer; source.connect(c.trim)
      if (loop) {
        source.loop = true
        if (loopRegion) { source.loopStart = loopRegion[0]; source.loopEnd = loopRegion[1] }
      }
      else if (c.buffer.duration === end) source.onended = onEnd
      source.start(when, offset % c.buffer.duration); this.sources.push(source)
    })
  }
  stop() { this.sources.forEach(s => { s.onended = null; s.stop(); s.disconnect() }); this.sources = [] }

  /** Peak absolute sample in the analyser's current window. Reuses one buffer; meters call this every frame. */
  peak(meter: AnalyserNode) {
    if (this.samples.length !== meter.fftSize) this.samples = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(this.samples)
    let max = 0
    for (const s of this.samples) { const a = Math.abs(s); if (a > max) max = a }
    return max
  }
  /**
   * A short, quiet two-note chime straight to the speakers (not through the mix),
   * used to mark a completed objective.
   */
  chime(volumeDb = -26) {
    const c = this.context, t = c.currentTime + 0.01
    ;[880, 1318.5].forEach((freq, i) => {
      const osc = c.createOscillator(), env = c.createGain()
      osc.frequency.value = freq
      const start = t + i * 0.09
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(amplitude(volumeDb), start + 0.01)
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
      osc.connect(env); env.connect(c.destination)
      osc.start(start); osc.stop(start + 0.5)
    })
  }
  dispose() { this.stop(); void this.context.close() }
}
