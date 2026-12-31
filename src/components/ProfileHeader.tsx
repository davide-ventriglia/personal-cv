import { Mail, MapPin } from 'lucide-react'
import { useI18n } from '../i18n/context'
import type { Profile } from '../types/cv'
import { SocialIcon } from './SocialIcon'

export function ContactLinks({ profile, className = '' }: { profile: Profile; className?: string }) {
  const { l } = useI18n()
  const item = 'inline-flex items-center gap-1.5'
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-sm ${className}`}>
      <li className={item}>
        <MapPin className="size-4 text-teal-700" aria-hidden="true" />
        {l(profile.location)}
      </li>
      <li>
        <a href={`mailto:${profile.email}`} className={`${item} hover:underline`}>
          <Mail className="size-4 text-teal-700" aria-hidden="true" />
          {profile.email}
        </a>
      </li>
      {profile.socials.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noreferrer" className={`${item} hover:underline`}>
            <SocialIcon kind={s.kind} className="size-4 text-teal-700" />
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function ProfileHeader({ profile }: { profile: Profile }) {
  const { l } = useI18n()
  const initials = profile.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div
        className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-bold text-teal-300 print:size-16 print:text-xl"
        aria-hidden="true"
      >
        {initials}
      </div>
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{profile.name}</h1>
        <p className="mt-1 text-lg font-semibold text-teal-700">{l(profile.role)}</p>
        <ContactLinks profile={profile} className="mt-3 text-slate-700" />
      </div>
    </header>
  )
}
