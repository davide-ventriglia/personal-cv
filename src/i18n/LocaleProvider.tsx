import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LOCALES, type Locale, type LocalizedList, type LocalizedString } from '../types/cv'
import { I18nContext, type I18n } from './context'
import { ui } from './ui'

const STORAGE_KEY = 'cv-locale'

function initialLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored && (LOCALES as readonly string[]).includes(stored)) return stored as Locale
  return navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    localStorage.setItem(STORAGE_KEY, next)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo<I18n>(() => {
    function l(v: LocalizedString): string
    function l(v: LocalizedList): string[]
    function l(v: LocalizedString | LocalizedList) {
      return v[locale]
    }
    return { locale, setLocale, t: ui[locale], l }
  }, [locale, setLocale])

  return <I18nContext value={value}>{children}</I18nContext>
}
