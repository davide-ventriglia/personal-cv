import { Building2, MapPin } from 'lucide-react'
import { useI18n } from '../i18n/context'
import { formatPeriod, hasTag } from '../lib/cv'
import type { Experience } from '../types/cv'
import { TagChip } from './TagChip'

interface ExperienceCardProps {
  experience: Experience
  activeTag?: string | null
  onTagSelect?: (tag: string) => void
}

export function ExperienceCard({ experience: e, activeTag = null, onTagSelect }: ExperienceCardProps) {
  const { t, l, locale } = useI18n()
  const match = hasTag(e.tags, activeTag)
  const dimmed = activeTag !== null && !match

  return (
    <article
      className={`rounded-xl border bg-white p-5 transition-all duration-200 break-inside-avoid print:transition-none print:rounded-none print:border-0 print:border-b print:border-slate-200 print:px-0 print:py-3 print:opacity-100 print:ring-0 ${
        match ? 'border-teal-600 ring-2 ring-teal-600/30' : 'border-slate-200'
      } ${dimmed ? 'opacity-40' : ''}`}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold text-slate-900">{l(e.role)}</h3>
        <p className="text-sm font-medium tabular-nums text-slate-600">
          {formatPeriod(e.period, locale, t.present)}
        </p>
      </header>
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
        <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
          <Building2 className="size-4" aria-hidden="true" />
          {e.company}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-4" aria-hidden="true" />
          {l(e.location)}
        </span>
      </p>
      <p className="mt-3 text-slate-700">{l(e.description)}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700 marker:text-teal-600">
        {l(e.highlights).map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {e.tags.map((tag) => (
          <TagChip key={tag} tag={tag} active={hasTag([tag], activeTag)} onSelect={onTagSelect} />
        ))}
      </div>
    </article>
  )
}
