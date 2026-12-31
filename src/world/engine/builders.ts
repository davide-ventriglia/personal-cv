import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  GridHelper,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  TorusKnotGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { sortExperiencesAsc } from '../../lib/cv'
import type { CVData, Locale } from '../../types/cv'
import type { BoxCollider, CircleCollider } from './collision'
import { clientHue, drawClientLogo } from './detail'
import { drawFittedLine, font, hex, LabelTexture, roundRect, wrapText, type DrawFn } from './labels'
import {
  CLIENT_SPACING,
  DOOR_WIDTH,
  EXPERIENCE_SPACING,
  PROJECT_SPACING,
  projectGrid,
  SKILL_CELL,
  skillGrid,
  WALL_HEIGHT,
  WALL_THICKNESS,
  type CorridorLayout,
  type Rect,
  type RoomLayout,
  type Side,
  type WorldLayout,
} from './layout'
import type { InteractTarget, WorldLabels } from './types'

/** Props face the isometric camera, which looks from +X +Z. */
const FACE_CAMERA = Math.PI / 4
const AVATAR_REACH = 1.6

export interface Interactable {
  target: InteractTarget
  x: number
  z: number
  /** Max distance between avatar and object center to open it. */
  reach: number
  /** Objects hit-tested by the pointer raycaster. */
  hitAreas: Object3D[]
  /** Emissive materials boosted while the object is focused. */
  glow: { material: MeshStandardMaterial; base: number }[]
  focus: number
  /** In-world board that shows the full details when the object is inspected. */
  board: Mesh<PlaneGeometry, MeshBasicMaterial>
  boardSize: { w: number; h: number }
  accent: number
}

export interface BuildContext {
  root: Group
  cv: CVData
  state: { locale: Locale; labels: WorldLabels }
  boxes: BoxCollider[]
  circles: CircleCollider[]
  labels: LabelTexture[]
  textures: CanvasTexture[]
  interactables: Interactable[]
  animated: ((elapsed: number, dt: number) => void)[]
  anisotropy: number
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const mix = (a: number, b: number, t: number) => new Color(a).lerp(new Color(b), t).getHex()

function std(color: number, opts: Partial<{ emissive: number; emissiveIntensity: number; flat: boolean; roughness: number }> = {}) {
  return new MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.7,
    metalness: 0.05,
    flatShading: opts.flat ?? false,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  })
}

function mesh(geometry: BufferGeometry, material: Material | Material[], shadows = true) {
  const m = new Mesh(geometry, material)
  m.castShadow = shadows
  m.receiveShadow = true
  return m
}

function label(ctx: BuildContext, width: number, height: number, draw: DrawFn): LabelTexture {
  const l = new LabelTexture(width, height, draw)
  l.texture.anisotropy = ctx.anisotropy
  ctx.labels.push(l)
  return l
}

/** Vertical plane showing a canvas label, unaffected by lighting so text stays crisp. */
function screen(tex: LabelTexture, w: number, h: number, transparent = false) {
  return new Mesh(
    new PlaneGeometry(w, h),
    new MeshBasicMaterial({ map: tex.texture, toneMapped: false, transparent }),
  )
}

interface InteractableSpec {
  target: InteractTarget
  x: number
  z: number
  colliderRadius: number
  hitAreas: Object3D[]
  glow: MeshStandardMaterial[]
  board: Mesh<PlaneGeometry, MeshBasicMaterial>
  boardSize: { w: number; h: number }
  accent: number
}

function addInteractable(ctx: BuildContext, spec: InteractableSpec) {
  ctx.circles.push({ x: spec.x, z: spec.z, r: spec.colliderRadius })
  for (const area of spec.hitAreas) {
    area.traverse((o) => {
      o.userData.interactableIndex = ctx.interactables.length
    })
  }
  ctx.interactables.push({
    target: spec.target,
    x: spec.x,
    z: spec.z,
    reach: spec.colliderRadius + AVATAR_REACH,
    hitAreas: spec.hitAreas,
    glow: spec.glow.map((material) => ({ material, base: material.emissiveIntensity })),
    focus: 0,
    board: spec.board,
    boardSize: spec.boardSize,
    accent: spec.accent,
  })
}

/** Plane lying on the floor, with text running along the screen's horizontal axis. */
function floorLabel(tex: LabelTexture, w: number, h: number) {
  const m = screen(tex, w, h, true)
  m.rotation.set(-Math.PI / 2, FACE_CAMERA, 0, 'YXZ')
  return m
}

function sprite(tex: LabelTexture, w: number, h: number) {
  const s = new Sprite(new SpriteMaterial({ map: tex.texture, transparent: true, depthWrite: false, toneMapped: false }))
  s.scale.set(w, h, 1)
  s.renderOrder = 10
  return s
}

function tileTexture(ctx: BuildContext, color: number, rect: Rect): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const light = mix(color, 0xf1f5f9, 0.82)
  const dark = mix(color, 0xe2e8f0, 0.7)
  const half = size / 2
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      g.fillStyle = hex((i + j) % 2 === 0 ? light : dark)
      g.fillRect(i * half, j * half, half, half)
    }
  }
  g.strokeStyle = hex(mix(color, 0x94a3b8, 0.6), 0.55)
  g.lineWidth = 4
  g.strokeRect(0, 0, size, size)
  g.beginPath()
  g.moveTo(half, 0)
  g.lineTo(half, size)
  g.moveTo(0, half)
  g.lineTo(size, half)
  g.stroke()

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  // One canvas covers 4x4 world units, i.e. 2x2 tiles of 2 units each.
  tex.repeat.set(rect.w / 4, rect.d / 4)
  tex.anisotropy = ctx.anisotropy
  ctx.textures.push(tex)
  return tex
}

function addBox(ctx: BuildContext, x: number, z: number, w: number, d: number) {
  ctx.boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 })
}

function floatingCrystal(ctx: BuildContext, geometry: BufferGeometry, color: number, y: number, phase: number) {
  const material = std(color, { emissive: color, emissiveIntensity: 0.6, flat: true, roughness: 0.3 })
  const m = mesh(geometry, material)
  m.position.y = y
  ctx.animated.push((t) => {
    m.rotation.y = t * 0.9 + phase
    m.position.y = y + Math.sin(t * 1.6 + phase) * 0.12
  })
  return { mesh: m, material }
}

// ---------------------------------------------------------------------------
// Rooms & corridors
// ---------------------------------------------------------------------------

function wallSegments(rect: Rect, side: Side, door: boolean): Rect[] {
  const t = WALL_THICKNESS
  const horizontal = side === 'north' || side === 'south'
  const length = horizontal ? rect.w : rect.d
  const center = horizontal ? rect.x : rect.z
  const fixed =
    side === 'north'
      ? rect.z - rect.d / 2 + t / 2
      : side === 'south'
        ? rect.z + rect.d / 2 - t / 2
        : side === 'west'
          ? rect.x - rect.w / 2 + t / 2
          : rect.x + rect.w / 2 - t / 2

  const spans: [number, number][] = door
    ? [
        [center - length / 2, center - DOOR_WIDTH / 2],
        [center + DOOR_WIDTH / 2, center + length / 2],
      ]
    : [[center - length / 2, center + length / 2]]

  return spans.map(([a, b]) =>
    horizontal ? { x: (a + b) / 2, z: fixed, w: b - a, d: t } : { x: fixed, z: (a + b) / 2, w: t, d: b - a },
  )
}

function buildWall(ctx: BuildContext, r: Rect, height: number, body: Material, cap: Material) {
  const wall = mesh(new BoxGeometry(r.w, height, r.d), body)
  wall.position.set(r.x, height / 2, r.z)
  const top = mesh(new BoxGeometry(r.w + 0.04, 0.08, r.d + 0.04), cap, false)
  top.position.set(r.x, height + 0.04, r.z)
  ctx.root.add(wall, top)
  addBox(ctx, r.x, r.z, r.w, r.d)
}

function buildSlab(ctx: BuildContext, rect: Rect, color: number, thickness: number) {
  const top = new MeshStandardMaterial({ map: tileTexture(ctx, color, rect), roughness: 0.9 })
  const side = std(mix(color, 0x0f172a, 0.55), { roughness: 0.9 })
  const slab = mesh(new BoxGeometry(rect.w, thickness, rect.d), [side, side, top, side, side, side], false)
  slab.position.set(rect.x, -thickness / 2, rect.z)
  ctx.root.add(slab)
}

function roomTitle(ctx: BuildContext, room: RoomLayout) {
  const tex = label(ctx, 512, 128, (g, w, h) => {
    const text = ctx.state.labels.rooms[room.id]
    roundRect(g, 4, 4, w - 8, h - 8, (h - 8) / 2)
    g.fillStyle = hex(mix(room.color, 0x0f172a, 0.25))
    g.fill()
    g.lineWidth = 6
    g.strokeStyle = 'rgba(255,255,255,0.85)'
    g.stroke()
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    drawFittedLine(g, text.toUpperCase(), w / 2, h / 2 + 2, 800, 56, 28, w - 70)
  })
  const s = sprite(tex, 5.6, 1.4)
  return s
}

function buildRoomShell(ctx: BuildContext, room: RoomLayout) {
  const { rect, color } = room
  buildSlab(ctx, rect, color, 0.6)
  const body = std(mix(color, 0xf8fafc, 0.72), { roughness: 0.8 })
  const cap = std(color, { emissive: color, emissiveIntensity: 0.25 })
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    for (const seg of wallSegments(rect, side, room.doors.includes(side))) buildWall(ctx, seg, WALL_HEIGHT, body, cap)
  }
  if (room.id !== 'hub') {
    // The title floats above the wall opposite the entrance.
    const title = roomTitle(ctx, room)
    const atSouth = room.doors.includes('north')
    title.position.set(rect.x, 4.4, atSouth ? rect.z + rect.d / 2 - 0.6 : rect.z - rect.d / 2 + 0.6)
    ctx.root.add(title)
  }
}

function buildCorridor(ctx: BuildContext, c: CorridorLayout) {
  const { rect } = c
  buildSlab(ctx, rect, 0x64748b, 0.4)
  const body = std(0x94a3b8, { roughness: 0.6 })
  const cap = std(0xe2e8f0)
  const t = WALL_THICKNESS
  const rails: Rect[] =
    c.axis === 'x'
      ? [
          { x: rect.x, z: rect.z - rect.d / 2 + t / 2, w: rect.w, d: t },
          { x: rect.x, z: rect.z + rect.d / 2 - t / 2, w: rect.w, d: t },
        ]
      : [
          { x: rect.x - rect.w / 2 + t / 2, z: rect.z, w: t, d: rect.d },
          { x: rect.x + rect.w / 2 - t / 2, z: rect.z, w: t, d: rect.d },
        ]
  for (const r of rails) buildWall(ctx, r, 0.55, body, cap)
}

// ---------------------------------------------------------------------------
// Hub (About)
// ---------------------------------------------------------------------------

function buildHub(ctx: BuildContext, layout: WorldLayout) {
  const hub = layout.rooms.hub
  const { profile } = ctx.cv
  const color = hub.color

  // Welcome monolith.
  const group = new Group()
  const mx = hub.rect.x
  const mz = hub.rect.z - 3.5
  group.position.set(mx, 0, mz)
  group.rotation.y = FACE_CAMERA

  const base = mesh(new CylinderGeometry(2.3, 2.5, 0.3, 8), std(mix(color, 0x0f172a, 0.5), { flat: true }))
  base.position.y = 0.15
  const slab = mesh(new BoxGeometry(3.4, 3.9, 0.45), std(0x1e293b, { roughness: 0.4 }))
  slab.position.y = 0.3 + 1.95

  const tex = label(ctx, 620, 700, (g, w, h) => {
    const { locale, labels } = ctx.state
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#0f172a')
    grad.addColorStop(1, '#134e4a')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.strokeStyle = hex(color)
    g.lineWidth = 10
    g.strokeRect(5, 5, w - 10, h - 10)

    const pad = 44
    g.textBaseline = 'alphabetic'
    g.fillStyle = hex(color)
    g.font = font(700, 24)
    g.fillText(labels.rooms.hub.toUpperCase(), pad, 72)

    g.fillStyle = '#ffffff'
    drawFittedLine(g, profile.name, pad, 140, 800, 64, 34, w - pad * 2)

    g.fillStyle = '#5eead4'
    g.font = font(600, 32)
    let y = 192
    for (const line of wrapText(g, profile.role[locale], w - pad * 2, 2)) {
      g.fillText(line, pad, y)
      y += 40
    }

    g.fillStyle = '#cbd5e1'
    g.font = font(500, 24)
    y += 8
    g.fillText(profile.location[locale], pad, y)
    y += 34
    drawFittedLine(g, profile.email, pad, y, 500, 24, 16, w - pad * 2)

    y += 26
    g.fillStyle = hex(color, 0.6)
    g.fillRect(pad, y, w - pad * 2, 3)
    y += 44

    g.fillStyle = '#e2e8f0'
    g.font = font(400, 25)
    const maxLines = Math.floor((h - pad - y) / 34) + 1
    for (const line of wrapText(g, profile.bio[locale], w - pad * 2, maxLines)) {
      g.fillText(line, pad, y)
      y += 34
    }
  })
  const board = screen(tex, 3.1, 3.5)
  board.position.set(0, slab.position.y, 0.23)

  const ring = mesh(new TorusGeometry(1.1, 0.07, 6, 40), std(color, { emissive: color, emissiveIntensity: 0.8 }))
  ring.position.y = 5.7
  const crystal = floatingCrystal(ctx, new IcosahedronGeometry(0.45, 0), color, 5.7, 0)
  ctx.animated.push((t) => {
    ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.8) * 0.35
    ring.rotation.y = t * 0.6
  })

  group.add(base, slab, board, ring, crystal.mesh)
  ctx.root.add(group)
  addInteractable(ctx, {
    target: { kind: 'about' },
    x: mx,
    z: mz,
    colliderRadius: 2.1,
    hitAreas: [group],
    glow: [crystal.material, ring.material as MeshStandardMaterial],
    board,
    boardSize: { w: 3.1, h: 3.5 },
    accent: color,
  })

  // Spawn pad.
  const pad = new Mesh(
    new RingGeometry(0.9, 1.15, 40),
    new MeshBasicMaterial({ color, transparent: true, opacity: 0.7, toneMapped: false }),
  )
  pad.rotation.x = -Math.PI / 2
  pad.position.set(layout.spawn.x, 0.02, layout.spawn.z)
  ctx.root.add(pad)

  // Door pylons + signs pointing to the other rooms.
  const doors: { side: Side; target: RoomLayout }[] = [
    { side: 'west', target: layout.rooms.experience },
    { side: 'east', target: layout.rooms.skills },
    { side: 'north', target: layout.rooms.projects },
    { side: 'south', target: layout.rooms.clients },
  ]
  for (const { side, target } of doors) {
    const r = hub.rect
    const horizontal = side === 'north' || side === 'south'
    const edgeX = side === 'west' ? r.x - r.w / 2 + WALL_THICKNESS / 2 : side === 'east' ? r.x + r.w / 2 - WALL_THICKNESS / 2 : r.x
    const edgeZ =
      side === 'north' ? r.z - r.d / 2 + WALL_THICKNESS / 2 : side === 'south' ? r.z + r.d / 2 - WALL_THICKNESS / 2 : r.z
    const pylonMat = std(target.color, { emissive: target.color, emissiveIntensity: 0.45, flat: true })
    for (const s of [-1, 1]) {
      const off = s * (DOOR_WIDTH / 2 + 0.25)
      const pylon = mesh(new BoxGeometry(0.5, 2.2, 0.5), pylonMat)
      pylon.position.set(edgeX + (horizontal ? off : 0), 1.1, edgeZ + (horizontal ? 0 : off))
      ctx.root.add(pylon)
    }
    const sign = roomTitle(ctx, target)
    sign.scale.set(4.4, 1.1, 1)
    sign.position.set(edgeX, 3.1, edgeZ)
    ctx.root.add(sign)
  }
}

// ---------------------------------------------------------------------------
// Experience room: one terminal per job, oldest → newest from west to east.
// ---------------------------------------------------------------------------

function buildExperienceRoom(ctx: BuildContext, room: RoomLayout) {
  const { rect, color } = room
  const items = sortExperiencesAsc(ctx.cv.experiences)
  const n = items.length
  const z = rect.z - 1.5
  const xs = items.map((_, i) => rect.x - ((n - 1) / 2) * EXPERIENCE_SPACING + i * EXPERIENCE_SPACING)

  // Timeline strip on the floor.
  if (n > 0) {
    const lineMat = std(color, { emissive: color, emissiveIntensity: 0.6 })
    const strip = mesh(new BoxGeometry(Math.max(1, (n - 1) * EXPERIENCE_SPACING + 2), 0.04, 0.16), lineMat, false)
    strip.position.set(rect.x, 0.02, rect.z + 1.2)
    ctx.root.add(strip)
  }

  const pillarMat = std(mix(color, 0x1e293b, 0.55), { roughness: 0.5 })
  const baseMat = std(0x1e293b, { flat: true })

  items.forEach((exp, i) => {
    const x = xs[i]
    const group = new Group()
    group.position.set(x, 0, z)
    group.rotation.y = FACE_CAMERA

    const base = mesh(new BoxGeometry(2.4, 0.25, 1.1), baseMat)
    base.position.y = 0.125
    const pillar = mesh(new BoxGeometry(2.15, 2.9, 0.5), pillarMat)
    pillar.position.y = 0.25 + 1.45

    const tex = label(ctx, 456, 600, (g, w, h) => {
      const { locale, labels } = ctx.state
      g.fillStyle = '#0f172a'
      g.fillRect(0, 0, w, h)
      g.fillStyle = hex(color)
      g.fillRect(0, 0, w, 92)
      g.fillStyle = '#0f172a'
      g.textBaseline = 'middle'
      const start = exp.period.start.slice(0, 4)
      const end = exp.period.end ? exp.period.end.slice(0, 4) : labels.present
      drawFittedLine(g, `${start} – ${end}`, 28, 48, 800, 40, 22, w - 56)

      g.textBaseline = 'alphabetic'
      g.fillStyle = '#ffffff'
      g.font = font(800, 40)
      let y = 150
      for (const line of wrapText(g, exp.company, w - 56, 3)) {
        g.fillText(line, 28, y)
        y += 46
      }
      g.fillStyle = '#fcd34d'
      g.font = font(600, 28)
      y += 6
      for (const line of wrapText(g, exp.role[locale], w - 56, 3)) {
        g.fillText(line, 28, y)
        y += 36
      }
      g.fillStyle = '#94a3b8'
      g.font = font(500, 22)
      y += 4
      g.fillText(exp.location[locale], 28, y)

      // Tag chips anchored to the bottom.
      g.font = font(600, 20)
      const rows: string[][] = [[]]
      let rowW = 0
      for (const tag of exp.tags) {
        const tw = g.measureText(tag).width + 24
        if (rowW + tw > w - 56 && rows[rows.length - 1].length) {
          rows.push([])
          rowW = 0
        }
        rows[rows.length - 1].push(tag)
        rowW += tw + 8
      }
      const shown = rows.slice(-3)
      let ty = h - 28 - shown.length * 38
      for (const row of shown) {
        let tx = 28
        for (const tag of row) {
          const tw = g.measureText(tag).width + 24
          roundRect(g, tx, ty, tw, 30, 8)
          g.fillStyle = '#1e293b'
          g.fill()
          g.fillStyle = '#e2e8f0'
          g.textBaseline = 'middle'
          g.fillText(tag, tx + 12, ty + 16)
          tx += tw + 8
        }
        ty += 38
      }
    })
    const board = screen(tex, 1.9, 2.5)
    board.position.set(0, pillar.position.y + 0.05, 0.26)

    const crystal = floatingCrystal(ctx, new OctahedronGeometry(0.3, 0), color, 3.7, i * 1.3)
    group.add(base, pillar, board, crystal.mesh)
    ctx.root.add(group)
    addInteractable(ctx, {
      target: { kind: 'experience', id: exp.id },
      x,
      z,
      colliderRadius: 1.25,
      hitAreas: [group],
      glow: [crystal.material],
      board,
      boardSize: { w: 1.9, h: 2.5 },
      accent: color,
    })

    // Timeline node + year engraved on the floor.
    const node = mesh(new CylinderGeometry(0.28, 0.28, 0.06, 20), std(color, { emissive: color, emissiveIntensity: 0.8 }), false)
    node.position.set(x, 0.03, rect.z + 1.2)
    const yearTex = label(ctx, 256, 96, (g, w, h) => {
      g.fillStyle = hex(mix(color, 0x78350f, 0.45))
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = font(800, 64)
      g.fillText(exp.period.start.slice(0, 4), w / 2, h / 2 + 4)
    })
    const year = floorLabel(yearTex, 1.7, 0.64)
    year.position.set(x, 0.02, rect.z + 2.1)
    ctx.root.add(node, year)
  })
}

// ---------------------------------------------------------------------------
// Skill lab: one hexagonal platform per category, one block per skill (height = level).
// ---------------------------------------------------------------------------

const CATEGORY_COLORS = [0x8b5cf6, 0xec4899, 0x6366f1, 0x06b6d4, 0xa855f7, 0xf43f5e]

function buildSkillLab(ctx: BuildContext, room: RoomLayout) {
  const { rect } = room
  const cats = ctx.cv.skills
  const { cols, rows } = skillGrid(cats.length)
  const back = new Vector3(-1, 0, -1).normalize()

  cats.forEach((cat, i) => {
    const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length]
    const c = i % cols
    const r = Math.floor(i / cols)
    const cx = rect.x - ((cols - 1) / 2) * SKILL_CELL + c * SKILL_CELL
    const cz = rect.z - ((rows - 1) / 2) * SKILL_CELL + r * SKILL_CELL + 0.4

    const group = new Group()
    group.position.set(cx, 0, cz)
    const platform = mesh(new CylinderGeometry(2.6, 2.85, 0.35, 6), std(mix(color, 0x1e293b, 0.35), { flat: true }))
    platform.position.y = 0.175
    const rim = mesh(new CylinderGeometry(2.62, 2.62, 0.06, 6), std(color, { emissive: color, emissiveIntensity: 0.5 }), false)
    rim.position.y = 0.36
    group.add(platform, rim)

    const blockMat = std(mix(color, 0xffffff, 0.35), { flat: true, roughness: 0.45 })
    cat.skills.forEach((skill, k) => {
      const angle = (k / cat.skills.length) * Math.PI * 2 + Math.PI / 4
      const h = 0.25 + skill.level * 0.38
      const block = mesh(new BoxGeometry(0.62, h, 0.62), blockMat)
      block.position.set(Math.cos(angle) * 1.65, 0.39 + h / 2, Math.sin(angle) * 1.65)
      block.rotation.y = -angle
      group.add(block)
    })

    const crystal = floatingCrystal(ctx, new IcosahedronGeometry(0.42, 0), color, 2.9, i)
    group.add(crystal.mesh)

    // Sign board listing the category's skills, standing behind the platform.
    const tex = label(ctx, 640, 480, (g, w, h) => {
      const { locale, labels } = ctx.state
      g.fillStyle = '#0f172a'
      g.fillRect(0, 0, w, h)
      g.fillStyle = hex(color)
      g.fillRect(0, 0, w, 96)
      g.fillStyle = '#ffffff'
      g.textBaseline = 'middle'
      drawFittedLine(g, cat.name[locale].toUpperCase(), 32, 50, 800, 48, 26, w - 64)

      const rowH = Math.min(64, (h - 120) / Math.max(1, cat.skills.length))
      let y = 120 + rowH / 2
      for (const skill of cat.skills) {
        g.fillStyle = '#f1f5f9'
        g.textAlign = 'left'
        drawFittedLine(g, skill.name, 32, y, 600, 30, 18, w - 330)
        g.fillStyle = '#94a3b8'
        g.font = font(500, 22)
        g.textAlign = 'right'
        g.fillText(labels.years(skill.years), w - 190, y)
        for (let d = 0; d < 5; d++) {
          g.beginPath()
          g.arc(w - 160 + d * 28, y, 9, 0, Math.PI * 2)
          g.fillStyle = d < skill.level ? hex(color) : '#334155'
          g.fill()
        }
        y += rowH
      }
      g.textAlign = 'left'
    })
    const sign = new Group()
    const sx = cx + back.x * 3.3
    const sz = cz + back.z * 3.3
    sign.position.set(sx, 0, sz)
    sign.rotation.y = FACE_CAMERA
    const postMat = std(0x334155)
    for (const s of [-1, 1]) {
      const post = mesh(new BoxGeometry(0.14, 2.4, 0.14), postMat)
      post.position.set(s * 1.45, 1.2, -0.05)
      sign.add(post)
    }
    const board = screen(tex, 3.2, 2.4)
    board.position.y = 3.3
    const frame = mesh(new BoxGeometry(3.32, 2.52, 0.08), postMat)
    frame.position.set(0, 3.3, -0.05)
    sign.add(frame, board)
    ctx.root.add(group, sign)
    ctx.circles.push({ x: sx, z: sz, r: 0.4 })

    addInteractable(ctx, {
      target: { kind: 'skills', id: cat.id },
      x: cx,
      z: cz,
      colliderRadius: 2.8,
      hitAreas: [group, sign],
      glow: [crystal.material],
      board,
      boardSize: { w: 3.2, h: 2.4 },
      accent: color,
    })
  })
}

// ---------------------------------------------------------------------------
// Project gallery: one pedestal + rotating sculpture per project.
// ---------------------------------------------------------------------------

const SCULPTURES: (() => BufferGeometry)[] = [
  () => new IcosahedronGeometry(0.5, 0),
  () => new TorusKnotGeometry(0.3, 0.1, 64, 8),
  () => new DodecahedronGeometry(0.5, 0),
  () => new TorusGeometry(0.38, 0.15, 8, 18),
  () => new OctahedronGeometry(0.55, 0),
  () => new ConeGeometry(0.45, 0.9, 6),
]

function buildProjectGallery(ctx: BuildContext, room: RoomLayout) {
  const { rect, color } = room
  const items = ctx.cv.projects
  const { cols, rows } = projectGrid(items.length)
  const plinthMat = std(0xf1f5f9, { roughness: 0.6 })
  const plateMat = std(color, { emissive: color, emissiveIntensity: 0.25 })

  items.forEach((project, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, items.length - r * cols)
    const x = rect.x - ((inRow - 1) / 2) * PROJECT_SPACING.x + c * PROJECT_SPACING.x
    const z = rect.z - ((rows - 1) / 2) * PROJECT_SPACING.z + r * PROJECT_SPACING.z + 0.6

    const group = new Group()
    group.position.set(x, 0, z)
    group.rotation.y = FACE_CAMERA
    const plinth = mesh(new BoxGeometry(1.3, 1.1, 1.3), plinthMat)
    plinth.position.y = 0.55
    const plate = mesh(new BoxGeometry(1.46, 0.1, 1.46), plateMat)
    plate.position.y = 1.15

    const tex = label(ctx, 384, 304, (g, w, h) => {
      g.fillStyle = '#f8fafc'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = hex(color)
      g.lineWidth = 10
      g.strokeRect(5, 5, w - 10, h - 10)
      g.fillStyle = '#0f172a'
      g.textBaseline = 'alphabetic'
      drawFittedLine(g, project.title, 28, 80, 800, 50, 26, w - 56)
      g.fillStyle = hex(mix(color, 0x0f172a, 0.35))
      g.font = font(700, 30)
      g.fillText(String(project.year), 28, 124)
      g.fillStyle = '#475569'
      g.font = font(500, 23)
      let y = 176
      for (const line of wrapText(g, project.stack.join(' · '), w - 56, 3)) {
        g.fillText(line, 28, y)
        y += 32
      }
    })
    const plaque = screen(tex, 1.16, 0.92)
    plaque.position.set(0, 0.55, 0.66)

    const crystal = floatingCrystal(ctx, SCULPTURES[i % SCULPTURES.length](), color, 2.05, i * 0.8)
    const halo = new Mesh(
      new RingGeometry(1.25, 1.4, 36),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.5, toneMapped: false }),
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.02

    group.add(plinth, plate, plaque, crystal.mesh, halo)
    ctx.root.add(group)
    addInteractable(ctx, {
      target: { kind: 'project', id: project.id },
      x,
      z,
      colliderRadius: 1.0,
      hitAreas: [group],
      glow: [crystal.material],
      board: plaque,
      boardSize: { w: 1.16, h: 0.92 },
      accent: color,
    })
  })
}

// ---------------------------------------------------------------------------
// Client gallery: one easel per client with a procedural logo.
// ---------------------------------------------------------------------------

function buildClientGallery(ctx: BuildContext, room: RoomLayout) {
  const { rect, color } = room
  const items = ctx.cv.clients
  const { cols, rows } = projectGrid(items.length)
  const woodMat = std(0x334155, { roughness: 0.6 })

  items.forEach((client, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, items.length - r * cols)
    const x = rect.x - ((inRow - 1) / 2) * CLIENT_SPACING.x + c * CLIENT_SPACING.x
    const z = rect.z - ((rows - 1) / 2) * CLIENT_SPACING.z + r * CLIENT_SPACING.z + 0.4
    const brand = new Color().setHSL(clientHue(client.name) / 360, 0.7, 0.5).getHex()

    const group = new Group()
    group.position.set(x, 0, z)
    group.rotation.y = FACE_CAMERA

    for (const s of [-1, 1]) {
      const leg = mesh(new BoxGeometry(0.1, 2.6, 0.1), woodMat)
      leg.position.set(s * 0.8, 1.25, 0)
      leg.rotation.z = s * -0.06
      group.add(leg)
    }
    const backLeg = mesh(new BoxGeometry(0.1, 2.4, 0.1), woodMat)
    backLeg.position.set(0, 1.15, -0.45)
    backLeg.rotation.x = -0.3
    const shelf = mesh(new BoxGeometry(2.0, 0.08, 0.22), woodMat)
    shelf.position.set(0, 0.95, 0.06)
    const frame = mesh(new BoxGeometry(2.12, 1.64, 0.08), std(mix(color, 0x0f172a, 0.6)))
    frame.position.set(0, 1.83, 0.02)

    const tex = label(ctx, 528, 400, (g, w, h) => {
      const { locale, labels } = ctx.state
      g.fillStyle = '#f8fafc'
      g.fillRect(0, 0, w, h)
      g.fillStyle = hex(color)
      g.fillRect(0, h - 14, w, 14)
      drawClientLogo(g, client, i, 32, 32, 150)
      g.fillStyle = '#0f172a'
      g.textBaseline = 'alphabetic'
      g.font = font(800, 44)
      let y = 82
      for (const line of wrapText(g, client.name, w - 230, 2)) {
        g.fillText(line, 206, y)
        y += 48
      }
      g.fillStyle = hex(mix(color, 0x0f172a, 0.3))
      g.font = font(600, 28)
      g.fillText(wrapText(g, client.industry[locale], w - 64, 1)[0], 32, 238)
      g.fillStyle = '#475569'
      g.font = font(500, 24)
      const years = `${client.period.start.slice(0, 4)} – ${client.period.end ? client.period.end.slice(0, 4) : labels.present}`
      g.fillText(years, 32, 286)
      g.font = font(500, 21)
      let ty = 334
      for (const line of wrapText(g, client.tags.join(' · '), w - 64, 2)) {
        g.fillText(line, 32, ty)
        ty += 28
      }
    })
    const board = screen(tex, 1.96, 1.48)
    board.position.set(0, 1.83, 0.065)

    const crystal = floatingCrystal(ctx, new OctahedronGeometry(0.28, 0), brand, 3.1, i * 0.9)
    const halo = new Mesh(
      new RingGeometry(1.25, 1.4, 36),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.45, toneMapped: false }),
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.02

    group.add(backLeg, shelf, frame, board, crystal.mesh, halo)
    ctx.root.add(group)
    addInteractable(ctx, {
      target: { kind: 'client', id: client.id },
      x,
      z,
      colliderRadius: 1.1,
      hitAreas: [group],
      glow: [crystal.material],
      board,
      boardSize: { w: 1.96, h: 1.48 },
      accent: color,
    })
  })
}

// ---------------------------------------------------------------------------
// Backdrop: grid "void" and floating debris under the islands.
// ---------------------------------------------------------------------------

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function buildBackdrop(ctx: BuildContext, layout: WorldLayout) {
  const grid = new GridHelper(260, 130, 0x1e3a5f, 0x15233b)
  grid.position.y = -7
  ctx.root.add(grid)

  const rects = [...Object.values(layout.rooms).map((r) => r.rect), ...layout.corridors.map((c) => c.rect)]
  const minX = Math.min(...rects.map((r) => r.x - r.w / 2)) - 10
  const maxX = Math.max(...rects.map((r) => r.x + r.w / 2)) + 10
  const minZ = Math.min(...rects.map((r) => r.z - r.d / 2)) - 10
  const maxZ = Math.max(...rects.map((r) => r.z + r.d / 2)) + 10

  const rand = seeded(42)
  const count = 46
  const debris = new InstancedMesh(new IcosahedronGeometry(1, 0), std(0x334155, { flat: true }), count)
  const items = Array.from({ length: count }, () => ({
    pos: new Vector3(minX + rand() * (maxX - minX), -2.5 - rand() * 4, minZ + rand() * (maxZ - minZ)),
    scale: 0.25 + rand() * 0.9,
    speed: 0.2 + rand() * 0.5,
    phase: rand() * Math.PI * 2,
    axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
  }))
  const m = new Matrix4()
  const q = new Quaternion()
  const p = new Vector3()
  const s = new Vector3()
  ctx.animated.push((t) => {
    items.forEach((it, i) => {
      q.setFromAxisAngle(it.axis, t * it.speed + it.phase)
      p.copy(it.pos).setY(it.pos.y + Math.sin(t * it.speed + it.phase) * 0.4)
      s.setScalar(it.scale)
      debris.setMatrixAt(i, m.compose(p, q, s))
    })
    debris.instanceMatrix.needsUpdate = true
  })
  ctx.root.add(debris)
}

// ---------------------------------------------------------------------------

export function buildWorld(ctx: BuildContext, layout: WorldLayout) {
  for (const room of Object.values(layout.rooms)) buildRoomShell(ctx, room)
  for (const corridor of layout.corridors) buildCorridor(ctx, corridor)
  buildHub(ctx, layout)
  buildExperienceRoom(ctx, layout.rooms.experience)
  buildSkillLab(ctx, layout.rooms.skills)
  buildProjectGallery(ctx, layout.rooms.projects)
  buildClientGallery(ctx, layout.rooms.clients)
  buildBackdrop(ctx, layout)
}
