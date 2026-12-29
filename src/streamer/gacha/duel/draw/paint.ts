import { dot, INK } from '../../bigwinFace'

export type Pen = CanvasRenderingContext2D
type Paint = string | CanvasGradient

export function shape(c: Pen, path: string | Path2D, fill: Paint, width = 0.06, line = INK): void {
  const p = typeof path === 'string' ? new Path2D(path) : path
  c.fillStyle = fill
  c.fill(p)
  if (width) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke(p)
  }
}

export function stroke(c: Pen, path: string | Path2D, width: number, line: Paint = INK): void {
  c.lineWidth = width
  c.strokeStyle = line
  c.stroke(typeof path === 'string' ? new Path2D(path) : path)
}

export function spot(c: Pen, x: number, y: number, rx: number, ry: number, fill: Paint): void {
  dot(c, x, y, rx, ry)
  c.fillStyle = fill
  c.fill()
}

export function wash(c: Pen, top: number, bottom: number, ...colors: string[]): CanvasGradient {
  const g = c.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

export function ramp(x: number, from = 0, to = 1): number {
  return Math.max(0, Math.min(1, (x - from) / (to - from)))
}

export function ease(x: number, from = 0, to = 1): number {
  const u = ramp(x, from, to)
  return u * u * (3 - 2 * u)
}
