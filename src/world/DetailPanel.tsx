import { Award, GraduationCap, X } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CertificationList, EducationList } from '../components/EducationList'
import { ExperienceCard } from '../components/ExperienceCard'
import { ProfileHeader } from '../components/ProfileHeader'
import { ProjectCard } from '../components/ProjectCard'
import { Section } from '../components/Section'
import { SkillList } from '../components/SkillList'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import type { InteractTarget } from './engine/types'
import { roomColor, roomOf, targetTitle } from './targets'

function PanelBody({ target }: { target: InteractTarget }) {
  const { t, l } = useI18n()
  switch (target.kind) {
    case 'about':
      return (
        <div className="space-y-6">
          <ProfileHeader profile={cv.profile} />
          <p className="leading-relaxed text-slate-700">{l(cv.profile.bio)}</p>
          <Section id="panel-education" title={t.sections.education} icon={GraduationCap}>
            <EducationList items={cv.education} />
          </Section>
          <Section id="panel-certifications" title={t.sections.certifications} icon={Award}>
            <CertificationList items={cv.certifications} />
          </Section>
        </div>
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
  }
}

interface DetailPanelProps {
  target: InteractTarget
  onClose: () => void
}

/** Side panel rendered over the canvas with the full CV entry behind a world object. */
export function DetailPanel({ target, onClose }: DetailPanelProps) {
  const { t, l } = useI18n()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const room = roomOf(target)

  useEffect(() => {
    closeRef.current?.focus()
  }, [target])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Keep keyboard focus inside the dialog while it is open.
  const trapFocus = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !dialogRef.current) return
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="absolute inset-0 z-30 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-slate-950/45 motion-reduce:animate-none"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="world-panel-title"
        onKeyDown={trapFocus}
        className="relative flex h-full w-full max-w-lg animate-slide-in flex-col bg-slate-50 shadow-2xl motion-reduce:animate-none"
      >
        <header
          className="flex items-start justify-between gap-3 border-b-4 bg-white px-5 py-4"
          style={{ borderColor: roomColor(room) }}
        >
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: roomColor(room) }} aria-hidden="true" />
              {t.world.rooms[room]}
            </p>
            <h2 id="world-panel-title" className="mt-1 truncate text-xl font-bold text-slate-900">
              {target.kind === 'about' ? t.sections.about : targetTitle(cv, target, l)}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.world.close}
            className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">
          <PanelBody target={target} />
        </div>
      </div>
    </div>
  )
}
