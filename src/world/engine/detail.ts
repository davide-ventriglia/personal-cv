import { formatPeriod, formatYearMonth, hasTag, sortExperiencesAsc } from '../../lib/cv'
import type { Client, CVData, Locale } from '../../types/cv'
import { font, hex, roundRect, wrapText } from './labels'
import type { InteractTarget, WorldLabels } from './types'

/**
 * Content blocks drawn on a board when it is inspected. The layout engine below
 * flows them top-to-bottom and picks the largest text scale that fits the board.
 */
export type Block =
  | { type: 'kicker'; text: string }
  | { type: 'title'; text: string }
  | { type: 'subtitle'; text: string }
  | { type: 'meta'; text: string }
  | { type: 'text'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'chips'; items: string[] }
  | { type: 'heading'; text: string }
  | { type: 'item'; text: string; meta?: string }
  | { type: 'skill'; name: string; level: number; years: string; note?: string }
  | { type: 'logo'; draw: (g: CanvasRenderingContext2D, x: number, y: number, size: number) => void }
  | { type: 'rule' }

const LINE = 1.35

function layout(
  g: CanvasRenderingContext2D,
  blocks: Block[],
  x: number,
  width: number,
  top: number,
  u: number,
  accent: number,
  draw: boolean,
): number {
  let y = top
  const text = (value: string, weight: number, size: number, color: string, maxW = width, lineH = LINE) => {
    g.font = font(weight, size * u)
    const lines = wrapText(g, value, maxW)
    if (draw) {
      g.fillStyle = color
      lines.forEach((line, i) => g.fillText(line, x, y + size * u + i * size * u * lineH))
    }
    return lines.length * size * u * lineH
  }

  for (const b of blocks) {
    g.textBaseline = 'alphabetic'
    g.textAlign = 'left'
    switch (b.type) {
      case 'kicker':
        y += text(b.text.toUpperCase(), 800, 24, hex(accent)) + 10 * u
        break
      case 'title':
        y += text(b.text, 800, 60, '#ffffff', width, 1.15) + 12 * u
        break
      case 'subtitle':
        y += text(b.text, 600, 36, hex(accent, 0.95)) + 12 * u
        break
      case 'meta':
        y += text(b.text, 500, 25, '#94a3b8') + 12 * u
        break
      case 'text':
        y += text(b.text, 400, 29, '#e2e8f0', width, 1.45) + 20 * u
        break
      case 'bullets':
        for (const item of b.items) {
          if (draw) {
            g.fillStyle = hex(accent)
            g.beginPath()
            g.arc(x + 8 * u, y + 20 * u, 6 * u, 0, Math.PI * 2)
            g.fill()
          }
          const saved = x
          x = saved + 30 * u
          const h = text(item, 400, 28, '#e2e8f0', width - 30 * u, 1.4)
          x = saved
          y += h + 10 * u
        }
        y += 10 * u
        break
      case 'chips': {
        g.font = font(600, 23 * u)
        const padX = 14 * u
        const chipH = 40 * u
        let cx = x
        for (const item of b.items) {
          const cw = g.measureText(item).width + padX * 2
          if (cx > x && cx + cw > x + width) {
            cx = x
            y += chipH + 10 * u
          }
          if (draw) {
            roundRect(g, cx, y, cw, chipH, 10 * u)
            g.fillStyle = '#1e293b'
            g.fill()
            g.lineWidth = 2 * u
            g.strokeStyle = hex(accent, 0.6)
            g.stroke()
            g.fillStyle = '#f1f5f9'
            g.textBaseline = 'middle'
            g.fillText(item, cx + padX, y + chipH / 2 + 1 * u)
            g.textBaseline = 'alphabetic'
          }
          cx += cw + 10 * u
        }
        y += chipH + 22 * u
        break
      }
      case 'heading':
        y += 8 * u
        y += text(b.text.toUpperCase(), 800, 23, hex(accent)) + 4 * u
        if (draw) {
          g.fillStyle = hex(accent, 0.45)
          g.fillRect(x, y, width, 3 * u)
        }
        y += 16 * u
        break
      case 'item':
        y += text(b.text, 600, 29, '#ffffff')
        if (b.meta) y += 4 * u + text(b.meta, 500, 23, '#94a3b8')
        y += 16 * u
        break
      case 'skill': {
        const dotsW = 5 * 26 * u
        g.font = font(500, 23 * u)
        const yearsW = g.measureText(b.years).width
        const nameW = width - dotsW - yearsW - 40 * u
        const rowTop = y
        const h = text(b.name, 700, 30, '#ffffff', nameW)
        if (draw) {
          const cy = rowTop + 20 * u
          g.font = font(500, 23 * u)
          g.fillStyle = '#94a3b8'
          g.textAlign = 'right'
          g.fillText(b.years, x + width - dotsW - 16 * u, cy + 8 * u)
          g.textAlign = 'left'
          for (let d = 0; d < 5; d++) {
            g.beginPath()
            g.arc(x + width - dotsW + 13 * u + d * 26 * u, cy, 9 * u, 0, Math.PI * 2)
            g.fillStyle = d < b.level ? hex(accent) : '#334155'
            g.fill()
          }
        }
        y += h
        if (b.note) y += 4 * u + text(b.note, 500, 21, '#94a3b8')
        y += 18 * u
        break
      }
      case 'logo': {
        const size = 120 * u
        if (draw) b.draw(g, x, y, size)
        y += size + 18 * u
        break
      }
      case 'rule':
        if (draw) {
          g.fillStyle = hex(accent, 0.5)
          g.fillRect(x, y + 8 * u, width, 3 * u)
        }
        y += 30 * u
        break
    }
  }
  return y - top
}

/** Draws a full-detail board: dark card, accent frame and auto-fitted content. */
export function drawDetail(g: CanvasRenderingContext2D, w: number, h: number, accent: number, blocks: Block[]) {
  const grad = g.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#0f172a')
  grad.addColorStop(1, '#111c33')
  g.fillStyle = grad
  g.fillRect(0, 0, w, h)
  g.fillStyle = hex(accent)
  g.fillRect(0, 0, w, Math.max(8, h * 0.012))
  g.strokeStyle = hex(accent, 0.8)
  g.lineWidth = Math.max(4, w * 0.006)
  g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth)

  const pad = Math.min(w, h) * 0.07
  const width = w - pad * 2
  const avail = h - pad * 2
  const base = w / 1000

  // Binary search for the largest scale at which the content fits the board.
  let lo = 0.25
  let hi = 1.6
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    if (layout(g, blocks, pad, width, pad, base * mid, accent, false) <= avail) lo = mid
    else hi = mid
  }
  layout(g, blocks, pad, width, pad, base * lo, accent, true)
}

// ---------------------------------------------------------------------------
// Client logos (procedural, derived from the client name)
// ---------------------------------------------------------------------------

export function clientHue(name: string): number {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

export function clientInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function drawClientLogo(g: CanvasRenderingContext2D, client: Client, index: number, x: number, y: number, size: number) {
  const h = clientHue(client.name)
  roundRect(g, x, y, size, size, size * 0.22)
  g.fillStyle = `hsl(${h} 70% 45%)`
  g.fill()

  g.fillStyle = `hsl(${(h + 40) % 360} 85% 70%)`
  const cx = x + size / 2
  const cy = y + size / 2
  const r = size * 0.3
  g.beginPath()
  switch (index % 4) {
    case 0:
      g.arc(cx, cy, r, 0, Math.PI * 2)
      break
    case 1:
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      }
      break
    case 2:
      g.moveTo(cx, cy - r)
      g.lineTo(cx + r, cy + r * 0.8)
      g.lineTo(cx - r, cy + r * 0.8)
      break
    default:
      g.moveTo(cx, cy - r)
      g.lineTo(cx + r, cy)
      g.lineTo(cx, cy + r)
      g.lineTo(cx - r, cy)
  }
  g.closePath()
  g.globalAlpha = 0.55
  g.fill()
  g.globalAlpha = 1

  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = font(800, size * 0.34)
  g.fillText(clientInitials(client.name), cx, cy + size * 0.02)
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
}

// ---------------------------------------------------------------------------
// Detail content for each kind of world object (all text comes from the CV data)
// ---------------------------------------------------------------------------

const strip = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '')

export function detailBlocks(cv: CVData, target: InteractTarget, locale: Locale, labels: WorldLabels): Block[] {
  switch (target.kind) {
    case 'about': {
      const p = cv.profile
      return [
        { type: 'kicker', text: labels.rooms.hub },
        { type: 'title', text: p.name },
        { type: 'subtitle', text: p.role[locale] },
        { type: 'meta', text: [p.location[locale], p.email, ...p.socials.map((s) => s.label)].join('  ·  ') },
        { type: 'rule' },
        { type: 'text', text: p.bio[locale] },
        { type: 'heading', text: labels.sections.education },
        ...cv.education.map((e): Block => ({
          type: 'item',
          text: e.degree[locale],
          meta: `${e.institution} · ${formatPeriod(e.period, locale, labels.present)}`,
        })),
        { type: 'heading', text: labels.sections.certifications },
        ...cv.certifications.map((c): Block => ({
          type: 'item',
          text: c.name,
          meta: `${c.issuer} · ${formatYearMonth(c.date, locale)}`,
        })),
      ]
    }
    case 'experience': {
      const e = cv.experiences.find((x) => x.id === target.id)
      if (!e) return []
      return [
        { type: 'kicker', text: `${formatPeriod(e.period, locale, labels.present)}  ·  ${e.location[locale]}` },
        { type: 'title', text: e.company },
        { type: 'subtitle', text: e.role[locale] },
        { type: 'rule' },
        { type: 'text', text: e.description[locale] },
        { type: 'bullets', items: e.highlights[locale] },
        { type: 'chips', items: e.tags },
      ]
    }
    case 'skills': {
      const cat = cv.skills.find((x) => x.id === target.id)
      if (!cat) return []
      const usage = (skill: string) =>
        [
          ...sortExperiencesAsc(cv.experiences).filter((e) => hasTag(e.tags, skill)).map((e) => e.company),
          ...cv.projects.filter((p) => hasTag(p.stack, skill)).map((p) => p.title),
          ...cv.clients.filter((c) => hasTag(c.tags, skill)).map((c) => c.name),
        ].filter((v, i, all) => all.indexOf(v) === i)
      return [
        { type: 'kicker', text: labels.rooms.skills },
        { type: 'title', text: cat.name[locale] },
        { type: 'rule' },
        ...cat.skills.map((s): Block => {
          const used = usage(s.name)
          return {
            type: 'skill',
            name: s.name,
            level: s.level,
            years: labels.years(s.years),
            note: used.length ? `${labels.usedIn}: ${used.join(', ')}` : undefined,
          }
        }),
      ]
    }
    case 'project': {
      const p = cv.projects.find((x) => x.id === target.id)
      if (!p) return []
      const links = [p.repoUrl, p.demoUrl].filter((u): u is string => !!u).map(strip)
      return [
        { type: 'kicker', text: String(p.year) },
        { type: 'title', text: p.title },
        { type: 'rule' },
        { type: 'text', text: p.description[locale] },
        { type: 'heading', text: labels.sections.stack },
        { type: 'chips', items: p.stack },
        ...(links.length ? [{ type: 'meta', text: links.join('  ·  ') } as Block] : []),
      ]
    }
    case 'client': {
      const index = cv.clients.findIndex((x) => x.id === target.id)
      const c = cv.clients[index]
      if (!c) return []
      const via = cv.experiences.find((e) => e.id === c.experienceId)?.company
      return [
        { type: 'logo', draw: (g, x, y, size) => drawClientLogo(g, c, index, x, y, size) },
        { type: 'kicker', text: c.industry[locale] },
        { type: 'title', text: c.name },
        {
          type: 'meta',
          text: [formatPeriod(c.period, locale, labels.present), via && labels.via(via)].filter(Boolean).join('  ·  '),
        },
        { type: 'rule' },
        { type: 'text', text: c.description[locale] },
        { type: 'chips', items: c.tags },
        ...(c.url ? [{ type: 'meta', text: strip(c.url) } as Block] : []),
      ]
    }
  }
}
