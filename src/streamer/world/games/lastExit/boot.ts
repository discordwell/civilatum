// The boot, 6 cells wide and 4 high. The cheese has its lower left corner and stays there. What does not fit goes over the roof, so
// the worse one packs, the higher the tower. Pure.
import { good } from './goods'

export const WIDE = 6, HIGH = 4
export interface Packed { id: string; x: number; y: number; turned: boolean; /** The tick it went in. */ tick: number }
/** What he holds up. `x`, `y`: its lower left cell; `roof`: he holds it over the roof. */
export interface Hand { id: string; x: number; y: number; turned: boolean; roof: boolean; /** The tick it came to hand; the tick the boot last shook its head, and how often so far. */ tick: number; no: number; nos: number }
export interface Boot {
  /** What is still to be packed, the next one first; and what is in. */
  left: string[]
  packed: Packed[]
  hand: Hand | null
}
/** Its cells, as it is held. */
export const cellsOf = (id: string, turned: boolean): readonly [number, number] => {
  const { cells: [w, h] } = good(id)
  return turned ? [h, w] : [w, h]
}
const CHEESE = { x: 0, y: 0, w: 2, h: 2 }

export function fits(b: Boot, id: string, x: number, y: number, turned: boolean): boolean {
  const [w, h] = cellsOf(id, turned)
  if (x < 0 || y < 0 || x + w > WIDE || y + h > HIGH) return false
  const hits = (ox: number, oy: number, ow: number, oh: number) => x < ox + ow && ox < x + w && y < oy + oh && oy < y + h
  if (hits(CHEESE.x, CHEESE.y, CHEESE.w, CHEESE.h)) return false
  return !b.packed.some((p) => hits(p.x, p.y, ...cellsOf(p.id, p.turned)))
}
/** From where it is held it falls until it lies on something. */
export function falls(b: Boot, id: string, x: number, y: number, turned: boolean): number {
  while (fits(b, id, x, y - 1, turned)) y--
  return y
}
/** The lowest room for it, and of those the leftmost. */
export function room(b: Boot, id: string, turned = false): { x: number; y: number } | null {
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) if (fits(b, id, x, y, turned) && falls(b, id, x, y, turned) === y) return { x, y }
  return null
}
function next(b: Boot, tick: number): void {
  const id = b.left.shift()
  if (!id) {
    b.hand = null
    return
  }
  const at = room(b, id)
  b.hand = { id, x: at?.x ?? 2, y: at?.y ?? HIGH, turned: false, roof: !at, tick, no: -99, nos: 0 }
}

export function newBoot(tick: number, list: readonly string[], packed: readonly (readonly [string, number, number, boolean])[] = []): Boot {
  const b: Boot = { left: [...list], packed: packed.map(([id, x, y, turned]) => ({ id, x, y, turned, tick: -999 })), hand: null }
  next(b, tick)
  return b
}

/** One cell over, or up and down. Up past the top row is over the roof. */
export function shift(b: Boot, dx: number, dy: number): void {
  const h = b.hand
  if (!h) return
  const [w, high] = cellsOf(h.id, h.turned)
  if (h.roof) {
    if (dy >= 0) return
    h.roof = false
    h.y = HIGH - high
    if (high > HIGH) h.y = 0
    return
  }
  if (dy > 0 && h.y + high >= HIGH) {
    h.roof = true
    return
  }
  h.x = Math.max(0, Math.min(WIDE - w, h.x + dx))
  h.y = Math.max(0, Math.min(HIGH - high, h.y + dy))
}
/** Q and E. */
export function turn(b: Boot): void {
  const h = b.hand
  if (!h || h.roof) return
  h.turned = !h.turned
  shift(b, 0, 0)
}
/** So often the boot shakes its head; then the thing goes on the roof. A stranger pressed Space three times and thought it was broken (2026-12-29). */
const NOS = 3
/** Space. 'in', 'roof', or 'no': the boot shakes its head. */
export function shove(b: Boot, tick: number): 'in' | 'roof' | 'no' | null {
  const h = b.hand
  if (!h) return null
  const fit = h.roof || fits(b, h.id, h.x, h.y, h.turned)
  if (!fit && ++h.nos < NOS) {
    h.no = tick
    return 'no'
  }
  if (h.roof || !fit) {
    next(b, tick)
    return 'roof'
  }
  b.packed.push({ id: h.id, x: h.x, y: falls(b, h.id, h.x, h.y, h.turned), turned: h.turned, tick })
  next(b, tick)
  return 'in'
}
