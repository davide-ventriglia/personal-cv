import { Keyboard, MapPin } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { WorldUnavailable } from '../components/WorldUnavailable'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import type { RoomId, WorldLabels } from './engine/types'
import { WorldEngine } from './engine/WorldEngine'

interface WorldViewProps {
  onExit: () => void
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return gl !== null
  } catch {
    return false
  }
}

export default function WorldView({ onExit }: WorldViewProps) {
  const { t, locale } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<WorldEngine | null>(null)
  const [supported] = useState(isWebGLAvailable)
  const [room, setRoom] = useState<RoomId>('hub')

  const labels = useMemo<WorldLabels>(
    () => ({ rooms: t.world.rooms, present: t.present, years: t.years }),
    [t],
  )
  const latest = useRef({ locale, labels })
  useEffect(() => {
    latest.current = { locale, labels }
    engineRef.current?.setLocale(locale, labels)
  }, [locale, labels])

  useEffect(() => {
    const container = containerRef.current
    if (!supported || !container) return
    // Errors thrown here (e.g. WebGL context creation) reach <WorldErrorBoundary>.
    const engine = new WorldEngine(container, {
      cv,
      ...latest.current,
      callbacks: { onRoomChange: setRoom },
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [supported])

  if (!supported) return <WorldUnavailable onExit={onExit} />

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b1120] select-none">
      <div ref={containerRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-lg bg-slate-900/80 px-3 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur">
        <MapPin className="size-4 text-teal-300" aria-hidden="true" />
        <span className="sr-only">{t.world.currentRoom}:</span>
        <span aria-live="polite">{t.world.rooms[room]}</span>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-2 rounded-lg bg-slate-900/80 px-3 py-2 text-xs text-slate-200 backdrop-blur sm:flex">
        <Keyboard className="size-4 text-teal-300" aria-hidden="true" />
        {t.world.moveHint}
      </div>
    </div>
  )
}
