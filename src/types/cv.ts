export const LOCALES = ['it', 'en'] as const
export type Locale = (typeof LOCALES)[number]

/** Text translated in every supported locale. */
export type LocalizedString = Record<Locale, string>
export type LocalizedList = Record<Locale, string[]>

export const SOCIAL_KINDS = ['github', 'linkedin', 'website', 'x', 'other'] as const
export type SocialKind = (typeof SOCIAL_KINDS)[number]

export interface SocialLink {
  kind: SocialKind
  label: string
  url: string
}

export interface Profile {
  name: string
  role: LocalizedString
  bio: LocalizedString
  location: LocalizedString
  email: string
  socials: SocialLink[]
}

/** Dates use the `YYYY-MM` format; `end: null` means "present". */
export interface Period {
  start: string
  end: string | null
}

export interface Experience {
  id: string
  company: string
  role: LocalizedString
  location: LocalizedString
  period: Period
  description: LocalizedString
  highlights: LocalizedList
  tags: string[]
}

export type SkillLevel = 1 | 2 | 3 | 4 | 5

export interface Skill {
  name: string
  level: SkillLevel
  years: number
}

export interface SkillCategory {
  id: string
  name: LocalizedString
  skills: Skill[]
}

export interface Project {
  id: string
  title: string
  year: number
  description: LocalizedString
  stack: string[]
  repoUrl?: string
  demoUrl?: string
}

export interface Education {
  id: string
  institution: string
  degree: LocalizedString
  period: Period
  description?: LocalizedString
}

export interface Certification {
  id: string
  name: string
  issuer: string
  /** `YYYY-MM` */
  date: string
  url?: string
}

/** A customer the CV owner worked for, optionally through one of the `experiences`. */
export interface Client {
  id: string
  name: string
  industry: LocalizedString
  period: Period
  /** `id` of the experience (employer) through which the collaboration happened. */
  experienceId?: string
  description: LocalizedString
  tags: string[]
  url?: string
}

export interface CVData {
  profile: Profile
  experiences: Experience[]
  skills: SkillCategory[]
  projects: Project[]
  clients: Client[]
  education: Education[]
  certifications: Certification[]
}
