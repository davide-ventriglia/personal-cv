import { Box } from 'lucide-react'
import { useI18n } from '../i18n/context'

// Temporary placeholder: replaced by the Three.js scene in phase 2.
export default function WorldView() {
  const { t } = useI18n()
  return (
    <div className="flex h-full items-center justify-center gap-3 bg-slate-950 text-slate-300">
      <Box className="size-6 text-teal-400" aria-hidden="true" />
      {t.nav.world}
    </div>
  )
}
