import type { CVData } from '../../types/cv'
import type { RoomId } from './types'

/** Axis-aligned rectangle on the XZ ground plane, described by its center and size. */
export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

export type Side = 'north' | 'south' | 'east' | 'west'

export interface RoomLayout {
  id: RoomId
  rect: Rect
  color: number
  doors: Side[]
}

export interface CorridorLayout {
  rect: Rect
  axis: 'x' | 'z'
}

export interface WorldLayout {
  rooms: Record<RoomId, RoomLayout>
  corridors: CorridorLayout[]
  spawn: { x: number; z: number }
}

export const WALL_HEIGHT = 0.9
export const WALL_THICKNESS = 0.4
export const DOOR_WIDTH = 3.2
export const CORRIDOR_LENGTH = 6
const CORRIDOR_WIDTH = DOOR_WIDTH + WALL_THICKNESS * 2

export const ROOM_COLORS: Record<RoomId, number> = {
  hub: 0x14b8a6,
  experience: 0xf59e0b,
  skills: 0x8b5cf6,
  projects: 0x0ea5e9,
  clients: 0xf43f5e,
}

export const EXPERIENCE_SPACING = 4.5
export const SKILL_CELL = 8
export const PROJECT_SPACING = { x: 5, z: 5.5 }
export const CLIENT_SPACING = { x: 5, z: 5.5 }

export function skillGrid(count: number) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)))
  return { cols, rows: Math.max(1, Math.ceil(count / cols)) }
}

/** Grid used by both galleries (projects and clients): up to 4 items per row. */
export function projectGrid(count: number) {
  const cols = Math.min(4, Math.max(1, count))
  return { cols, rows: Math.max(1, Math.ceil(count / cols)) }
}

/**
 * Procedural map: a central hub with the experience room to the west, the skill lab
 * to the east, the project gallery to the north and the client gallery to the south.
 * Room sizes grow with the CV data.
 */
export function computeLayout(cv: CVData): WorldLayout {
  const hub: Rect = { x: 0, z: 0, w: 16, d: 16 }

  const expW = Math.max(14, cv.experiences.length * EXPERIENCE_SPACING + 4)
  const expD = 12
  const experience: Rect = { x: -(hub.w / 2 + CORRIDOR_LENGTH + expW / 2), z: 0, w: expW, d: expD }

  const sg = skillGrid(cv.skills.length)
  const skW = Math.max(14, sg.cols * SKILL_CELL + 2)
  const skD = Math.max(14, sg.rows * SKILL_CELL + 2)
  const skills: Rect = { x: hub.w / 2 + CORRIDOR_LENGTH + skW / 2, z: 0, w: skW, d: skD }

  const pg = projectGrid(cv.projects.length)
  const prW = Math.max(14, pg.cols * PROJECT_SPACING.x + 4)
  const prD = Math.max(12, pg.rows * PROJECT_SPACING.z + 5)
  const projects: Rect = { x: 0, z: -(hub.d / 2 + CORRIDOR_LENGTH + prD / 2), w: prW, d: prD }

  const cg = projectGrid(cv.clients.length)
  const clW = Math.max(14, cg.cols * CLIENT_SPACING.x + 4)
  const clD = Math.max(12, cg.rows * CLIENT_SPACING.z + 5)
  const clients: Rect = { x: 0, z: hub.d / 2 + CORRIDOR_LENGTH + clD / 2, w: clW, d: clD }

  const half = CORRIDOR_LENGTH / 2
  return {
    rooms: {
      hub: { id: 'hub', rect: hub, color: ROOM_COLORS.hub, doors: ['west', 'east', 'north', 'south'] },
      experience: { id: 'experience', rect: experience, color: ROOM_COLORS.experience, doors: ['east'] },
      skills: { id: 'skills', rect: skills, color: ROOM_COLORS.skills, doors: ['west'] },
      projects: { id: 'projects', rect: projects, color: ROOM_COLORS.projects, doors: ['south'] },
      clients: { id: 'clients', rect: clients, color: ROOM_COLORS.clients, doors: ['north'] },
    },
    corridors: [
      { axis: 'x', rect: { x: -(hub.w / 2 + half), z: 0, w: CORRIDOR_LENGTH, d: CORRIDOR_WIDTH } },
      { axis: 'x', rect: { x: hub.w / 2 + half, z: 0, w: CORRIDOR_LENGTH, d: CORRIDOR_WIDTH } },
      { axis: 'z', rect: { x: 0, z: -(hub.d / 2 + half), w: CORRIDOR_WIDTH, d: CORRIDOR_LENGTH } },
      { axis: 'z', rect: { x: 0, z: hub.d / 2 + half, w: CORRIDOR_WIDTH, d: CORRIDOR_LENGTH } },
    ],
    spawn: { x: 0, z: 2.5 },
  }
}

export function rectContains(r: Rect, x: number, z: number): boolean {
  return Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2
}
