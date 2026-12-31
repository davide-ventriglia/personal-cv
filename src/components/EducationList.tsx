import { Award, GraduationCap } from 'lucide-react'
import { useI18n } from '../i18n/context'
import { formatPeriod, formatYearMonth } from '../lib/cv'
import type { Certification, Education } from '../types/cv'

export function EducationList({ items }: { items: Education[] }) {
  const { t, l, locale } = useI18n()
  return (
    <ul className="space-y-4">
      {items.map((ed) => (
        <li key={ed.id} className="flex gap-3 break-inside-avoid">
          <GraduationCap className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">{l(ed.degree)}</p>
            <p className="text-sm text-slate-700">{ed.institution}</p>
            <p className="text-xs tabular-nums text-slate-500">{formatPeriod(ed.period, locale, t.present)}</p>
            {ed.description && <p className="mt-1 text-sm text-slate-600">{l(ed.description)}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function CertificationList({ items }: { items: Certification[] }) {
  const { t, locale } = useI18n()
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.id} className="flex gap-3 break-inside-avoid">
          <Award className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {c.url ? (
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-2 hover:underline"
                  title={t.links.credential}
                >
                  {c.name}
                </a>
              ) : (
                c.name
              )}
            </p>
            <p className="text-xs text-slate-600">
              {c.issuer} · <span className="tabular-nums">{formatYearMonth(c.date, locale)}</span>
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
