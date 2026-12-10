import { createI18n } from 'vue-i18n'
import en, { type Messages } from './locales/en'
import es from './locales/es'

/** Supported languages, in switcher order. Add a locale file and an entry here to add a language. */
export const LOCALES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'es', label: 'ES', name: 'Español' },
] as const
export type Locale = (typeof LOCALES)[number]['code']

export const LOCALE_KEY = 'first-mix:locale'
const isLocale = (v: unknown): v is Locale => LOCALES.some(l => l.code === v)

/**
 * Pick the starting language: `?lang=` (for shared links, not saved), then the player's saved
 * choice, then the first supported browser language, then English.
 */
export function detectLocale(opts: { search?: string; stored?: string | null; languages?: readonly string[] } = {}): Locale {
  const fromUrl = new URLSearchParams(opts.search ?? '').get('lang')?.toLowerCase()
  if (isLocale(fromUrl)) return fromUrl
  if (isLocale(opts.stored)) return opts.stored
  for (const lang of opts.languages ?? []) {
    const base = lang.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return 'en'
}

function readStored() { try { return globalThis.localStorage?.getItem(LOCALE_KEY) ?? null } catch { return null } }

const initial = detectLocale({
  search: globalThis.location?.search,
  stored: readStored(),
  languages: globalThis.navigator?.languages ?? [],
})

export const i18n = createI18n<[Messages], Locale, false>({
  legacy: false,
  locale: initial,
  fallbackLocale: 'en',
  messages: { en, es },
})
if (typeof document !== 'undefined') document.documentElement.lang = initial

/** Switch language and remember the choice. */
export function setLocale(code: Locale) {
  i18n.global.locale.value = code
  if (typeof document !== 'undefined') document.documentElement.lang = code
  try { globalThis.localStorage?.setItem(LOCALE_KEY, code) } catch { /* private mode: choice just isn't kept */ }
}

export type { Messages }
