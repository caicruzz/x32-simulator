import { afterEach, describe, expect, it } from 'vitest'
import { objectiveText, levelText, stageText } from '../game/text'
import { level1 } from '../game/level1'
import { detectLocale, i18n, LOCALE_KEY, LOCALES, setLocale, type Locale } from '.'
import en from './locales/en'
import es from './locales/es'

const all: Record<Locale, object> = { en, es }

/** Every leaf string in a message tree, by dotted key. */
function leaves(tree: object, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === 'string' ? [[prefix + k, v] as [string, string]] : leaves(v as object, `${prefix}${k}.`))
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]!)
/** Shared per-channel objectives may use any form of the channel name, whatever English uses. */
const CHANNEL_VARS = ['n', 'name', 'the', 'The', 'of']

describe('detectLocale', () => {
  it('prefers ?lang, then the saved choice, then the browser, then English', () => {
    expect(detectLocale({ search: '?lang=es', stored: 'en', languages: ['en-US'] })).toBe('es')
    expect(detectLocale({ stored: 'es', languages: ['en-US'] })).toBe('es')
    expect(detectLocale({ languages: ['fr-FR', 'es-MX', 'en'] })).toBe('es')
    expect(detectLocale({ languages: ['fr-FR'] })).toBe('en')
    expect(detectLocale({ search: '?lang=xx', stored: 'nope' })).toBe('en')
  })
})

describe('setLocale', () => {
  afterEach(() => setLocale('en'))
  it('switches language, saves the choice and sets <html lang>', () => {
    setLocale('es')
    expect(i18n.global.t('coach.hint')).toBe('Pista')
    expect(localStorage.getItem(LOCALE_KEY)).toBe('es')
    expect(document.documentElement.lang).toBe('es')
  })
})

describe('locale files', () => {
  const enLeaves = new Map(leaves(en))
  for (const { code } of LOCALES) {
    it(`${code}: same keys as English, nothing empty, only known placeholders`, () => {
      const l = new Map(leaves(all[code]))
      expect([...l.keys()].sort()).toEqual([...enLeaves.keys()].sort())
      for (const [k, v] of l) {
        expect(v.trim(), k).not.toBe('')
        const allowed = new Set([...placeholders(enLeaves.get(k)!), ...(k.startsWith('level1.strip.') ? CHANNEL_VARS : [])])
        for (const p of placeholders(v)) expect(allowed.has(p), `${k}: {${p}}`).toBe(true)
      }
    })

    it(`${code}: every Level 1 text resolves`, () => {
      setLocale(code)
      const t = i18n.global.t as unknown as (k: string, p?: object) => string
      const te = (k: string) => i18n.global.te(k, code)
      const resolved: string[] = []
      const l = levelText(t, level1)
      resolved.push(l.title, l.summary, ...l.terms.flatMap(x => [x.term, x.meaning]))
      for (const s of level1.stages) {
        const st = stageText(t, s); resolved.push(st.title, st.intro)
        for (const o of s.objectives) {
          for (const f of ['title', 'why', 'learned', 'hint']) expect(te(`${o.msg}.${f}`), `${o.msg}.${f}`).toBe(true)
          const ot = objectiveText(t, o)
          resolved.push(ot.title, ot.why, ot.learned, ot.hint)
          for (const st of o.steps ?? []) expect(te(`${o.msg}.steps.${st.id}`), `${o.msg}.steps.${st.id}`).toBe(true)
          for (const st of ot.steps) { resolved.push(st.text); expect(st.text.split('[[').length, st.text).toBe(st.text.split(']]').length) }
          if (ot.quiz) resolved.push(ot.quiz.question, ot.quiz.explain, ...ot.quiz.options.map(x => x.text))
        }
      }
      for (const r of resolved) { expect(r).toBeTruthy(); expect(r, r).not.toMatch(/[{}]|level1\./) }
      setLocale('en')
    })
  }

  it('fills channel names into shared objectives', () => {
    setLocale('es')
    const t = i18n.global.t as unknown as (k: string, p?: object) => string
    const band = level1.stages.find(s => s.id === 'band')!
    const fader = band.objectives.find(o => o.id === 'guitar-fader')!
    expect(objectiveText(t, fader).title).toBe('Sube el canal de la guitarra.')
    const bass = band.objectives.find(o => o.id === 'bass-ready')!
    expect(objectiveText(t, bass).learned).toBe('El bajo ya está en la mezcla.')
    expect(objectiveText(t, bass).steps[0]!.text).toBe('Presiona [[SELECT]] en el canal 3 (Bajo)')
    setLocale('en')
    expect(objectiveText(t, fader).title).toBe('Turn up the Guitar channel.')
  })
})
