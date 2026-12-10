import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ConsoleFader from './ConsoleFader.vue'
import ConsoleKnob from './ConsoleKnob.vue'
import ConsoleButton from './ConsoleButton.vue'

const lastValue = (w: { emitted: (e: string) => unknown[][] | undefined }) => w.emitted('update:modelValue')?.at(-1)?.[0]

describe('ConsoleFader', () => {
  const make = (modelValue = -12) => mount(ConsoleFader, { props: { modelValue, label: 'Vocal fader', min: -60, max: 6, defaultValue: 0, step: 1 } })

  it('exposes slider semantics with a readable value', () => {
    const el = make().get('[role=slider]')
    expect(el.attributes('aria-label')).toBe('Vocal fader')
    expect(el.attributes('aria-valuenow')).toBe('-12')
    expect(el.attributes('aria-valuetext')).toBe('−12 dB')
    expect(make(-60).get('[role=slider]').attributes('aria-valuetext')).toBe('−∞ dB')
  })
  it('steps, jumps and clamps with the keyboard', async () => {
    const w = make()
    await w.trigger('keydown', { key: 'ArrowUp' }); expect(lastValue(w)).toBe(-11)
    await w.trigger('keydown', { key: 'PageDown' }); expect(lastValue(w)).toBe(-22)
    await w.trigger('keydown', { key: 'End' }); expect(lastValue(w)).toBe(6)
    await w.trigger('keydown', { key: 'Home' }); expect(lastValue(w)).toBe(-60)
    const top = make(6)
    await top.trigger('keydown', { key: 'ArrowUp' }); expect(top.emitted('update:modelValue')).toBeUndefined()
  })
  it('resets to its default on double-click', async () => {
    const w = make()
    await w.trigger('dblclick'); expect(lastValue(w)).toBe(0)
  })
  it('ignores input when disabled', async () => {
    const w = mount(ConsoleFader, { props: { modelValue: -12, label: 'f', disabled: true } })
    await w.trigger('keydown', { key: 'ArrowUp' }); await w.trigger('dblclick')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.attributes('tabindex')).toBe('-1')
  })
  it('places the cap by taper position', () => {
    const cap = make(-27).get('.cc-fader-cap')
    expect(cap.attributes('style')).toContain('bottom: 50%')
  })
  it('emits interaction events around keyboard changes', async () => {
    const w = make()
    await w.trigger('keydown', { key: 'ArrowDown' })
    expect(w.emitted('interaction-start')).toHaveLength(1)
    expect(w.emitted('interaction-end')).toHaveLength(1)
  })
})

describe('ConsoleKnob', () => {
  it('uses the same behavior as the fader', async () => {
    const w = mount(ConsoleKnob, { props: { modelValue: 0, label: 'Gain', min: -24, max: 24, defaultValue: 0, step: 1 } })
    await w.trigger('keydown', { key: 'ArrowRight' }); expect(lastValue(w)).toBe(1)
    await w.trigger('keydown', { key: 'Home' }); expect(lastValue(w)).toBe(-24)
  })
  it('draws no value arc for a centred bipolar knob', () => {
    const w = mount(ConsoleKnob, { props: { modelValue: 0, label: 'Pan', min: -100, max: 100, bipolar: true } })
    expect(w.find('.cc-knob-value').exists()).toBe(false)
  })
})

describe('ConsoleButton', () => {
  it('latches on click', async () => {
    const w = mount(ConsoleButton, { props: { modelValue: false, label: 'LR' } })
    const b = w.get('button')
    expect(b.attributes('role')).toBe('switch')
    expect(b.text()).toBe('LR')
    await b.trigger('click'); expect(lastValue(w)).toBe(true)
  })
  it('is on only while held in momentary mode', async () => {
    const w = mount(ConsoleButton, { props: { modelValue: false, label: 'Talk', mode: 'momentary' } })
    await w.get('button').trigger('pointerdown'); expect(lastValue(w)).toBe(true)
    await w.setProps({ modelValue: true })
    await w.get('button').trigger('pointerup'); expect(lastValue(w)).toBe(false)
  })
  it('prints the label on the panel and keeps it as the accessible name', () => {
    const w = mount(ConsoleButton, { props: { modelValue: false, label: 'MUTE', printed: true } })
    expect(w.get('button').attributes('aria-label')).toBe('MUTE')
    expect(w.get('button').text()).toBe('')
    expect(w.get('.cc-button-print').text()).toBe('MUTE')
  })
})
