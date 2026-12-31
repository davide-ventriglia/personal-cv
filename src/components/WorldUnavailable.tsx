import { TriangleAlert } from 'lucide-react'
import { useI18n } from '../i18n/context'

export function WorldUnavailable({ onExit }: { onExit: () => void }) {
  const { t } = useI18n()
  return (
    <div
      role="alert"
      className="flex h-full flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-slate-200"
    >
      <TriangleAlert className="size-8 text-amber-400" aria-hidden="true" />
      <p className="max-w-md">{t.world.webglError}</p>
      <button
        type="button"
        onClick={onExit}
        className="cursor-pointer rounded-lg bg-teal-500 px-4 py-2 font-semibold text-slate-950 hover:bg-teal-400"
      >
        {t.world.backToClassic}
      </button>
    </div>
  )
}
