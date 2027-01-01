// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/holds.check.ts [turn|rides] [seconds, or m/s] [spot]      LIST=1 says every tick
// Does he hold on? One foot or one hand of his is on the rind in every picture, also where the gap comes round to him, or he and his cheese have parted (two art directors, 2027-01-01: "both feet in the air, arms stretched out, no shadow under him").
// Asked is what the painter gets: the bones of his soles and paws against the cheese they are drawn with. `turn`: one turn of the wheel at each of some speeds; `rides`: from eight spots of the alp, by hand, with a jump every four seconds.
import { add, len, Sink } from '../../deadwatch/ending/mesh'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, eyeOf, step } from '../ride'
import type { Frame, Input, State, V3, Wheel, World } from '../types'
import { cheeseOf, framesOf } from './bones'
import { relative } from './frame'
import { hero } from './index'
import { rindAt } from './rind'

/** In metres: as near as that it is on it. And how much of a wheel, which is as high as it is, he may be off where he was. */
const ON = 0.06
/** How far something is over the round of the rim, and over the cheese that is there (Infinity: nothing is), in metres. */
function over(cheese: Frame, p: V3, thick: number): { rim: number; cheese: number } {
  const [x, y, z] = relative(cheese, p), R = len(cheese.y), far = Math.hypot(x, y) * R - thick, from = Math.atan2(y, x) + Math.PI / 2
  const rind = Math.abs(z) > 0.56 ? -1 : rindAt(Math.atan2(Math.sin(from), Math.cos(from)), z)
  return { rim: far - R, cheese: rind < 0 ? Infinity : far - rind * R }
}
export interface Hold { soles: number[]; rims: number[]; paws: number[]; head: number; }
/** How he holds on in this picture: each sole and each paw over the cheese under it, and how high his head is over the ground he rides on. */
export function holdOf(sink: Sink, s: State, w: World): Hold | null {
  const r = s.ride as Wheel, e = eyeOf(w, s, 1.7)
  sink.clear()
  hero(sink, s, w, lens(e, 1600, 900))
  const f = framesOf(sink), c = cheeseOf(sink)
  if (!f || !c) return null
  const sole = (b: Frame): { rim: number; cheese: number } => {
    // Heel, middle and ball: whichever of them is nearest to it.
    const k = len(b.y), all = [-0.14, -0.07, 0, 0.07, 0.14].map((x) => over(c, add(add(b.o, b.x, x), b.y, -0.5 * 0.8 * x * x), 0.067 * k))
    return { rim: Math.min(...all.map((a) => a.rim)), cheese: Math.min(...all.map((a) => a.cheese)) }
  }
  const soles = [f[7]!, f[8]!].map(sole), paws = [f[5]!, f[6]!].map((b) => over(c, b.o, 0.13 * len(b.y)).cheese)
  // In the water he sits astride: a leg down on either side of it.
  if ([f[7]!, f[8]!].every((b) => Math.abs(relative(c, b.o)[2]) > 0.5)) return { soles: [0, 0], rims: [0, 0], paws: [], head: f[0]!.o[1] - r.at[1] }
  return { soles: soles.map((a) => a.cheese), rims: soles.map((a) => a.rim), paws, head: f[0]!.o[1] - r.at[1] }
}

if (process.argv[1]?.endsWith('holds.check.ts')) {
  const [what = 'rides', much, only] = process.argv.slice(2), seconds = much ?? '20', w = buildNow(game.map), sink = new Sink()
  const begin = (spot: string): State => { const s = create(w, { ride: 'wheel', seed: 3, at: w.spots[spot]! }); s.game = game.begin(s, w, 0, undefined); return s }
  const go = (s: State, i: Partial<Input>): void => { const k: Input = { drive: 0, lean: 0, jump: false, squeak: false, ...i }; step(w, s, k); game.step(s.game as never, s, w, k) }
  const tell = (name: string, n: number, off: number, worst: number, rim: number, longest: number, more = ''): void => console.log(`${name.padEnd(22)} ${String(n).padStart(5)} ticks, holds on by nothing in ${String(off).padStart(4)} (${((off / Math.max(1, n)) * 100).toFixed(1).padStart(5)} %), longest ${longest} in a row, at worst ${worst.toFixed(2)} m off it; a foot at most ${rim.toFixed(2)} m over the rim${more}`)
  if (what === 'turn') for (const v of much ? [Number(much)] : [0.6, 1.5, 2, 3, 4, 5, 7.5, 10, 14]) {
    const s = begin('meadow.view'), r = s.ride as Wheel, over: number[] = [], before: number[] = []
    for (let i = 0; i < 90; i++) go(s, {})
    const from = { ...r, at: [...r.at] as V3 }
    let [n, off, worst, rim, row, longest] = [0, 0, 0, -9, 0, 0]
    for (let t = 0, turn = 0; turn < 4 * Math.PI; t++) {
      s.tick++
      turn += (v / r.radius) / 60
      Object.assign(r, from, { v, turn: turn, lean: 0, danger: 0, air: 0 })
      const h = holdOf(sink, s, w)
      if (!h || turn < 2 * Math.PI) continue
      const near = Math.min(...h.soles, ...h.paws)
      if (process.env.LIST) console.log(v, ((turn - 2 * Math.PI) / (2 * Math.PI)).toFixed(3), 'soles', h.soles.map((a) => (a === Infinity ? ' gap ' : a.toFixed(2).padStart(5))).join(' '), 'rim', h.rims.map((a) => a.toFixed(2).padStart(5)).join(' '), 'paws', h.paws.map((a) => a.toFixed(2)).join(' '), 'head', h.head.toFixed(2), near < ON ? '' : 'OFF')
      const off_ = Math.abs(Math.atan2(Math.sin(turn - Math.PI), Math.cos(turn - Math.PI)))
      if (off_ < 1.05) over.push(h.head); else if (off_ < 1.8) before.push(h.head)
      n++; worst = Math.max(worst, near); rim = Math.max(rim, ...h.rims)
      if (near >= ON) { off++; row++; longest = Math.max(longest, row) } else row = 0
    }
    tell(`${v} m/s`, n, off, worst, rim, longest, `; over the gap his head is ${[Math.min(...over), Math.max(...over)].map((a) => (a - before.reduce((x, y) => x + y, 0) / before.length).toFixed(2)).join(' to ')} m from where it was`)
  } else for (const spot of ['meadow.view', 'garden.gate', 'yard.view', 'wood.view', 'brook.view', 'edge.view', 'tree.view', 'rocks.view'].filter((a) => !only || a === only)) {
    const s = begin(spot)
    let [n, off, worst, rim, row, longest] = [0, 0, 0, -9, 0, 0]
    const when: Record<string, number> = {}
    for (let t = 0; t < Number(seconds) * 60; t++) {
      go(s, { drive: 1, jump: s.tick % 230 > 205, lean: Math.abs(s.tick % 97) < 30 ? Math.sin(s.tick / 50) : 0 })
      const r = s.ride as Wheel, h = holdOf(sink, s, w)
      if (!h || s.fall || r.air || r.ring || r.wet || s.held || s.hang) { row = 0; continue }
      const near = Math.min(...h.soles, ...h.paws)
      n++; worst = Math.max(worst, near === Infinity ? 0.5 : near); rim = Math.max(rim, ...h.rims)
      if (near >= ON) { const why = r.danger ? 'nearly over' : s.act ? s.act.kind : Math.abs(Math.atan2(Math.sin(r.turn - Math.PI), Math.cos(r.turn - Math.PI))) < 1.1 && !r.whole ? 'over the gap' : 'elsewhere'; when[why] = (when[why] ?? 0) + 1; off++; row++; longest = Math.max(longest, row); if (process.env.LIST) console.log(spot, s.tick, r.v.toFixed(1), 'danger', r.danger.toFixed(2), 'lean', r.lean.toFixed(2), 'whole', !!r.whole, 'act', s.act?.kind, 'soles', h.soles.map((a) => a.toFixed(2)).join(' '), 'turn', ((r.turn / 2 / Math.PI) % 1).toFixed(2)) } else row = 0
    }
    tell(spot, n, off, worst, rim, longest, `; ${Object.entries(when).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  }
  process.exit()
}
