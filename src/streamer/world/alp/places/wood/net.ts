import { cross, FLOATS, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'

/** A skin over two numbers: `rows` and `cols` say at which v and u its corners lie. `round`: its last column is its first one. */
export interface Skin { cols: number; rows: readonly number[]; round?: boolean; at(u: number, v: number, row: number): V3; paint: RGB | ((u: number, v: number, at: V3, n: V3) => RGB); stuff: number; /** Its other side is out. */ flip?: boolean }
/** Its corners are smooth: each looks the way its neighbours say. */
export function skin(s: Sink, { cols, rows, round = false, at, paint, stuff, flip = false }: Skin): void {
  const wide = cols + 1, p: V3[] = [], n: V3[] = [], c: RGB[] = []
  for (const [j, v] of rows.entries()) for (let i = 0; i <= cols; i++) p.push(at(i / cols, v, j))
  const on = (i: number, j: number): V3 => p[Math.min(rows.length - 1, Math.max(0, j)) * wide + (round ? (i + cols) % cols : Math.min(cols, Math.max(0, i)))]!
  for (const [j, v] of rows.entries()) for (let i = 0; i <= cols; i++) {
    const k = unit(cross(sub(on(i, j + 1), on(i, j - 1)), sub(on(i + 1, j), on(i - 1, j)))), m: V3 = flip ? [-k[0], -k[1], -k[2]] : k
    n.push(m)
    c.push(typeof paint === 'function' ? paint(i / cols, v, p[j * wide + i]!, m) : paint)
  }
  s.room(cols * (rows.length - 1) * 6)
  const put = (k: number): void => s.corner(...p[k]!, ...n[k]!, c[k]!, stuff)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < cols; i++) {
    const a = j * wide + i
    for (const k of [a, a + 1, a + wide + 1, a, a + wide + 1, a + wide]) put(k)
  }
}
export const corners = (s: Sink): number => s.n / FLOATS
/** So many steps from 0 to 1. */
export const steps = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n)
