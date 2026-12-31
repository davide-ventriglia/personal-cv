/** Simple 2D collision on the XZ plane: the avatar is a circle, walls are boxes, props are circles. */

export interface BoxCollider {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface CircleCollider {
  x: number
  z: number
  r: number
}

export interface Point {
  x: number
  z: number
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Pushes `pos` (a circle of `radius`) out of every overlapping collider. Mutates `pos`. */
export function resolveCollisions(
  pos: Point,
  radius: number,
  boxes: readonly BoxCollider[],
  circles: readonly CircleCollider[],
): void {
  // Two passes settle corners where two colliders push in different directions.
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const cx = clamp(pos.x, b.minX, b.maxX)
      const cz = clamp(pos.z, b.minZ, b.maxZ)
      const dx = pos.x - cx
      const dz = pos.z - cz
      const distSq = dx * dx + dz * dz
      if (distSq >= radius * radius) continue

      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq)
        const push = radius - dist
        pos.x += (dx / dist) * push
        pos.z += (dz / dist) * push
      } else {
        // Center inside the box: exit through the closest face.
        const exits = [
          { d: pos.x - b.minX + radius, x: -1, z: 0 },
          { d: b.maxX - pos.x + radius, x: 1, z: 0 },
          { d: pos.z - b.minZ + radius, x: 0, z: -1 },
          { d: b.maxZ - pos.z + radius, x: 0, z: 1 },
        ].sort((a, c) => a.d - c.d)
        pos.x += exits[0].x * exits[0].d
        pos.z += exits[0].z * exits[0].d
      }
    }

    for (const c of circles) {
      const dx = pos.x - c.x
      const dz = pos.z - c.z
      const min = radius + c.r
      const distSq = dx * dx + dz * dz
      if (distSq >= min * min) continue
      const dist = Math.sqrt(distSq) || 1e-4
      const push = min - dist
      pos.x += (dx / dist) * push
      pos.z += (dz / dist) * push
    }
  }
}
