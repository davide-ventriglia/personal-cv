import { Box, FileText, Printer } from 'lucide-react'
import { useI18n } from '../i18n/context'
import { LOCALES } from '../types/cv'

export type ViewMode = 'classic' | 'world'

interface NavbarProps {
  name: string
  view: ViewMode
  onViewChange: (view: ViewMode) => void
}

export function Navbar({ name, view, onViewChange }: NavbarProps) {
  const { t, locale, setLocale } = useI18n()
  const modes = [
    { id: 'classic' as const, label: t.nav.classic, Icon: FileText },
    { id: 'world' as const, label: t.nav.world, Icon: Box },
  ]
  const canPrint = view === 'classic'

  return (
    <nav className="sticky top-0 z-40 h-16 border-b border-slate-800 bg-slate-900 text-white print:hidden">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-3 sm:px-6">
        <span className="hidden truncate font-semibold tracking-tight md:block">{name}</span>

        <div role="radiogroup" aria-label={t.nav.viewMode} className="flex rounded-lg bg-slate-800 p-1">
          {modes.map(({ id, label, Icon }) => {
            const active = view === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onViewChange(id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-400 ${
                  active ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className="max-[440px]:sr-only">{label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div role="group" aria-label={t.nav.language} className="flex rounded-lg border border-slate-700 p-0.5">
            {LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                aria-pressed={locale === loc}
                onClick={() => setLocale(loc)}
                className={`cursor-pointer rounded-md px-2 py-1 text-xs font-bold uppercase ${
                  locale === loc ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!canPrint}
            title={canPrint ? t.nav.print : t.nav.printDisabled}
            aria-label={t.nav.print}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-600 px-3 py-1.5 text-sm font-semibold hover:border-teal-400 hover:text-teal-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-600 disabled:hover:text-white"
          >
            <Printer className="size-4" aria-hidden="true" />
            <span className="hidden lg:inline">{t.nav.print}</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
