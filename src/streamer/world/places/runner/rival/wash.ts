import { add, atIn, box, cross, FLOATS, hex, mul, Sink, stamp, unit, WORLD, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { write } from '../../../signs'
import { heightAt } from '../../../solid'
import { STUFF, type RGB, type State, type World } from '../../../types'
import { AHEAD, behind, FACE, LINE, RIGHT } from '../finish'
import { board, little, piece, sock, towel } from './linen'
import type { Me } from './state'
import { dragged, figures, leans, left, shrinks } from './took'
import { timeOf } from './way'

// Behind the last thread of the rug somebody has hung out his washing, between two rulers. When one comes over it, there hangs how long it took: a sock for each figure, and for the point the
// sock of a child. His best is on a tea towel beside it; and the other one's, if there is one, on a piece of cardboard, for that is what he is. He has to go through it, and never comes out of it as he went in (took.ts).

const WOOD: RGB = [1.25, 1, 0.66], MARK = hex(0x4a3423), ROPE = hex(0xf6e7c4), PEGS = [0xef4a3a, 0x2f8dee, 0xffc531].map(hex)

/** How far along the rope each piece hangs, how large, and since when. */
interface Hung { at: number; wide: number; since: number; it: Sink; k: number }
const sockOf = (c: string, i: number): Sink => (c === '.' ? piece('.', little) : piece(`${c}${i}`, (s) => sock(s, c, i)))
function hung(me: Me, tick: number): Hung[] {
  const o = me.other, gone = me.took?.what === 'sock' ? me.took.i : -1
  const out: Hung[] = figures(me).filter(({ i }) => i !== gone).map(({ i, c, at, wide, k }) => ({ at, wide, k, since: me.last!.tick + i * 5, it: sockOf(c, i) }))
  if (o?.hung) out.push({ at: -4.7, wide: 1.5, k: 1, since: o.hung, it: piece(`board ${o.ticks}`, (s) => board(s, timeOf(o.ticks))) })
  if (me.best && (!me.last || me.before)) {
    // While he rides his best one waits for him there. Beside somebody else's there is only room for a small one.
    const now = !!me.last?.ticks && me.last.ticks <= me.best, shown = now ? me.before : me.best, k = o ? 0.72 : 1
    if (shown) out.push({ at: o ? -1.6 : me.last ? 5.3 : 0, wide: 1.1 * k, k, since: me.last ? me.last.tick + 26 : -1e6, it: piece(`towel ${shown} ${now}`, (s) => towel(s, timeOf(shown), now)) })
  }
  return out.filter((h) => tick >= h.since)
}
const sag = (x: number): number => { const u = (x - LINE.left) / (LINE.right - LINE.left); return LINE.high - 0.7 * 4 * u * (1 - u) }

/** One of the two rulers, from its foot. */
const HIGH = LINE.high + 0.7, DEEP = 1.4
const ruler: () => Sink = () => piece('ruler', (s) => {
  const half = (HIGH + DEEP) / 2, g: Frame = { ...WORLD, o: [0, (HIGH - DEEP) / 2, 0] }
  box(s, g, [0.42, half, 0.05], WOOD, STUFF.wood)
  for (let k = 0; k * 0.34 < half * 2 - DEEP; k++) {
    const long = k % 5 ? 0.26 : 0.48, p = (x: number, y: number): V3 => atIn(g, [0.42 - x, half - 0.25 - k * 0.34 + y, 0.056])
    s.quad(p(long, -0.022), p(0, -0.022), p(0, 0.022), p(long, 0.022), g.z, MARK, STUFF.matt)
    if (k % 10 === 0) write(s, { ...g, o: p(0.64, 0) }, String(50 - k), { high: 0.28, middle: true, colour: MARK, fat: 0.7, far: 1 })
  }
})
/** As they stand, one turned a little to the one side and one to the other, and bent after whoever has the line. */
const stands = (x: number, turn: number, lean: number): Frame => {
  const [c, n, a, b] = [Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)], z = add(mul(FACE.z, c), FACE.x, -n), y = add([0, a, 0], AHEAD, b)
  const zz = unit(add(z, y, -(z[0] * y[0] + z[1] * y[1] + z[2] * y[2])))
  return { o: behind(LINE.far, x), x: cross(y, zz), y, z: zz }
}

export function wash(s: Sink, me: Me, state: State, w: World): void {
  const t = state.tick / 60, tips = ([[LINE.left, 0.1], [LINE.right, -0.14]] as const).map(([x, turn]) => stands(x, turn, leans(me, state.tick)))
  for (const f of tips) stamp(s, ruler(), f)
  const tops = tips.map((f) => atIn(f, [0, LINE.high, 0])) as unknown as readonly [V3, V3], place = (x: number) => dragged(me, state, w, x, behind(LINE.far, x, sag(x)), tops)
  const n = 14, points = Array.from({ length: n + 1 }, (_, i) => place(LINE.left + ((LINE.right - LINE.left) * i) / n).at)
  for (let i = 0; i < n; i++) {
    const [a, b] = [points[i]!, points[i + 1]!], x = add(b, a, -1), l = Math.hypot(...x) || 1, go = mul(x, 1 / l), side = unit(cross(go, Math.abs(go[1]) > 0.95 ? AHEAD : [0, 1, 0]))
    box(s, { o: mul(add(a, b), 0.5), x: go, y: cross(side, go), z: side }, [l / 2 + 0.02, 0.035, 0.035], ROPE, STUFF.matt)
  }
  // Whoever comes by under it takes it with him.
  const [x, , z] = behind(LINE.far, 0), r = state.ride, far = Math.hypot(r.at[0] - x, r.at[2] - z), wind = Math.max(0, 1 - far / 6) * Math.min(1, Math.abs(r.v) / 8)
  for (const [i, h] of hung(me, state.tick).entries()) {
    const age = state.tick - h.since, falls = age > 60 ? 1 : 1 - Math.exp(-age / 6) * Math.cos(age * 0.34), a = -(0.07 + 0.06 * Math.sin(t * 1.7 + i * 1.3) + 0.03 * Math.sin(t * 4.1 + i * 2.1) + wind * (0.9 + 0.2 * Math.sin(t * 13 + i)) + (1 - falls) * 0.4)
    const { at, down } = place(h.at), o = add(at, [0, -0.03, 0])
    let f: Frame = { o, x: FACE.x, y: add(mul(FACE.y, Math.cos(a)), FACE.z, Math.sin(a)), z: add(mul(FACE.z, Math.cos(a)), FACE.y, -Math.sin(a)) }
    if (down) {
      const y = mul(down, -1), xx = unit(cross(y, Math.abs(down[1]) > 0.9 ? AHEAD : [0, 1, 0])), facing = xx[0] * RIGHT[0] + xx[2] * RIGHT[2] < 0 ? mul(xx, -1) : xx
      f = { o, x: facing, y, z: cross(facing, y) }
    }
    const q = shrinks(me, state.tick)
    stamp(s, h.it, f, [h.k * q, h.k * q * Math.max(0.04, falls), h.k * q])
    for (const side of [-1, 1]) box(s, { ...f, o: add(add(o, f.x, side * h.wide * q), f.y, 0.02) }, [0.07 * q, 0.26 * q, 0.09 * q], PEGS[(i + (side > 0 ? 1 : 0)) % 3]!, STUFF.gloss)
  }
  if (me.took?.what !== 'sock') return
  const { i, figure } = me.took, at = figures(me)[i]
  if (!at) return
  // Two pegs are left where it hung.
  const f = behind(LINE.far, at.at, sag(at.at))
  for (const side of [-1, 1]) box(s, { ...FACE, o: add(f, RIGHT, side * at.wide) }, [0.07, 0.26, 0.09], PEGS[(i + (side > 0 ? 1 : 0)) % 3]!, STUFF.gloss)
  left(s, me, state, w, sockOf(figure, i), at.k)
}
