import { sortExperiencesAsc } from '../lib/cv'
import type { CVData, LocalizedString } from '../types/cv'
import { ROOM_COLORS } from './engine/layout'
import type { InteractTarget, RoomId } from './engine/types'

const TARGET_ROOMS: Record<InteractTarget['kind'], RoomId> = {
  about: 'hub',
  experience: 'experience',
  skills: 'skills',
  project: 'projects',
  client: 'clients',
}

export const roomOf = (target: InteractTarget): RoomId => TARGET_ROOMS[target.kind]

export const roomColor = (room: RoomId) => `#${ROOM_COLORS[room].toString(16).padStart(6, '0')}`

/** Objects of a room in the same order they are laid out in the world (used for prev/next). */
export function roomTargets(cv: CVData, room: RoomId): InteractTarget[] {
  switch (room) {
    case 'hub':
      return [{ kind: 'about' }]
    case 'experience':
      return sortExperiencesAsc(cv.experiences).map((e) => ({ kind: 'experience', id: e.id }))
    case 'skills':
      return cv.skills.map((s) => ({ kind: 'skills', id: s.id }))
    case 'projects':
      return cv.projects.map((p) => ({ kind: 'project', id: p.id }))
    case 'clients':
      return cv.clients.map((c) => ({ kind: 'client', id: c.id }))
  }
}

/** Human-readable name of the CV entry behind a world object. */
export function targetTitle(cv: CVData, target: InteractTarget, l: (v: LocalizedString) => string): string {
  switch (target.kind) {
    case 'about':
      return cv.profile.name
    case 'experience':
      return cv.experiences.find((e) => e.id === target.id)?.company ?? ''
    case 'skills': {
      const cat = cv.skills.find((s) => s.id === target.id)
      return cat ? l(cat.name) : ''
    }
    case 'project':
      return cv.projects.find((p) => p.id === target.id)?.title ?? ''
    case 'client':
      return cv.clients.find((c) => c.id === target.id)?.name ?? ''
  }
}
