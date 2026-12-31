import { CanvasTexture, SRGBColorSpace } from 'three'

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

const FONT_STACK = "'Inter', 'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif"

export const font = (weight: number, px: number) => `${weight} ${px}px ${FONT_STACK}`

/**
 * A canvas-backed texture whose content can be redrawn (e.g. on locale change)
 * without rebuilding the mesh that uses it.
 */
export class LabelTexture {
  readonly texture: CanvasTexture
  private readonly ctx: CanvasRenderingContext2D
  private readonly draw: DrawFn

  constructor(width: number, height: number, draw: DrawFn) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.draw = draw
    this.texture = new CanvasTexture(canvas)
    this.texture.colorSpace = SRGBColorSpace
    this.redraw()
  }

  redraw() {
    const { canvas } = this.ctx
    this.ctx.clearRect(0, 0, canvas.width, canvas.height)
    this.ctx.save()
    this.draw(this.ctx, canvas.width, canvas.height)
    this.ctx.restore()
    this.texture.needsUpdate = true
  }

  dispose() {
    this.texture.dispose()
  }
}

export function hex(color: number, alpha = 1): string {
  const r = (color >> 16) & 255
  const g = (color >> 8) & 255
  const b = color & 255
  return alpha === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Splits text into lines that fit `maxWidth`, truncating with an ellipsis after `maxLines`. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = Infinity): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
    kept[maxLines - 1] = `${last.trimEnd()}…`
    return kept
  }
  return lines
}

/** Largest font size (down to `min`) at which `text` fits on one line. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  max: number,
  min: number,
  maxWidth: number,
): number {
  let size = max
  ctx.font = font(weight, size)
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 2
    ctx.font = font(weight, size)
  }
  return size
}

/** Draws `text` on a single line, shrinking it to fit and truncating as a last resort. */
export function drawFittedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  weight: number,
  max: number,
  min: number,
  maxWidth: number,
) {
  fitFont(ctx, text, weight, max, min, maxWidth)
  const [line] = wrapText(ctx, text, maxWidth, 1)
  ctx.fillText(line, x, y)
}
