import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  FlaskConical,
  FolderGit2,
  Handshake,
  House,
  Keyboard,
  MapPin,
  Mouse,
  MousePointerClick,
  Smartphone,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { useI18n } from '../i18n/context'
import { ROOM_IDS, type MoveDir, type RoomId } from './engine/types'
import { roomColor } from './targets'

const panel = 'rounded-xl bg-slate-900/85 text-white shadow-lg ring-1 ring-white/10 backdrop-blur'

const ROOM_ICONS: Record<RoomId, LucideIcon> = {
  hub: House,
  experience: Briefcase,
  skills: FlaskConical,
  projects: FolderGit2,
  clients: Handshake,
}

export function RoomBadge({ room }: { room: RoomId }) {
  const { t } = useI18n()
  return (
    <div className={`${panel} pointer-events-none flex items-center gap-2 px-3 py-2 text-sm font-semibold`}>
      <MapPin className="size-4" style={{ color: roomColor(room) }} aria-hidden="true" />
      <span className="sr-only">{t.world.currentRoom}:</span>
      <span aria-live="polite">{t.world.rooms[room]}</span>
    </div>
  )
}

export function TeleportBar({ room, onTeleport }: { room: RoomId; onTeleport: (room: RoomId) => void }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t.world.teleport} className={`${panel} p-1.5`}>
      <p className="hidden px-2 pt-1 pb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase xl:block">
        {t.world.teleport}
      </p>
      <ul className="flex flex-col gap-1 lg:flex-row">
        {ROOM_IDS.map((id) => {
          const Icon = ROOM_ICONS[id]
          const active = id === room
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onTeleport(id)}
                title={t.world.rooms[id]}
                aria-current={active ? 'location' : undefined}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-300 ${
                  active ? 'bg-white/15' : 'hover:bg-white/10'
                }`}
              >
                <Icon className="size-4 shrink-0" style={{ color: roomColor(id) }} aria-hidden="true" />
                <span className="max-xl:sr-only">{t.world.rooms[id]}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 font-sans text-[11px] font-bold text-white">
      {children}
    </kbd>
  )
}

export function ControlsLegend() {
  const { t } = useI18n()
  const rows: { keys: ReactNode; label: string }[] = [
    {
      keys: (
        <>
          <Kbd>W</Kbd>
          <Kbd>A</Kbd>
          <Kbd>S</Kbd>
          <Kbd>D</Kbd>
          <span className="text-slate-500">/</span>
          <Kbd>
            <ArrowUp className="size-3" aria-label="↑" />
          </Kbd>
          <Kbd>
            <ArrowLeft className="size-3" aria-label="←" />
          </Kbd>
          <Kbd>
            <ArrowDown className="size-3" aria-label="↓" />
          </Kbd>
          <Kbd>
            <ArrowRight className="size-3" aria-label="→" />
          </Kbd>
        </>
      ),
      label: t.world.controls.move,
    },
    { keys: <Kbd>Shift</Kbd>, label: t.world.controls.run },
    { keys: <Kbd>E</Kbd>, label: t.world.controls.interact },
    { keys: <MousePointerClick className="size-4 text-teal-300" aria-hidden="true" />, label: t.world.controls.click },
    { keys: <Mouse className="size-4 text-teal-300" aria-hidden="true" />, label: t.world.controls.zoom },
  ]
  return (
    <section aria-label={t.world.controls.title} className={`${panel} px-3 py-2.5 text-xs`}>
      <h2 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
        <Keyboard className="size-3.5" aria-hidden="true" />
        {t.world.controls.title}
      </h2>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2.5">
            <span className="flex shrink-0 items-center gap-1">{r.keys}</span>
            <span className="text-slate-200">{r.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const DPAD: { dir: MoveDir; Icon: LucideIcon; cell: string }[] = [
  { dir: 'up', Icon: ArrowUp, cell: 'col-start-2 row-start-1' },
  { dir: 'left', Icon: ArrowLeft, cell: 'col-start-1 row-start-2' },
  { dir: 'right', Icon: ArrowRight, cell: 'col-start-3 row-start-2' },
  { dir: 'down', Icon: ArrowDown, cell: 'col-start-2 row-start-3' },
]

/** On-screen arrows for touch devices; held buttons feed the engine's virtual input. */
export function DPad({ onInput }: { onInput: (dir: MoveDir, pressed: boolean) => void }) {
  const { t } = useI18n()
  const press = (dir: MoveDir) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    onInput(dir, true)
  }
  const release = (dir: MoveDir) => () => onInput(dir, false)

  return (
    <div className="grid touch-none grid-cols-3 grid-rows-3 gap-1.5" onContextMenu={(e) => e.preventDefault()}>
      {DPAD.map(({ dir, Icon, cell }) => (
        <button
          key={dir}
          type="button"
          aria-label={t.world.dpad[dir]}
          onPointerDown={press(dir)}
          onPointerUp={release(dir)}
          onPointerCancel={release(dir)}
          onLostPointerCapture={release(dir)}
          className={`${cell} ${panel} flex size-14 items-center justify-center active:bg-teal-500 active:text-slate-950`}
        >
          <Icon className="size-6" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

interface InteractPromptProps {
  title: string
  touch: boolean
  onOpen: () => void
}

export function InteractPrompt({ title, touch, onOpen }: InteractPromptProps) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex max-w-[calc(100vw-2rem)] cursor-pointer items-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xl ring-4 ring-teal-400/40 hover:bg-teal-50 motion-safe:animate-bounce-soft"
    >
      {touch ? (
        <span className="rounded-full bg-teal-600 px-2.5 py-0.5 text-xs font-bold text-white">{t.world.tapPrompt}</span>
      ) : (
        <>
          <kbd className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">E</kbd>
          <span className="text-slate-600">{t.world.prompt}</span>
        </>
      )}
      <span className="truncate text-teal-800">{title}</span>
    </button>
  )
}

export function MobileNotice({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useI18n()
  return (
    <div role="status" className={`${panel} flex items-start gap-3 p-3 text-sm`}>
      <Smartphone className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden="true" />
      <p className="flex-1 text-slate-100">{t.world.mobileNotice}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t.world.dismiss}
        title={t.world.dismiss}
        className="cursor-pointer rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
