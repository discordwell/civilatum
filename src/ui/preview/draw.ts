// Shared drawing vocabulary: fonts, the palette, text helpers.
import { TERRAIN } from './world'
import type { World } from './world'

export type Ctx = CanvasRenderingContext2D

// Canvas cannot set Recursive's MONO axis, so debug text uses the system monospace: an agent's console look.
export const SANS = '"Public Sans Variable", "Public Sans", system-ui, sans-serif'
export const WIDE = '"Anybody Variable", "Anybody", system-ui, sans-serif'
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
export const SERIF = '"Times New Roman", Times, serif'
export const SYSTEM = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif'

export function font(ctx: Ctx, px: number, weight: number | string, family: string): void {
  ctx.font = `${weight} ${Math.max(6, Math.round(px * 10) / 10)}px ${family}`
}

/** The game's own palette: a soft risograph map under a fog of deep indigo. */
export const PAL = {
  void: '#16132e',
  fogStripe: '#221d48',
  grid: 'rgba(10, 10, 30, 0.32)',
  sand: '#f1dc9a',
  river: '#7fd0ff',
  riverBed: '#2559b0',
  cream: '#fff6d8',
  ink: '#2a1d0e',
  gold: '#ffd166',
  goldDeep: '#d39a26',
  barTop: '#3a6b6b',
  barBottom: '#1f3f45',
  barEdge: '#c9a34a',
  magenta: '#ff2bd6',
}

export const TERRAIN_FILL: Record<number, string> = {
  [TERRAIN.deep]: '#2a62c4',
  [TERRAIN.coast]: '#3f86dc',
  [TERRAIN.plains]: '#86c86e',
  [TERRAIN.forest]: '#3a8a5e',
  [TERRAIN.hills]: '#cfa45e',
  [TERRAIN.mountains]: '#8c7bb0',
  [TERRAIN.desert]: '#ecc871',
}

export function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** Shorten text with an ellipsis until it fits. */
export function fit(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1)
  return `${s}…`
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

/** Mix two #rrggbb colours into another #rrggbb, so mixes can be mixed again. */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number): number => Math.round(lerp((pa >> shift) & 255, (pb >> shift) & 255, clamp(t, 0, 1)))
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}

/** Where a unit stands on a ping-pong path at time t: one hop per step, then a short wait, like a turn. */
export function walkPath(world: World, path: number[], t: number, phase: number, step = 1.15): { x: number; y: number; hex: number; hop: number } {
  const { cx, cy, R } = world
  const S = path.length - 1
  if (S <= 0) return { x: cx[path[0] ?? 0]!, y: cy[path[0] ?? 0]!, hex: path[0] ?? 0, hop: 0 }
  const u = t / step + phase
  const k = Math.floor(u)
  const f = u - k
  const cyc = 2 * S
  const m = ((k % cyc) + cyc) % cyc
  const a = m < S ? m : cyc - m
  const b = m < S ? m + 1 : cyc - m - 1
  const e = easeInOut(clamp(f / 0.45, 0, 1))
  const ia = path[a]!
  const ib = path[b]!
  const hop = Math.sin(e * Math.PI)
  return { x: lerp(cx[ia]!, cx[ib]!, e), y: lerp(cy[ia]!, cy[ib]!, e) - hop * R * 0.14, hex: e < 0.5 ? ia : ib, hop }
}

/** Stroke a smooth curve through hex centres (quadratic segments through the midpoints). */
export function smoothPath(ctx: Ctx, pts: [number, number][]): void {
  if (pts.length === 0) return
  ctx.moveTo(pts[0]![0], pts[0]![1])
  if (pts.length === 2) {
    ctx.lineTo(pts[1]![0], pts[1]![1])
    return
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]!
    const [nx, ny] = pts[i + 1]!
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
  }
  const last = pts[pts.length - 1]!
  ctx.lineTo(last[0], last[1])
}

export function centers(world: World, path: number[]): [number, number][] {
  return path.map((i) => [world.cx[i]!, world.cy[i]!])
}
