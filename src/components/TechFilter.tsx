import { Filter, X } from 'lucide-react'
import { useI18n } from '../i18n/context'
import { hasTag, type TagCount } from '../lib/cv'
import { TagChip } from './TagChip'

interface TechFilterProps {
  tags: TagCount[]
  activeTag: string | null
  onSelect: (tag: string) => void
  onClear: () => void
  summary: string | null
}

export function TechFilter({ tags, activeTag, onSelect, onClear, summary }: TechFilterProps) {
  const { t } = useI18n()

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-md print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Filter className="size-4 text-teal-700" aria-hidden="true" />
          {t.filter.title}
        </h2>
        {activeTag && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="size-3.5" aria-hidden="true" />
            {t.filter.clear}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500" aria-live="polite">
        {summary ?? t.filter.hint}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tags.map(({ tag, count }) => (
          <TagChip key={tag} tag={tag} count={count} active={hasTag([tag], activeTag)} onSelect={onSelect} />
        ))}
      </div>
    </div>
  )
}
