import {
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'

const SKIN = 0xe8b48a
const HAIR = 0x3b2a20
const SHIRT = 0x14b8a6
const PANTS = 0x1e293b
const SHOES = 0xf8fafc

function part(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const m = new Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = true
  return m
}

/** A limb hanging from a pivot (shoulder or hip) so it can swing during the walk cycle. */
function limb(x: number, y: number, ...parts: Object3D[]) {
  const pivot = new Group()
  pivot.position.set(x, y, 0)
  pivot.add(...parts)
  return pivot
}

/** Low-poly human avatar with a procedural walk cycle (leg/arm swing, bobbing, lean). */
export class Avatar {
  readonly root = new Group()
  private readonly body = new Group()
  private readonly torso: Group
  private readonly head: Group
  private readonly legs: [Group, Group]
  private readonly arms: [Group, Group]
  private walkPhase = 0
  private speedBlend = 0

  constructor() {
    const flat = (color: number, roughness = 0.7) => new MeshStandardMaterial({ color, roughness, flatShading: true })
    const skin = flat(SKIN, 0.6)
    const hair = flat(HAIR, 0.9)
    const shirt = flat(SHIRT, 0.6)
    const pants = flat(PANTS)
    const shoes = flat(SHOES, 0.5)
    const dark = new MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })

    // Legs: pivot at the hips.
    const leg = (side: number) =>
      limb(
        side * 0.13,
        0.86,
        part(new CapsuleGeometry(0.095, 0.5, 3, 7), pants, 0, -0.38, 0),
        part(new BoxGeometry(0.17, 0.1, 0.3), shoes, 0, -0.8, 0.05),
      )
    this.legs = [leg(-1), leg(1)]

    // Torso, neck, head.
    this.torso = new Group()
    this.torso.position.y = 0.86
    const chest = part(new CylinderGeometry(0.25, 0.2, 0.62, 8), shirt, 0, 0.33, 0)
    chest.scale.z = 0.72
    const belt = part(new CylinderGeometry(0.205, 0.205, 0.08, 8), pants, 0, 0.03, 0)
    belt.scale.z = 0.72
    const neck = part(new CylinderGeometry(0.07, 0.08, 0.1, 6), skin, 0, 0.68, 0)

    this.head = new Group()
    this.head.position.y = 0.9
    const skull = part(new IcosahedronGeometry(0.21, 1), skin)
    skull.scale.set(0.95, 1.05, 1)
    const hairCap = part(new SphereGeometry(0.225, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 0.03, -0.015)
    const fringe = part(new BoxGeometry(0.3, 0.07, 0.08), hair, 0, 0.13, 0.15)
    fringe.rotation.x = 0.35
    const eyes = [-1, 1].map((s) => part(new BoxGeometry(0.04, 0.05, 0.02), dark, s * 0.075, 0.02, 0.2))
    const nose = part(new BoxGeometry(0.04, 0.06, 0.05), skin, 0, -0.03, 0.21)
    this.head.add(skull, hairCap, fringe, nose, ...eyes)

    // Arms: pivot at the shoulders, short sleeve + skin forearm + hand.
    const arm = (side: number) => {
      const pivot = limb(
        side * 0.31,
        0.6,
        part(new CapsuleGeometry(0.075, 0.18, 3, 7), shirt, 0, -0.13, 0),
        part(new CapsuleGeometry(0.06, 0.26, 3, 7), skin, 0, -0.4, 0),
        part(new IcosahedronGeometry(0.07, 0), skin, 0, -0.6, 0.01),
      )
      pivot.rotation.z = side * 0.08
      return pivot
    }
    this.arms = [arm(-1), arm(1)]

    this.torso.add(chest, belt, neck, this.head, ...this.arms)
    this.body.add(this.torso, ...this.legs)

    // Soft blob shadow keeps the avatar grounded even outside the shadow camera.
    const blob = new Mesh(
      new CircleGeometry(0.5, 20),
      new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }),
    )
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.01

    this.root.add(this.body, blob)
  }

  /** @param speed normalized movement intensity: 0 idle, ~0.75 walk, 1 run */
  update(dt: number, speed: number, elapsed: number) {
    this.speedBlend += (speed - this.speedBlend) * Math.min(1, dt * 10)
    const s = this.speedBlend
    if (s > 0.02) this.walkPhase += dt * (7 + 7 * s)

    const swing = Math.sin(this.walkPhase) * (0.55 + 0.35 * s) * s
    this.legs[0].rotation.x = swing
    this.legs[1].rotation.x = -swing
    this.arms[0].rotation.x = -swing * 0.9
    this.arms[1].rotation.x = swing * 0.9

    const breathe = Math.sin(elapsed * 2) * 0.012
    this.body.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.07 * s
    this.torso.rotation.x = 0.12 * s
    this.torso.rotation.y = Math.sin(this.walkPhase) * 0.12 * s
    this.torso.scale.y = 1 + breathe * (1 - s)
    this.head.rotation.y = -this.torso.rotation.y * 0.6
  }

  /** Smoothly turns towards the yaw angle (radians). */
  faceTowards(targetYaw: number, dt: number) {
    let diff = targetYaw - this.root.rotation.y
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    this.root.rotation.y += diff * Math.min(1, dt * 14)
  }
}
