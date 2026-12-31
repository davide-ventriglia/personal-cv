import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface SectionProps {
  id: string
  title: string
  icon: LucideIcon
  children: ReactNode
  className?: string
}

export function Section({ id, title, icon: Icon, children, className = '' }: SectionProps) {
  return (
    <section aria-labelledby={`${id}-title`} className={className}>
      <h2
        id={`${id}-title`}
        className="mb-4 flex items-center gap-2 border-b-2 border-slate-900 pb-1.5 text-sm font-bold tracking-widest text-slate-900 uppercase break-after-avoid"
      >
        <Icon className="size-4 text-teal-700" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  )
}
