import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { CVData, Locale } from '../../types/cv'
import { Avatar } from './Avatar'
import { buildWorld, type BuildContext, type Interactable } from './builders'
import { resolveCollisions } from './collision'
import { detailBlocks, drawDetail } from './detail'
import { Input } from './Input'
import { LabelTexture } from './labels'
import { computeLayout, rectContains, type WorldLayout } from './layout'
import { sameTarget, type InteractTarget, type MoveDir, type RoomId, type WorldCallbacks, type WorldLabels } from './types'

const AVATAR_RADIUS = 0.45
const WALK_SPEED = 9
const RUN_SPEED = 14
/** Max distance moved per collision step, smaller than wall thickness to avoid tunneling. */
const MAX_STEP = 0.2
const CAMERA_DISTANCE = 60
const ISO_DIR = new Vector3(1, 1.2, 1).normalize()
const FOLLOW_RATE = 6
const INSPECT_RATE = 5
/** Slight elevation keeps a hint of depth while looking at a board almost head-on. */
const INSPECT_ELEVATION = 0.1
/** Fraction of the viewport the inspected board fills. */
const INSPECT_FILL = 0.72
const SUN_OFFSET = new Vector3(-10, 20, 7)
const MIN_HALF_HEIGHT = 9.5
const MIN_HALF_WIDTH = 7.5
/** A pointer press counts as a click/tap only if it barely moved and was short. */
const CLICK_MAX_MOVE = 8
const CLICK_MAX_MS = 500
const DETAIL_TEXTURE_SIZE = 1600

// Screen-space movement mapped onto the ground plane as seen by the isometric camera.
const SCREEN_UP = new Vector3(-1, 0, -1).normalize()
const SCREEN_RIGHT = new Vector3(1, 0, -1).normalize()
const WORLD_UP = new Vector3(0, 1, 0)

export interface WorldEngineOptions {
  cv: CVData
  locale: Locale
  labels: WorldLabels
  callbacks?: WorldCallbacks
}

/** State of the board currently shown up close, with what is needed to restore it. */
interface Inspection {
  it: Interactable
  detail: LabelTexture
  summaryMap: Texture | null
  center: Vector3
  normal: Vector3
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
  private readonly pos: { x: number; z: number }
  private readonly move = new Vector3()
  private readonly raycaster = new Raycaster()
  private readonly pointer = new Vector2()
  private readonly hitAreas: Object3D[]
  /** Dark plane drawn behind the inspected board to make it pop. */
  private readonly backdrop: Mesh<PlaneGeometry, MeshBasicMaterial>
  // Smoothed camera state; goals depend on the mode (follow avatar / inspect board).
  private readonly camFocus = new Vector3()
  private readonly camDir = ISO_DIR.clone()
  private readonly goalFocus = new Vector3()
  private readonly goalDir = new Vector3()
  private camLogZoom = 0
  private baseHalfHeight = MIN_HALF_HEIGHT
  private aspect = 1
  private callbacks: WorldCallbacks
  private currentRoom: RoomId | null = null
  private focused: Interactable | null = null
  private hovered: Interactable | null = null
  private inspection: Inspection | null = null
  private inspectAmount = 0
  private pointerDirty = false
  private pointerDown: { x: number; y: number; t: number } | null = null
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
    this.hitAreas = this.ctx.interactables.flatMap((it) => it.hitAreas)

    this.backdrop = new Mesh(
      new PlaneGeometry(400, 400),
      new MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        side: DoubleSide,
      }),
    )
    this.backdrop.renderOrder = 999
    this.backdrop.visible = false

    this.scene.add(root, this.avatar.root, this.backdrop)
    this.scene.updateMatrixWorld(true)

    this.pos = { ...this.layout.spawn }
    this.avatar.root.position.set(this.pos.x, 0, this.pos.z)
    this.avatar.root.rotation.y = Math.PI / 4
    this.camFocus.set(this.pos.x, 0, this.pos.z)

    this.input = new Input(() => this.interact())
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointerup', this.onPointerUp)
    canvas.addEventListener('pointerleave', this.onPointerLeave)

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
    this.inspection?.detail.redraw()
  }

  /** Enables/disables avatar controls (e.g. while an object is inspected). */
  setInputEnabled(enabled: boolean) {
    this.input.enabled = enabled
    if (!enabled) {
      this.input.reset()
      this.setHovered(null)
    }
  }

  setVirtualInput(dir: MoveDir, pressed: boolean) {
    this.input.setVirtual(dir, pressed)
  }

  /** Moves the avatar to the entrance of a room; the camera glides there. */
  teleport(room: RoomId) {
    const { rect } = this.layout.rooms[room]
    const spots: Record<RoomId, { x: number; z: number; yaw: number }> = {
      hub: { ...this.layout.spawn, yaw: Math.PI },
      experience: { x: rect.x + rect.w / 2 - 2.2, z: rect.z + 1.8, yaw: -Math.PI / 2 },
      skills: { x: rect.x - rect.w / 2 + 2.2, z: rect.z, yaw: Math.PI / 2 },
      projects: { x: rect.x, z: rect.z + rect.d / 2 - 2, yaw: Math.PI },
      clients: { x: rect.x, z: rect.z - rect.d / 2 + 2, yaw: 0 },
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

  /**
   * Zooms the camera onto an object's board and redraws it with the full details
   * (`null` returns to the avatar). Switching target glides from board to board.
   */
  inspect(target: InteractTarget | null) {
    if (sameTarget(target, this.inspection?.it.target ?? null)) return
    this.endInspection()
    if (!target) return
    const it = this.ctx.interactables.find((i) => sameTarget(i.target, target))
    if (!it) return

    const { w, h } = it.boardSize
    const cw = Math.round(w >= h ? DETAIL_TEXTURE_SIZE : (DETAIL_TEXTURE_SIZE * w) / h)
    const ch = Math.round(w >= h ? (DETAIL_TEXTURE_SIZE * h) / w : DETAIL_TEXTURE_SIZE)
    const detail = new LabelTexture(cw, ch, (g, dw, dh) =>
      drawDetail(g, dw, dh, it.accent, detailBlocks(this.ctx.cv, it.target, this.ctx.state.locale, this.ctx.state.labels)),
    )
    detail.texture.anisotropy = this.ctx.anisotropy

    const board = it.board
    const material = board.material
    const summaryMap = material.map
    material.map = detail.texture
    // Draw the board above everything else (and above the backdrop) while inspected.
    material.transparent = true
    material.depthTest = false
    material.depthWrite = false
    material.needsUpdate = true
    board.renderOrder = 1000

    const center = board.getWorldPosition(new Vector3())
    const normal = board.getWorldDirection(new Vector3())
    this.backdrop.position.copy(center).addScaledVector(normal, -0.05)
    this.backdrop.lookAt(center.clone().add(normal))

    this.inspection = { it, detail, summaryMap, center, normal }
    this.setHovered(null)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.endInspection()
    this.renderer.setAnimationLoop(null)
    this.input.dispose()
    this.resizeObserver.disconnect()
    this.timer.dispose()
    const canvas = this.renderer.domElement
    canvas.removeEventListener('wheel', this.onWheel)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointerup', this.onPointerUp)
    canvas.removeEventListener('pointerleave', this.onPointerLeave)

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

  private endInspection() {
    const insp = this.inspection
    if (!insp) return
    const material = insp.it.board.material
    material.map = insp.summaryMap
    material.transparent = false
    material.depthTest = true
    material.depthWrite = true
    material.needsUpdate = true
    insp.it.board.renderOrder = 0
    insp.detail.dispose()
    this.inspection = null
  }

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
    this.aspect = w / h
    this.baseHalfHeight = Math.max(MIN_HALF_HEIGHT, MIN_HALF_WIDTH / this.aspect)
    this.camera.left = -this.baseHalfHeight * this.aspect
    this.camera.right = this.baseHalfHeight * this.aspect
    this.camera.top = this.baseHalfHeight
    this.camera.bottom = -this.baseHalfHeight
    this.camera.near = 0.1
    this.camera.far = 200
    this.camera.updateProjectionMatrix()
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (this.inspection) return
    this.zoom = Math.min(1.8, Math.max(0.55, this.zoom * Math.exp(-e.deltaY * 0.0012)))
  }

  private setPointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
  }

  /** Interactive object under the pointer, if any. */
  private pick(): Interactable | null {
    this.raycaster.setFromCamera(this.pointer, this.camera)
    for (const hit of this.raycaster.intersectObjects(this.hitAreas, true)) {
      const index = hit.object.userData.interactableIndex as number | undefined
      if (index !== undefined) return this.ctx.interactables[index]
    }
    return null
  }

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.setPointer(e)
    this.pointerDirty = true
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() }
  }

  private onPointerUp = (e: PointerEvent) => {
    const down = this.pointerDown
    this.pointerDown = null
    if (!down) return
    const isClick =
      Math.hypot(e.clientX - down.x, e.clientY - down.y) < CLICK_MAX_MOVE && performance.now() - down.t < CLICK_MAX_MS
    if (!isClick) return
    this.setPointer(e)

    if (this.inspection) {
      // Clicking anywhere but the inspected board goes back to exploring.
      this.raycaster.setFromCamera(this.pointer, this.camera)
      if (this.raycaster.intersectObject(this.inspection.it.board, false).length === 0) this.callbacks.onDismiss?.()
      return
    }
    if (!this.input.enabled) return
    const hit = this.pick()
    if (hit) this.callbacks.onInteract?.(hit.target)
  }

  private onPointerLeave = () => {
    this.pointerDirty = false
    this.setHovered(null)
  }

  private setHovered(it: Interactable | null) {
    if (it === this.hovered) return
    this.hovered = it
    this.renderer.domElement.style.cursor = it ? 'pointer' : ''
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
      const distance = (this.input.isRunning ? RUN_SPEED : WALK_SPEED) * dt
      const steps = Math.ceil(distance / MAX_STEP)
      for (let i = 0; i < steps; i++) {
        this.pos.x += (this.move.x * distance) / steps
        this.pos.z += (this.move.z * distance) / steps
        resolveCollisions(this.pos, AVATAR_RADIUS, this.ctx.boxes, this.ctx.circles)
      }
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
    if (this.pointerDirty) {
      this.pointerDirty = false
      this.setHovered(this.input.enabled && !this.inspection ? this.pick() : null)
    }
    const k = Math.min(1, dt * 8)
    for (const it of this.ctx.interactables) {
      const active = it === best || it === this.hovered || it === this.inspection?.it
      it.focus += ((active ? 1 : 0) - it.focus) * k
      for (const g of it.glow) g.material.emissiveIntensity = g.base + it.focus * 1.6
    }
  }

  private updateCamera(dt: number) {
    const insp = this.inspection
    let goalLogZoom: number
    if (insp) {
      const { w, h } = insp.it.boardSize
      const halfHeight = Math.max(h / 2, w / 2 / this.aspect) / INSPECT_FILL
      goalLogZoom = Math.log(this.baseHalfHeight / halfHeight)
      // Nudge the board up a little so the bottom HUD bar does not cover it.
      this.goalFocus.copy(insp.center).addScaledVector(WORLD_UP, -halfHeight * 0.2)
      this.goalDir
        .copy(insp.normal)
        .multiplyScalar(Math.cos(INSPECT_ELEVATION))
        .addScaledVector(WORLD_UP, Math.sin(INSPECT_ELEVATION))
        .normalize()
    } else {
      goalLogZoom = Math.log(this.zoom)
      this.goalFocus.set(this.pos.x, 0, this.pos.z)
      this.goalDir.copy(ISO_DIR)
    }

    const k = 1 - Math.exp(-(insp ? INSPECT_RATE : FOLLOW_RATE) * dt)
    this.camFocus.lerp(this.goalFocus, k)
    this.camDir.lerp(this.goalDir, k).normalize()
    this.camLogZoom += (goalLogZoom - this.camLogZoom) * k

    this.camera.zoom = Math.exp(this.camLogZoom)
    this.camera.updateProjectionMatrix()
    this.camera.position.copy(this.camFocus).addScaledVector(this.camDir, CAMERA_DISTANCE)
    this.camera.lookAt(this.camFocus)

    this.inspectAmount += ((insp ? 1 : 0) - this.inspectAmount) * Math.min(1, dt * 6)
    this.backdrop.visible = this.inspectAmount > 0.01
    this.backdrop.material.opacity = 0.78 * this.inspectAmount

    this.sun.position.copy(this.camFocus).add(SUN_OFFSET)
    this.sun.target.position.copy(this.camFocus)
  }
}
