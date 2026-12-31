export const ROOM_IDS = ['hub', 'experience', 'skills', 'projects', 'clients'] as const
export type RoomId = (typeof ROOM_IDS)[number]

/** What an interactive object in the world refers to inside `cv.json`. */
export type InteractTarget =
  | { kind: 'about' }
  | { kind: 'experience'; id: string }
  | { kind: 'skills'; id: string }
  | { kind: 'project'; id: string }
  | { kind: 'client'; id: string }

export const sameTarget = (a: InteractTarget | null, b: InteractTarget | null): boolean =>
  !!a && !!b && a.kind === b.kind && ('id' in a ? a.id : '') === ('id' in b ? b.id : '')

/** Interface strings the engine draws into the scene (CV text comes from the CV data). */
export interface WorldLabels {
  rooms: Record<RoomId, string>
  present: string
  years: (n: number) => string
  via: (company: string) => string
  usedIn: string
  sections: { education: string; certifications: string; stack: string }
}

export interface WorldCallbacks {
  /** Nearest interactive object within reach changed (`null` when nothing is close). */
  onFocusChange?: (target: InteractTarget | null) => void
  /** The user asked to open an object (key E / click / tap). */
  onInteract?: (target: InteractTarget) => void
  /** The user clicked outside the inspected board. */
  onDismiss?: () => void
  onRoomChange?: (room: RoomId) => void
}

export type MoveDir = 'up' | 'down' | 'left' | 'right'
