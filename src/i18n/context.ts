import { createContext, useContext } from 'react'
import type { Locale, LocalizedList, LocalizedString } from '../types/cv'
import type { UIStrings } from './ui'

export interface I18n {
  locale: Locale
  setLocale: (locale: Locale) => void
  /** Interface strings for the current locale. */
  t: UIStrings
  /** Picks the current-locale value of a localized CV field. */
  l: {
    (value: LocalizedString): string
    (value: LocalizedList): string[]
  }
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <LocaleProvider>')
  return ctx
}
