import { AtSign, FolderGit2, Globe, Link2, Users, type LucideIcon } from 'lucide-react'
import type { SocialKind } from '../types/cv'

// Lucide v1 ships no brand logos, so each social kind maps to a neutral glyph.
const icons: Record<SocialKind, LucideIcon> = {
  github: FolderGit2,
  linkedin: Users,
  website: Globe,
  x: AtSign,
  other: Link2,
}

export function SocialIcon({ kind, className }: { kind: SocialKind; className?: string }) {
  const Icon = icons[kind]
  return <Icon className={className} aria-hidden="true" />
}
