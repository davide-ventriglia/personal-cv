import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  Texture,
  Timer,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { CVData, Locale } from '../../types/cv'
import { Avatar } from './Avatar'
import { buildWorld, type BuildContext, type Interactable } from './builders'
import { resolveCollisions } from './collision'
import { Input } from './Input'
import { computeLayout, rectContains, type WorldLayout } from './layout'
import type { MoveDir, RoomId, WorldCallbacks, WorldLabels } from './types'

const AVATAR_RADIUS = 0.45
const WALK_SPEED = 6
const RUN_SPEED = 9.5
const CAMERA_LERP = 5
const CAMERA_OFFSET = new Vector3(1, 1.2, 1).normalize().multiplyScalar(60)
const SUN_OFFSET = new Vector3(-10, 20, 7)
const MIN_HALF_HEIGHT = 9.5
const MIN_HALF_WIDTH = 7.5

// Screen-space movement mapped onto the ground plane as seen by the isometric camera.
const SCREEN_UP = new Vector3(-1, 0, -1).normalize()
const SCREEN_RIGHT = new Vector3(1, 0, -1).normalize()

export interface WorldEngineOptions {
  cv: CVData
  locale: Locale
  labels: WorldLabels
  callbacks?: WorldCallbacks
}

/**
 * Vanilla Three.js world. React only mounts it into a container and talks to it
 * through this small imperative API; the engine owns the whole WebGL lifecycle.
 */
export class WorldEngine {
  private readonly container: HTMLElement
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly sun = new DirectionalLight(0xfff4e0, 2.4)
  private readonly timer = new Timer()
  private readonly input: Input
  private readonly avatar = new Avatar()
  private readonly layout: WorldLayout
  private readonly ctx: BuildContext
  private readonly resizeObserver: ResizeObserver
  private readonly cameraFocus = new Vector3()
  private readonly pos: { x: number; z: number }
  private readonly move = new Vector3()
  private callbacks: WorldCallbacks
  private currentRoom: RoomId | null = null
  private focused: Interactable | null = null
  private zoom = 1
  private disposed = false

  constructor(container: HTMLElement, options: WorldEngineOptions) {
    this.container = container
    this.callbacks = options.callbacks ?? {}

    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    const canvas = this.renderer.domElement
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.touchAction = 'none'
    canvas.tabIndex = -1
    container.appendChild(canvas)

    this.scene.background = new Color(0x0b1120)
    this.setupLights()

    this.layout = computeLayout(options.cv)
    const root = new Group()
    this.ctx = {
      root,
      cv: options.cv,
      state: { locale: options.locale, labels: options.labels },
      boxes: [],
      circles: [],
      labels: [],
      textures: [],
      interactables: [],
      animated: [],
      anisotropy: this.renderer.capabilities.getMaxAnisotropy(),
    }
    buildWorld(this.ctx, this.layout)
    this.scene.add(root, this.avatar.root)

    this.pos = { ...this.layout.spawn }
    this.avatar.root.position.set(this.pos.x, 0, this.pos.z)
    this.avatar.root.rotation.y = Math.PI / 4
    this.cameraFocus.set(this.pos.x, 0, this.pos.z)

    this.input = new Input(() => this.interact())
    canvas.addEventListener('wheel', this.onWheel, { passive: false })

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.resize()

    this.timer.connect(document)
    this.renderer.setAnimationLoop(this.tick)
  }

  // ---------------------------------------------------------------- public API

  setCallbacks(callbacks: WorldCallbacks) {
    this.callbacks = callbacks
  }

  /** Redraws every in-world text for a new locale without rebuilding the scene. */
  setLocale(locale: Locale, labels: WorldLabels) {
    this.ctx.state.locale = locale
    this.ctx.state.labels = labels
    for (const l of this.ctx.labels) l.redraw()
  }

  /** Enables/disables avatar controls (e.g. while a React modal is open). */
  setInputEnabled(enabled: boolean) {
    this.input.enabled = enabled
    if (!enabled) this.input.reset()
  }

  setVirtualInput(dir: MoveDir, pressed: boolean) {
    this.input.setVirtual(dir, pressed)
  }

  /** Moves the avatar to the entrance of a room; the camera glides there. */
  teleport(room: RoomId) {
    const { rect } = this.layout.rooms[room]
    const spots: Record<RoomId, { x: number; z: number; yaw: number }> = {
      hub: { ...this.layout.spawn, yaw: Math.PI },
      experience: { x: rect.x + rect.w / 2 - 2.2, z: rect.z + 3, yaw: -Math.PI / 2 },
      skills: { x: rect.x - rect.w / 2 + 2.2, z: rect.z, yaw: Math.PI / 2 },
      projects: { x: rect.x, z: rect.z + rect.d / 2 - 2, yaw: Math.PI },
    }
    const spot = spots[room]
    this.pos.x = spot.x
    this.pos.z = spot.z
    resolveCollisions(this.pos, AVATAR_RADIUS, this.ctx.boxes, this.ctx.circles)
    this.avatar.root.position.set(this.pos.x, 0, this.pos.z)
    this.avatar.root.rotation.y = spot.yaw
  }

  /** Opens the currently focused object, if any. */
  interact() {
    if (this.focused && this.input.enabled) this.callbacks.onInteract?.(this.focused.target)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.input.dispose()
    this.resizeObserver.disconnect()
    this.timer.dispose()
    this.renderer.domElement.removeEventListener('wheel', this.onWheel)

    const textures = new Set<Texture>(this.ctx.textures)
    this.scene.traverse((obj: Object3D) => {
      const { geometry, material } = obj as Partial<Mesh>
      geometry?.dispose()
      const materials = material ? (Array.isArray(material) ? material : [material]) : []
      for (const m of materials as Material[]) {
        for (const value of Object.values(m)) if (value instanceof Texture) textures.add(value)
        m.dispose()
      }
    })
    for (const l of this.ctx.labels) l.dispose()
    for (const t of textures) t.dispose()
    this.sun.shadow.map?.dispose()
    this.scene.clear()

    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  // ---------------------------------------------------------------- internals

  private setupLights() {
    const hemi = new HemisphereLight(0xdbeafe, 0x1e293b, 1.3)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const s = this.sun.shadow.camera
    s.left = -22
    s.right = 22
    s.top = 22
    s.bottom = -22
    s.near = 1
    s.far = 70
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.03
    this.sun.shadow.radius = 3
    this.scene.add(hemi, this.sun, this.sun.target)
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container
    if (w === 0 || h === 0) return
    this.renderer.setSize(w, h, false)
    const aspect = w / h
    const halfH = Math.max(MIN_HALF_HEIGHT, MIN_HALF_WIDTH / aspect)
    this.camera.left = -halfH * aspect
    this.camera.right = halfH * aspect
    this.camera.top = halfH
    this.camera.bottom = -halfH
    this.camera.near = 0.1
    this.camera.far = 200
    this.camera.zoom = this.zoom
    this.camera.updateProjectionMatrix()
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    this.zoom = Math.min(1.8, Math.max(0.55, this.zoom * Math.exp(-e.deltaY * 0.0012)))
    this.camera.zoom = this.zoom
    this.camera.updateProjectionMatrix()
  }

  private tick = (time: number) => {
    this.timer.update(time)
    const dt = Math.min(this.timer.getDelta(), 1 / 20)
    const elapsed = this.timer.getElapsed()

    this.updateAvatar(dt, elapsed)
    this.updateRoom()
    this.updateFocus(dt)
    this.updateCamera(dt)
    for (const fn of this.ctx.animated) fn(elapsed, dt)

    this.renderer.render(this.scene, this.camera)
  }

  private updateAvatar(dt: number, elapsed: number) {
    const axis = this.input.axis()
    this.move.set(0, 0, 0).addScaledVector(SCREEN_RIGHT, axis.x).addScaledVector(SCREEN_UP, axis.y)
    const moving = this.move.lengthSq() > 0
    if (moving) {
      this.move.normalize()
      const speed = this.input.isRunning ? RUN_SPEED : WALK_SPEED
      this.pos.x += this.move.x * speed * dt
      this.pos.z += this.move.z * speed * dt
      resolveCollisions(this.pos, AVATAR_RADIUS, this.ctx.boxes, this.ctx.circles)
      this.avatar.faceTowards(Math.atan2(this.move.x, this.move.z), dt)
    }
    this.avatar.root.position.set(this.pos.x, 0, this.pos.z)
    this.avatar.update(dt, moving ? (this.input.isRunning ? 1 : 0.75) : 0, elapsed)
  }

  private updateRoom() {
    const room = (Object.values(this.layout.rooms).find((r) => rectContains(r.rect, this.pos.x, this.pos.z))?.id ??
      null) as RoomId | null
    if (room && room !== this.currentRoom) {
      this.currentRoom = room
      this.callbacks.onRoomChange?.(room)
    }
  }

  private updateFocus(dt: number) {
    let best: Interactable | null = null
    let bestDist = Infinity
    for (const it of this.ctx.interactables) {
      const d = Math.hypot(it.x - this.pos.x, it.z - this.pos.z)
      if (d <= it.reach && d < bestDist) {
        best = it
        bestDist = d
      }
    }
    if (best !== this.focused) {
      this.focused = best
      this.callbacks.onFocusChange?.(best ? best.target : null)
    }
    const k = Math.min(1, dt * 8)
    for (const it of this.ctx.interactables) {
      it.focus += ((it === best ? 1 : 0) - it.focus) * k
      for (const g of it.glow) g.material.emissiveIntensity = g.base + it.focus * 1.6
    }
  }

  private updateCamera(dt: number) {
    const k = 1 - Math.exp(-CAMERA_LERP * dt)
    this.cameraFocus.x += (this.pos.x - this.cameraFocus.x) * k
    this.cameraFocus.z += (this.pos.z - this.cameraFocus.z) * k
    this.camera.position.copy(this.cameraFocus).add(CAMERA_OFFSET)
    this.camera.lookAt(this.cameraFocus)

    this.sun.position.copy(this.cameraFocus).add(SUN_OFFSET)
    this.sun.target.position.copy(this.cameraFocus)
  }
}

