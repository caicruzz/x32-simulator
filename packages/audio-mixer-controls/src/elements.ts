import { defineCustomElement } from 'vue'
import ConsoleFader from './ConsoleFader.vue'
import ConsoleKnob from './ConsoleKnob.vue'
import ConsoleButton from './ConsoleButton.vue'
import SignalLed from './SignalLed.vue'
import LevelMeter from './LevelMeter.vue'
import ScribbleStrip from './ScribbleStrip.vue'
import { genericSkin, skinCss } from './skin'

export * from './taper'
export * from './skin'
export * from './meterMath'

/** Custom element constructors, for frameworks other than Vue or plain HTML. */
export const MixerFader = defineCustomElement(ConsoleFader)
export const MixerKnob = defineCustomElement(ConsoleKnob)
export const MixerButton = defineCustomElement(ConsoleButton)
export const MixerLed = defineCustomElement(SignalLed)
export const MixerMeter = defineCustomElement(LevelMeter)
export const MixerScribble = defineCustomElement(ScribbleStrip)

const elements = {
  fader: MixerFader, knob: MixerKnob, button: MixerButton,
  led: MixerLed, meter: MixerMeter, scribble: MixerScribble,
} as const

/**
 * Register every control as `<prefix-fader>`, `<prefix-knob>`, `<prefix-button>`,
 * `<prefix-led>`, `<prefix-meter>` and `<prefix-scribble>`, and apply the generic
 * skin to them. Override tokens with `skinCss(skin, 'amc-fader, amc-knob, …')`
 * or plain CSS on the elements. Safe to call more than once.
 */
export function defineAudioMixerElements(prefix = 'amc') {
  const tags = Object.keys(elements).map(k => `${prefix}-${k}`)
  // Insert the default skin before defining the elements, so controls read their colours on first mount.
  const id = `${prefix}-default-skin`
  if (!document.getElementById(id)) {
    const style = document.createElement('style')
    style.id = id
    // :where() keeps specificity at zero so any user rule on the elements wins.
    style.textContent = skinCss(genericSkin, `:where(${tags.join(',')})`) + `:where(${tags.join(',')}){display:inline-block}`
    document.head.prepend(style)
  }
  for (const [key, ctor] of Object.entries(elements)) {
    const tag = `${prefix}-${key}`
    if (!customElements.get(tag)) customElements.define(tag, ctor)
  }
  return tags
}
