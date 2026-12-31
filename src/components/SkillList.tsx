import { useI18n } from '../i18n/context'
import { hasTag } from '../lib/cv'
import type { SkillCategory } from '../types/cv'

interface SkillListProps {
  categories: SkillCategory[]
  /** Skills whose name is also a technology tag become clickable filters. */
  filterableTags?: string[]
  activeTag?: string | null
  onTagSelect?: (tag: string) => void
}

export function LevelDots({ level }: { level: number }) {
  const { t } = useI18n()
  return (
    <span className="flex gap-0.5" role="img" aria-label={t.level(level)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`size-2 rounded-full ${i <= level ? 'bg-teal-600' : 'bg-slate-200'}`}
        />
      ))}
    </span>
  )
}

export function SkillList({ categories, filterableTags = [], activeTag = null, onTagSelect }: SkillListProps) {
  const { t, l } = useI18n()

  return (
    <div className="space-y-5">
      {categories.map((cat) => (
        <div key={cat.id} className="break-inside-avoid">
          <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{l(cat.name)}</h3>
          <ul className="space-y-1.5">
            {cat.skills.map((s) => {
              const filterable = onTagSelect && hasTag(filterableTags, s.name)
              const active = hasTag([s.name], activeTag)
              return (
                <li key={s.name} className="flex items-center justify-between gap-3 text-sm">
                  {filterable ? (
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => onTagSelect(s.name)}
                      className={`cursor-pointer text-left font-medium underline-offset-2 hover:underline print:text-slate-800 print:no-underline ${
                        active ? 'text-teal-700 underline' : 'text-slate-800'
                      }`}
                    >
                      {s.name}
                    </button>
                  ) : (
                    <span className="font-medium text-slate-800">{s.name}</span>
                  )}
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-xs tabular-nums text-slate-500">{t.years(s.years)}</span>
                    <LevelDots level={s.level} />
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
