import type { MoveDir } from './types'

const KEY_DIRS: Record<string, MoveDir> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
}
const INTERACT_KEYS = new Set(['KeyE', 'Enter'])
const RUN_KEYS = new Set(['ShiftLeft', 'ShiftRight'])

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** Keyboard (WASD / arrows / E) plus virtual on-screen buttons, merged into one screen-space axis. */
export class Input {
  enabled = true
  private keys = new Set<MoveDir>()
  private virtual = new Set<MoveDir>()
  private running = false
  private readonly onInteract: () => void

  constructor(onInteract: () => void) {
    this.onInteract = onInteract
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.reset)
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled || isEditable(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
    const dir = KEY_DIRS[e.code]
    if (dir) {
      e.preventDefault()
      this.keys.add(dir)
    } else if (RUN_KEYS.has(e.code)) {
      this.running = true
    } else if (INTERACT_KEYS.has(e.code) && !e.repeat) {
      // Let focused buttons handle Enter themselves.
      if (e.code === 'Enter' && e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      this.onInteract()
    }
  }

  private onKeyUp = (e: KeyboardEvent) => {
    const dir = KEY_DIRS[e.code]
    if (dir) this.keys.delete(dir)
    else if (RUN_KEYS.has(e.code)) this.running = false
  }

  reset = () => {
    this.keys.clear()
    this.virtual.clear()
    this.running = false
  }

  setVirtual(dir: MoveDir, pressed: boolean) {
    if (pressed) this.virtual.add(dir)
    else this.virtual.delete(dir)
  }

  get isRunning() {
    return this.running
  }

  /** Screen-space direction: x = right, y = up. Not normalized. */
  axis(): { x: number; y: number } {
    if (!this.enabled) return { x: 0, y: 0 }
    const has = (d: MoveDir) => this.keys.has(d) || this.virtual.has(d)
    return {
      x: (has('right') ? 1 : 0) - (has('left') ? 1 : 0),
      y: (has('up') ? 1 : 0) - (has('down') ? 1 : 0),
    }
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.reset)
  }
}
