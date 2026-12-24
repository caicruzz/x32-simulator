import { useI18n } from 'vue-i18n'
import type { ChannelState } from '../console/state'
import type { Level, Objective, Stage } from './types'

type T = (key: string, params?: Record<string, unknown>) => string
type Te = (key: string) => boolean

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Translated channel name for a stem, falling back to the name the channel was created with. */
export function channelName(t: T, te: Te, c: Pick<ChannelState, 'name' | 'stem'>) {
  return c.stem && te(`sources.${c.stem}.name`) ? t(`sources.${c.stem}.name`) : c.name
}

/** Resolves an objective's text in the current language. */
export function objectiveText(t: T, o: Objective) {
  const p: Record<string, unknown> = {}
  if (o.vars) {
    const the = t(`sources.${o.vars.source}.the`)
    Object.assign(p, { n: o.vars.n, name: t(`sources.${o.vars.source}.name`), the, The: cap(the), of: t(`sources.${o.vars.source}.of`) })
  }
  const k = (f: string) => t(`${o.msg}.${f}`, p)
  return {
    title: k('title'), why: k('why'), learned: k('learned'), hint: k('hint'),
    steps: (o.steps ?? []).map(s => ({ id: s.id, text: k(`steps.${s.id}`) })),
    quiz: o.quiz && {
      question: k('question'),
      explain: k('explain'),
      options: o.quiz.options.map(id => ({ id, text: k(`options.${id}`) })),
    },
  }
}

/** Splits step text into plain runs and printed console labels (written `[[LABEL]]`). */
export const stepParts = (text: string) =>
  text.split(/\[\[(.+?)\]\]/).map((t, i) => ({ text: t, label: i % 2 === 1 })).filter(p => p.text)
/** Step text without label markup, e.g. for screen readers or a callout. */
export const plainStep = (text: string) => text.replace(/\[\[(.+?)\]\]/g, '$1')

export const stageText = (t: T, s: Stage) => ({ title: t(`${s.msg}.title`), intro: t(`${s.msg}.intro`) })

export const levelText = (t: T, l: Level) => ({
  title: t(`${l.msg}.title`),
  summary: t(`${l.msg}.summary`),
  terms: l.terms.map(id => ({ id, term: t(`${l.msg}.terms.${id}.term`), meaning: t(`${l.msg}.terms.${id}.meaning`) })),
})

/** Game text helpers bound to the component's translator, reactive to language changes. */
export function useGameText() {
  const { t: rawT, te: rawTe } = useI18n()
  const t = rawT as unknown as T
  const te = rawTe as unknown as Te
  return {
    t,
    channelName: (c: Pick<ChannelState, 'name' | 'stem'>) => channelName(t, te, c),
    objectiveText: (o: Objective) => objectiveText(t, o),
    stageText: (s: Stage) => stageText(t, s),
    levelText: (l: Level) => levelText(t, l),
  }
}
