import type { CVData, LocalizedString } from '../types/cv'
import { ROOM_COLORS } from './engine/layout'
import type { InteractTarget, RoomId } from './engine/types'

const TARGET_ROOMS: Record<InteractTarget['kind'], RoomId> = {
  about: 'hub',
  experience: 'experience',
  skills: 'skills',
  project: 'projects',
}

export const roomOf = (target: InteractTarget): RoomId => TARGET_ROOMS[target.kind]

export const roomColor = (room: RoomId) => `#${ROOM_COLORS[room].toString(16).padStart(6, '0')}`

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
  }
}
