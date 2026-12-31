import { Award, ChevronLeft, ChevronRight, ExternalLink, FolderGit2, GraduationCap, Mail, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { ClientCard } from '../components/ClientCard'
import { CertificationList, EducationList } from '../components/EducationList'
import { ExperienceCard } from '../components/ExperienceCard'
import { ProfileHeader } from '../components/ProfileHeader'
import { ProjectCard } from '../components/ProjectCard'
import { Section } from '../components/Section'
import { SkillList } from '../components/SkillList'
import { SocialIcon } from '../components/SocialIcon'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import type { InteractTarget } from './engine/types'
import { roomColor, roomOf, targetTitle } from './targets'

/** Same content as the in-world board, as HTML for screen readers. */
function AccessibleDetails({ target }: { target: InteractTarget }) {
  const { t, l } = useI18n()
  switch (target.kind) {
    case 'about':
      return (
        <>
          <ProfileHeader profile={cv.profile} />
          <p>{l(cv.profile.bio)}</p>
          <Section id="sr-education" title={t.sections.education} icon={GraduationCap}>
            <EducationList items={cv.education} />
          </Section>
          <Section id="sr-certifications" title={t.sections.certifications} icon={Award}>
            <CertificationList items={cv.certifications} />
          </Section>
        </>
      )
    case 'experience': {
      const exp = cv.experiences.find((e) => e.id === target.id)
      return exp ? <ExperienceCard experience={exp} /> : null
    }
    case 'skills': {
      const cat = cv.skills.find((s) => s.id === target.id)
      return cat ? <SkillList categories={[cat]} /> : null
    }
    case 'project': {
      const project = cv.projects.find((p) => p.id === target.id)
      return project ? <ProjectCard project={project} /> : null
    }
    case 'client': {
      const client = cv.clients.find((c) => c.id === target.id)
      return client ? <ClientCard client={client} /> : null
    }
  }
}

interface LinkItem {
  href: string
  label: string
  icon: ReactNode
}

function useTargetLinks(target: InteractTarget): LinkItem[] {
  const { t } = useI18n()
  const icon = (Icon: LucideIcon) => <Icon className="size-4" aria-hidden="true" />
  switch (target.kind) {
    case 'about':
      return [
        { href: `mailto:${cv.profile.email}`, label: cv.profile.email, icon: icon(Mail) },
        ...cv.profile.socials.map((s) => ({
          href: s.url,
          label: s.label,
          icon: <SocialIcon kind={s.kind} className="size-4" />,
        })),
      ]
    case 'project': {
      const p = cv.projects.find((x) => x.id === target.id)
      const items: LinkItem[] = []
      if (p?.repoUrl) items.push({ href: p.repoUrl, label: t.links.repo, icon: icon(FolderGit2) })
      if (p?.demoUrl) items.push({ href: p.demoUrl, label: t.links.demo, icon: icon(ExternalLink) })
      return items
    }
    case 'client': {
      const c = cv.clients.find((x) => x.id === target.id)
      return c?.url ? [{ href: c.url, label: t.links.website, icon: icon(ExternalLink) }] : []
    }
    default:
      return []
  }
}

interface InspectBarProps {
  target: InteractTarget
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}

/** Slim control bar shown while the camera is zoomed onto an in-world board. */
export function InspectBar({ target, onClose, onPrev, onNext }: InspectBarProps) {
  const { t, l } = useI18n()
  const closeRef = useRef<HTMLButtonElement>(null)
  const room = roomOf(target)
  const links = useTargetLinks(target)

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
  }, [target])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && onPrev) onPrev()
      else if (e.key === 'ArrowRight' && onNext) onNext()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onPrev, onNext])

  const navButton =
    'flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-teal-300'

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="inspect-title"
      className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center"
    >
      <div className="pointer-events-auto flex max-w-full animate-fade-in items-center gap-1 rounded-2xl bg-slate-900/90 p-1.5 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur motion-reduce:animate-none">
        <button type="button" onClick={onPrev} disabled={!onPrev} aria-label={t.world.previous} className={navButton}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 px-2">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            <span className="size-2 rounded-full" style={{ backgroundColor: roomColor(room) }} aria-hidden="true" />
            {t.world.rooms[room]}
          </p>
          <h2 id="inspect-title" className="truncate text-sm font-bold sm:text-base">
            {targetTitle(cv, target, l)}
          </h2>
          <p className="hidden text-[11px] text-slate-400 md:block">{t.world.inspectHint}</p>
        </div>

        <button type="button" onClick={onNext} disabled={!onNext} aria-label={t.world.next} className={navButton}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>

        {links.length > 0 && (
          <ul className="flex items-center gap-1 border-l border-white/10 pl-1.5">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  title={link.label}
                  aria-label={link.label}
                  className="flex size-10 items-center justify-center rounded-xl text-teal-300 hover:bg-white/10"
                >
                  {link.icon}
                </a>
              </li>
            ))}
          </ul>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="ml-1 inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-slate-900 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-300"
        >
          <X className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">{t.world.close}</span>
        </button>
      </div>

      <div className="sr-only" aria-live="polite">
        <AccessibleDetails target={target} />
      </div>
    </div>
  )
}
