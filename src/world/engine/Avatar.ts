import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
} from 'three'

/** Low-poly avatar with a procedural walk cycle (bobbing, squash, lean). */
export class Avatar {
  readonly root = new Group()
  private readonly body = new Group()
  private walkPhase = 0
  private speedBlend = 0

  constructor() {
    const suit = new MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, flatShading: true })
    const accent = new MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.4, flatShading: true })
    const dark = new MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })

    const torso = new Mesh(new CylinderGeometry(0.32, 0.42, 0.85, 8), suit)
    torso.position.y = 0.62
    const belt = new Mesh(new CylinderGeometry(0.43, 0.43, 0.12, 8), accent)
    belt.position.y = 0.32
    const head = new Mesh(new IcosahedronGeometry(0.34, 0), suit)
    head.position.y = 1.36
    const visor = new Mesh(new BoxGeometry(0.42, 0.16, 0.12), dark)
    visor.position.set(0, 1.4, 0.26)
    const antenna = new Mesh(new CylinderGeometry(0.03, 0.03, 0.3, 5), dark)
    antenna.position.y = 1.78
    const tip = new Mesh(new IcosahedronGeometry(0.08, 0), accent)
    tip.position.y = 1.95
    const pack = new Mesh(new BoxGeometry(0.42, 0.5, 0.2), accent)
    pack.position.set(0, 0.72, -0.36)

    this.body.add(torso, belt, head, visor, antenna, tip, pack)
    this.body.traverse((o: Object3D) => {
      o.castShadow = true
    })

    // Soft blob shadow keeps the avatar grounded even outside the shadow camera.
    const blob = new Mesh(
      new CircleGeometry(0.55, 20),
      new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }),
    )
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.01

    this.root.add(this.body, blob)
  }

  /** @param speed normalized 0..1 movement intensity */
  update(dt: number, speed: number, elapsed: number) {
    this.speedBlend += (speed - this.speedBlend) * Math.min(1, dt * 10)
    this.walkPhase += dt * (6 + 8 * this.speedBlend)

    const idle = Math.sin(elapsed * 2.2) * 0.03
    const step = Math.abs(Math.sin(this.walkPhase)) * 0.16 * this.speedBlend
    this.body.position.y = idle * (1 - this.speedBlend) + step
    this.body.rotation.x = 0.18 * this.speedBlend
    this.body.rotation.z = Math.sin(this.walkPhase) * 0.08 * this.speedBlend
    const squash = 1 - step * 0.25
    this.body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
  }

  /** Smoothly turns towards the yaw angle (radians). */
  faceTowards(targetYaw: number, dt: number) {
    let diff = targetYaw - this.root.rotation.y
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    this.root.rotation.y += diff * Math.min(1, dt * 12)
  }
}
