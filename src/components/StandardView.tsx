import { Award, Briefcase, FolderGit2, GraduationCap, Handshake, User, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import { collectTags, hasTag, normalizeTag, sortClientsDesc, sortExperiencesDesc } from '../lib/cv'
import { ClientCard } from './ClientCard'
import { CertificationList, EducationList } from './EducationList'
import { ExperienceCard } from './ExperienceCard'
import { ProfileHeader } from './ProfileHeader'
import { ProjectCard } from './ProjectCard'
import { Section } from './Section'
import { SkillList } from './SkillList'
import { TechFilter } from './TechFilter'

export default function StandardView() {
  const { t, l } = useI18n()
  const [activeTag, setActiveTag] = useState<string | null>(null)

  const tags = useMemo(() => collectTags(cv), [])
  const tagNames = useMemo(() => tags.map((x) => x.tag), [tags])
  const experiences = useMemo(() => sortExperiencesDesc(cv.experiences), [])
  const projects = useMemo(() => [...cv.projects].sort((a, b) => b.year - a.year), [])
  const clients = useMemo(() => sortClientsDesc(cv.clients), [])

  const toggleTag = (tag: string) =>
    setActiveTag((cur) => (cur && normalizeTag(cur) === normalizeTag(tag) ? null : tag))

  const summary = activeTag
    ? t.filter.result(
        activeTag,
        experiences.filter((e) => hasTag(e.tags, activeTag)).length,
        projects.filter((p) => hasTag(p.stack, activeTag)).length,
        clients.filter((c) => hasTag(c.tags, activeTag)).length,
      )
    : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10 print:max-w-none print:p-0">
      <ProfileHeader profile={cv.profile} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] print:mt-5 print:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] print:gap-6">
        <main className="min-w-0 space-y-8 print:space-y-5">
          <Section id="about" title={t.sections.about} icon={User}>
            <p className="text-base leading-relaxed text-slate-700">{l(cv.profile.bio)}</p>
          </Section>

          <div className="lg:sticky lg:top-18 lg:z-10">
            <TechFilter
              tags={tags}
              activeTag={activeTag}
              onSelect={toggleTag}
              onClear={() => setActiveTag(null)}
              summary={summary}
            />
          </div>

          <Section id="experience" title={t.sections.experience} icon={Briefcase}>
            <div className="space-y-4 print:space-y-0">
              {experiences.map((e) => (
                <ExperienceCard key={e.id} experience={e} activeTag={activeTag} onTagSelect={toggleTag} />
              ))}
            </div>
          </Section>

          <Section id="projects" title={t.sections.projects} icon={FolderGit2}>
            <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-1 print:gap-0">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} activeTag={activeTag} onTagSelect={toggleTag} />
              ))}
            </div>
          </Section>

          {clients.length > 0 && (
            <Section id="clients" title={t.sections.clients} icon={Handshake}>
              <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-1 print:gap-0">
                {clients.map((c) => (
                  <ClientCard key={c.id} client={c} activeTag={activeTag} onTagSelect={toggleTag} />
                ))}
              </div>
            </Section>
          )}
        </main>

        <aside className="min-w-0 space-y-8 print:space-y-5">
          <Section id="skills" title={t.sections.skills} icon={Wrench}>
            <SkillList
              categories={cv.skills}
              filterableTags={tagNames}
              activeTag={activeTag}
              onTagSelect={toggleTag}
            />
          </Section>
          <Section id="education" title={t.sections.education} icon={GraduationCap}>
            <EducationList items={cv.education} />
          </Section>
          <Section id="certifications" title={t.sections.certifications} icon={Award}>
            <CertificationList items={cv.certifications} />
          </Section>
        </aside>
      </div>
    </div>
  )
}
