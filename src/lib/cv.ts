import type { Client, CVData, Experience, Locale, Period } from '../types/cv'

const intlLocale: Record<Locale, string> = { it: 'it-IT', en: 'en-GB' }

export function formatYearMonth(ym: string, locale: Locale): string {
  const [year, month] = ym.split('-').map(Number)
  return new Intl.DateTimeFormat(intlLocale[locale], { month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, 1),
  )
}

export function formatPeriod(period: Period, locale: Locale, presentLabel: string): string {
  const end = period.end ? formatYearMonth(period.end, locale) : presentLabel
  return `${formatYearMonth(period.start, locale)} – ${end}`
}

/** Most recent first. `YYYY-MM` strings sort lexicographically. */
export function sortExperiencesDesc(experiences: Experience[]): Experience[] {
  return [...experiences].sort((a, b) => b.period.start.localeCompare(a.period.start))
}

export function sortExperiencesAsc(experiences: Experience[]): Experience[] {
  return [...experiences].sort((a, b) => a.period.start.localeCompare(b.period.start))
}

/** Most recent collaboration first. */
export function sortClientsDesc(clients: Client[]): Client[] {
  return [...clients].sort((a, b) => b.period.start.localeCompare(a.period.start))
}

export const normalizeTag = (tag: string) => tag.trim().toLowerCase()

export function hasTag(tags: string[], tag: string | null): boolean {
  if (!tag) return false
  const n = normalizeTag(tag)
  return tags.some((t) => normalizeTag(t) === n)
}

export interface TagCount {
  tag: string
  count: number
}

/** Every technology tag used by experiences, projects and clients, most used first. */
export function collectTags(cv: CVData): TagCount[] {
  const counts = new Map<string, TagCount>()
  const lists = [...cv.experiences.map((e) => e.tags), ...cv.projects.map((p) => p.stack), ...cv.clients.map((c) => c.tags)]
  for (const list of lists) {
    for (const tag of list) {
      const key = normalizeTag(tag)
      const entry = counts.get(key)
      if (entry) entry.count++
      else counts.set(key, { tag, count: 1 })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
