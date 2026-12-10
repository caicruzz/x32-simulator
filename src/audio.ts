export const amplitude = (db: number) => db <= -60 ? 0 : 10 ** (db / 20)
export class Mixer {
  context = new AudioContext()
  master = this.context.createGain()
  splitter = this.context.createChannelSplitter(2)
  output = [this.context.createAnalyser(), this.context.createAnalyser()]
  channels = Array.from({length:4}, () => {
    const input = this.context.createGain(), meter = this.context.createAnalyser(), fader = this.context.createGain()
    input.connect(meter); meter.connect(fader); fader.connect(this.master)
    meter.fftSize = 1024
    return {input, meter, fader, buffer: null as AudioBuffer | null}
  })
  sources: AudioBufferSourceNode[] = []
  constructor() {
    this.master.channelCount = 2; this.master.channelCountMode = 'explicit'
    this.master.connect(this.context.destination); this.master.connect(this.splitter)
    this.output.forEach((meter,i)=>{meter.fftSize=1024; this.splitter.connect(meter,i)})
  }
  async load(index:number, file:File) {
    const buffer = await this.context.decodeAudioData(await file.arrayBuffer())
    this.channels[index]!.buffer = buffer
    return buffer.duration
  }
  setGain(index:number, db:number) {this.channels[index]!.input.gain.setTargetAtTime(amplitude(db),this.context.currentTime,0.015)}
  setFader(index:number, db:number) {this.channels[index]!.fader.gain.setTargetAtTime(amplitude(db),this.context.currentTime,0.015)}
  setMaster(db:number) {this.master.gain.setTargetAtTime(amplitude(db),this.context.currentTime,0.015)}
  async start(onEnd:()=>void) {
    await this.context.resume(); this.stop()
    const end = Math.max(...this.channels.map(c=>c.buffer?.duration ?? 0))
    const when = this.context.currentTime + .08
    this.channels.forEach(c=>{
      if(!c.buffer)return
      const source = this.context.createBufferSource(); source.buffer=c.buffer; source.connect(c.input)
      if(c.buffer.duration===end) source.onended=onEnd
      source.start(when); this.sources.push(source)
    })
  }
  stop() {this.sources.forEach(s=>{s.onended=null;s.stop();s.disconnect()});this.sources=[]}
  private samples = new Float32Array(1024)
  /** Peak absolute sample in the analyser's current window. Reuses one buffer; meters call this every frame. */
  peak(meter:AnalyserNode) {
    if (this.samples.length !== meter.fftSize) this.samples = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(this.samples)
    let max = 0
    for (const s of this.samples) { const a = Math.abs(s); if (a > max) max = a }
    return max
  }
  dispose() {this.stop();void this.context.close()}
}
