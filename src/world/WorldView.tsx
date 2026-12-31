import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { WorldUnavailable } from '../components/WorldUnavailable'
import { cv } from '../data'
import { useI18n } from '../i18n/context'
import { useMediaQuery } from '../lib/useMediaQuery'
import { sameTarget, type InteractTarget, type MoveDir, type RoomId, type WorldLabels } from './engine/types'
import { WorldEngine } from './engine/WorldEngine'
import { ControlsLegend, DPad, InteractPrompt, MobileNotice, RoomBadge, TeleportBar } from './Hud'
import { InspectBar } from './InspectBar'
import { roomOf, roomTargets, targetTitle } from './targets'

const NOTICE_KEY = 'cv-world-notice-dismissed'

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

interface WorldViewProps {
  onExit: () => void
}

export default function WorldView({ onExit }: WorldViewProps) {
  const { t, l, locale } = useI18n()
  const rootRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<WorldEngine | null>(null)
  const [supported] = useState(isWebGLAvailable)
  const [room, setRoom] = useState<RoomId>('hub')
  const [focus, setFocus] = useState<InteractTarget | null>(null)
  const [open, setOpen] = useState<InteractTarget | null>(null)
  const [noticeVisible, setNoticeVisible] = useState(() => sessionStorage.getItem(NOTICE_KEY) !== '1')
  const touch = useMediaQuery('(pointer: coarse)')
  const small = useMediaQuery('(max-width: 767px)')
  // Touch devices and very small screens get on-screen arrows instead of the keyboard legend.
  const compact = touch || small

  const labels = useMemo<WorldLabels>(
    () => ({
      rooms: t.world.rooms,
      present: t.present,
      years: t.years,
      via: t.via,
      usedIn: t.world.usedIn,
      sections: { education: t.sections.education, certifications: t.sections.certifications, stack: t.sections.stack },
    }),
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
      callbacks: {
        onRoomChange: setRoom,
        onFocusChange: setFocus,
        onInteract: setOpen,
        onDismiss: () => setOpen(null),
      },
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [supported])

  // Zoom onto the opened object's board and freeze avatar controls meanwhile.
  useEffect(() => {
    engineRef.current?.inspect(open)
    engineRef.current?.setInputEnabled(open === null)
  }, [open])

  const closePanel = useCallback(() => {
    setOpen(null)
    rootRef.current?.focus()
  }, [])

  // Previous / next object in the same room as the inspected one.
  const siblings = useMemo(() => (open ? roomTargets(cv, roomOf(open)) : []), [open])
  const index = siblings.findIndex((s) => sameTarget(s, open))
  const goPrev = useCallback(() => setOpen(siblings[index - 1] ?? null), [siblings, index])
  const goNext = useCallback(() => setOpen(siblings[index + 1] ?? null), [siblings, index])

  const teleport = useCallback((target: RoomId) => {
    setOpen(null)
    engineRef.current?.teleport(target)
  }, [])

  const virtualInput = useCallback((dir: MoveDir, pressed: boolean) => {
    engineRef.current?.setVirtualInput(dir, pressed)
  }, [])

  const dismissNotice = () => {
    sessionStorage.setItem(NOTICE_KEY, '1')
    setNoticeVisible(false)
  }

  if (!supported) return <WorldUnavailable onExit={onExit} />

  return (
    <div ref={rootRef} tabIndex={-1} className="relative h-full w-full overflow-hidden bg-[#0b1120] outline-none select-none">
      <div ref={containerRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col items-start gap-2">
          <RoomBadge room={room} />
          {noticeVisible && compact && (
            <div className="pointer-events-auto max-w-sm">
              <MobileNotice onDismiss={dismissNotice} />
            </div>
          )}
        </div>
        <div className="pointer-events-auto">
          <TeleportBar room={room} onTeleport={teleport} />
        </div>
      </div>

      {!compact && !open && (
        <div className="absolute bottom-3 left-3">
          <ControlsLegend />
        </div>
      )}

      {compact && !open && (
        <div className="absolute bottom-4 left-4">
          <DPad onInput={virtualInput} />
        </div>
      )}

      {focus && !open && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'bottom-52' : 'bottom-6'} flex justify-center`}
        >
          <InteractPrompt title={targetTitle(cv, focus, l)} touch={compact} onOpen={() => setOpen(focus)} />
        </div>
      )}

      {open && (
        <InspectBar
          target={open}
          onClose={closePanel}
          onPrev={index > 0 ? goPrev : undefined}
          onNext={index >= 0 && index < siblings.length - 1 ? goNext : undefined}
        />
      )}
    </div>
  )
}
