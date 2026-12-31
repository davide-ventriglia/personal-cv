import { ExternalLink, FolderGit2 } from 'lucide-react'
import { useI18n } from '../i18n/context'
import { hasTag } from '../lib/cv'
import type { Project } from '../types/cv'
import { TagChip } from './TagChip'

interface ProjectCardProps {
  project: Project
  activeTag?: string | null
  onTagSelect?: (tag: string) => void
}

const stripProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '')

export function ProjectCard({ project: p, activeTag = null, onTagSelect }: ProjectCardProps) {
  const { t, l } = useI18n()
  const match = hasTag(p.stack, activeTag)
  const dimmed = activeTag !== null && !match
  const links = [
    p.repoUrl && { url: p.repoUrl, label: t.links.repo, Icon: FolderGit2 },
    p.demoUrl && { url: p.demoUrl, label: t.links.demo, Icon: ExternalLink },
  ].filter((x) => !!x)

  return (
    <article
      className={`flex flex-col rounded-xl border bg-white p-5 transition-all duration-200 break-inside-avoid print:transition-none print:rounded-none print:border-0 print:border-b print:border-slate-200 print:px-0 print:py-3 print:opacity-100 print:ring-0 ${
        match ? 'border-teal-600 ring-2 ring-teal-600/30' : 'border-slate-200'
      } ${dimmed ? 'opacity-40' : ''}`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">{p.title}</h3>
        <span className="text-sm font-medium tabular-nums text-slate-600">{p.year}</span>
      </header>
      <p className="mt-2 flex-1 text-slate-700">{l(p.description)}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.stack.map((tag) => (
          <TagChip key={tag} tag={tag} active={hasTag([tag], activeTag)} onSelect={onTagSelect} />
        ))}
      </div>
      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {links.map(({ url, label, Icon }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-teal-800 underline-offset-2 hover:underline"
            >
              <Icon className="size-4 print:hidden" aria-hidden="true" />
              <span className="print:hidden">{label}</span>
              <span className="hidden print:inline">{stripProtocol(url)}</span>
            </a>
          ))}
        </div>
      )}
    </article>
  )
}
