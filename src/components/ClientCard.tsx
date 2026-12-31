import { Building2, ExternalLink } from 'lucide-react'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import { formatPeriod, hasTag } from '../lib/cv'
import type { Client } from '../types/cv'
import { TagChip } from './TagChip'

interface ClientCardProps {
  client: Client
  activeTag?: string | null
  onTagSelect?: (tag: string) => void
}

const stripProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '')

export function ClientCard({ client: c, activeTag = null, onTagSelect }: ClientCardProps) {
  const { t, l, locale } = useI18n()
  const match = hasTag(c.tags, activeTag)
  const dimmed = activeTag !== null && !match
  const via = c.experienceId ? cv.experiences.find((e) => e.id === c.experienceId)?.company : undefined

  return (
    <article
      className={`flex flex-col rounded-xl border bg-white p-5 transition-all duration-200 break-inside-avoid print:rounded-none print:border-0 print:border-b print:border-slate-200 print:px-0 print:py-3 print:opacity-100 print:ring-0 print:transition-none ${
        match ? 'border-teal-600 ring-2 ring-teal-600/30' : 'border-slate-200'
      } ${dimmed ? 'opacity-40' : ''}`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">{c.name}</h3>
        <span className="shrink-0 text-sm font-medium tabular-nums text-slate-600">
          {formatPeriod(c.period, locale, t.present)}
        </span>
      </header>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
        <span className="font-medium text-teal-800">{l(c.industry)}</span>
        {via && (
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-4" aria-hidden="true" />
            {t.via(via)}
          </span>
        )}
      </p>
      <p className="mt-2 flex-1 text-slate-700">{l(c.description)}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {c.tags.map((tag) => (
          <TagChip key={tag} tag={tag} active={hasTag([tag], activeTag)} onSelect={onTagSelect} />
        ))}
      </div>
      {c.url && (
        <a
          href={c.url}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 underline-offset-2 hover:underline"
        >
          <ExternalLink className="size-4 print:hidden" aria-hidden="true" />
          <span className="print:hidden">{t.links.website}</span>
          <span className="hidden print:inline">{stripProtocol(c.url)}</span>
        </a>
      )}
    </article>
  )
}
