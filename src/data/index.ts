import raw from './cv.json'
import {
  LOCALES,
  SOCIAL_KINDS,
  type Certification,
  type Client,
  type CVData,
  type Education,
  type Experience,
  type LocalizedList,
  type LocalizedString,
  type Period,
  type Profile,
  type Project,
  type SkillCategory,
  type SkillLevel,
  type SocialKind,
  type SocialLink,
} from '../types/cv'

/**
 * Runtime validation of `cv.json`: JSON imports are typed loosely by TypeScript
 * (e.g. `"level": 5` becomes `number`), so we narrow them here and fail fast
 * with a readable path when the data file is edited incorrectly.
 */
class CVValidationError extends Error {
  constructor(path: string, expected: string) {
    super(`cv.json: invalid value at "${path}" (expected ${expected})`)
  }
}

type Obj = Record<string, unknown>
const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function obj(v: unknown, path: string): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new CVValidationError(path, 'object')
  return v as Obj
}
function str(v: unknown, path: string): string {
  if (typeof v !== 'string' || v.trim() === '') throw new CVValidationError(path, 'non-empty string')
  return v
}
function optStr(v: unknown, path: string): string | undefined {
  return v === undefined ? undefined : str(v, path)
}
function num(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new CVValidationError(path, 'number')
  return v
}
function arr<T>(v: unknown, path: string, item: (x: unknown, p: string) => T): T[] {
  if (!Array.isArray(v)) throw new CVValidationError(path, 'array')
  return v.map((x, i) => item(x, `${path}[${i}]`))
}
function yearMonth(v: unknown, path: string): string {
  const s = str(v, path)
  if (!YEAR_MONTH.test(s)) throw new CVValidationError(path, 'YYYY-MM date')
  return s
}
function localized(v: unknown, path: string): LocalizedString {
  const o = obj(v, path)
  return Object.fromEntries(LOCALES.map((l) => [l, str(o[l], `${path}.${l}`)])) as LocalizedString
}
function optLocalized(v: unknown, path: string): LocalizedString | undefined {
  return v === undefined ? undefined : localized(v, path)
}
function localizedList(v: unknown, path: string): LocalizedList {
  const o = obj(v, path)
  return Object.fromEntries(LOCALES.map((l) => [l, arr(o[l], `${path}.${l}`, str)])) as LocalizedList
}
function period(v: unknown, path: string): Period {
  const o = obj(v, path)
  return { start: yearMonth(o.start, `${path}.start`), end: o.end === null ? null : yearMonth(o.end, `${path}.end`) }
}

function socialLink(v: unknown, path: string): SocialLink {
  const o = obj(v, path)
  const kind = str(o.kind, `${path}.kind`)
  if (!(SOCIAL_KINDS as readonly string[]).includes(kind)) {
    throw new CVValidationError(`${path}.kind`, SOCIAL_KINDS.join(' | '))
  }
  return { kind: kind as SocialKind, label: str(o.label, `${path}.label`), url: str(o.url, `${path}.url`) }
}

function profile(v: unknown, path: string): Profile {
  const o = obj(v, path)
  return {
    name: str(o.name, `${path}.name`),
    role: localized(o.role, `${path}.role`),
    bio: localized(o.bio, `${path}.bio`),
    location: localized(o.location, `${path}.location`),
    email: str(o.email, `${path}.email`),
    socials: arr(o.socials, `${path}.socials`, socialLink),
  }
}

function experience(v: unknown, path: string): Experience {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    company: str(o.company, `${path}.company`),
    role: localized(o.role, `${path}.role`),
    location: localized(o.location, `${path}.location`),
    period: period(o.period, `${path}.period`),
    description: localized(o.description, `${path}.description`),
    highlights: localizedList(o.highlights, `${path}.highlights`),
    tags: arr(o.tags, `${path}.tags`, str),
  }
}

function skillCategory(v: unknown, path: string): SkillCategory {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    name: localized(o.name, `${path}.name`),
    skills: arr(o.skills, `${path}.skills`, (s, p) => {
      const so = obj(s, p)
      const level = num(so.level, `${p}.level`)
      if (!Number.isInteger(level) || level < 1 || level > 5) throw new CVValidationError(`${p}.level`, 'integer 1-5')
      return { name: str(so.name, `${p}.name`), level: level as SkillLevel, years: num(so.years, `${p}.years`) }
    }),
  }
}

function project(v: unknown, path: string): Project {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    title: str(o.title, `${path}.title`),
    year: num(o.year, `${path}.year`),
    description: localized(o.description, `${path}.description`),
    stack: arr(o.stack, `${path}.stack`, str),
    repoUrl: optStr(o.repoUrl, `${path}.repoUrl`),
    demoUrl: optStr(o.demoUrl, `${path}.demoUrl`),
  }
}

function education(v: unknown, path: string): Education {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    institution: str(o.institution, `${path}.institution`),
    degree: localized(o.degree, `${path}.degree`),
    period: period(o.period, `${path}.period`),
    description: optLocalized(o.description, `${path}.description`),
  }
}

function certification(v: unknown, path: string): Certification {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    name: str(o.name, `${path}.name`),
    issuer: str(o.issuer, `${path}.issuer`),
    date: yearMonth(o.date, `${path}.date`),
    url: optStr(o.url, `${path}.url`),
  }
}

function client(v: unknown, path: string): Client {
  const o = obj(v, path)
  return {
    id: str(o.id, `${path}.id`),
    name: str(o.name, `${path}.name`),
    industry: localized(o.industry, `${path}.industry`),
    period: period(o.period, `${path}.period`),
    experienceId: optStr(o.experienceId, `${path}.experienceId`),
    description: localized(o.description, `${path}.description`),
    tags: arr(o.tags, `${path}.tags`, str),
    url: optStr(o.url, `${path}.url`),
  }
}

export function parseCV(input: unknown): CVData {
  const o = obj(input, '$')
  const data: CVData = {
    profile: profile(o.profile, 'profile'),
    experiences: arr(o.experiences, 'experiences', experience),
    skills: arr(o.skills, 'skills', skillCategory),
    projects: arr(o.projects, 'projects', project),
    clients: o.clients === undefined ? [] : arr(o.clients, 'clients', client),
    education: arr(o.education, 'education', education),
    certifications: arr(o.certifications, 'certifications', certification),
  }
  data.clients.forEach((c, i) => {
    if (c.experienceId && !data.experiences.some((e) => e.id === c.experienceId)) {
      throw new CVValidationError(`clients[${i}].experienceId`, 'the id of an entry in "experiences"')
    }
  })
  return data
}

export const cv: CVData = parseCV(raw)
