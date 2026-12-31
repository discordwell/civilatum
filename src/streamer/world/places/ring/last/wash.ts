import { add, cross, dice, hex, mul, smooth, stamp, turned, unit, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, line, partOf, puff, white } from '../../../../roll/props/kit'
import { wears } from '../../../hero/worn'
import { beats, nearer, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride'
import { regard } from '../../../ride/regard'
import { write } from '../../../signs'
import { triangles, type P2 } from '../../../signs/cut'
import { STUFF, type Actor, type RGB, type Site, type State } from '../../../types'

// CARS ONLY: whoever has been through the car wash is one, and gets what a car gets, a little tree that smells of trees, on a string from the brim of his helmet. The second time the foam has kept his shape: it rolls out
// beside him, looks at him, and bursts.

interface Washed extends Beat { /** Where the tree came off him, and when. */ off: { at: V3; tick: number } | null }
const ID = 'ring.wash.last', HANGS = 260, FOAM = 84, BURSTS = 34
const theirs = (s: State): Washed | undefined => s.cast[ID] as Washed | undefined
/** Of the foam one: so far before him and to his right. */
const BESIDE = [1.5, 2.5] as const

export function washed(site: Site, mid: V3): void {
  const me: Actor<Washed> = {
    id: ID, at: mid, wakes: 160, seen: 150, roams: true,
    begin: () => ({ ...quiet(), off: null }),
    step(m, s) {
      const r = s.ride
      if (r.kind === 'wheel' && s.moments.some((o) => o.tick === s.tick && o.kind === 'wash' && o.what === 'out')) {
        if (!beats(m, s)) return
        m.off = null
        return
      }
      const t = s.tick - m.tick
      if (t > HANGS + 60) return
      if (which(m, 2) === 0) {
        if (t === 7) say(s, 'clack', 1, r.at, 0.6)
        if (t === 30 && r.kind === 'wheel' && !s.fall) regard(r)
        if (!m.off && (t === HANGS || s.fall)) m.off = { at: [r.at[0], r.at[1] + 2.6, r.at[2]], tick: s.tick }
      } else {
        if (t === 3) say(s, 'bubble', 2, r.at, 1)
        if (t === FOAM) say(s, 'plop', 3, r.at, 1), r.kind === 'wheel' && !s.fall && regard(r)
      }
    },
    draw(m, sink, s) {
      const t = s.tick - m.tick
      if (t < 0 || t > HANGS + 60) return
      if (!m.off) return
      const u = s.tick - m.off.tick, [x, y, z] = m.off.at, floor = site.land(x, z) + 0.04
      const high = Math.max(floor, y - 0.004 * u * u), lies = high <= floor + 0.01 ? Math.PI / 2 : u * 0.04
      if (u < 60) fir(sink, turned([x, high, z], 1 + u * 0.05, lies))
    },
  }
  site.actor(me)
  // With him: what does not roll along with the eye is drawn out into streaks (draw/rush.ts).
  wears(`${ID}.foam`, { draw(sink, s, _at, shot) { const m = theirs(s); if (m && which(m, 2) === 1 && !s.fall) foamy(sink, s, site, s.tick - m.tick, BESIDE[1] * nearer(shot)) } })
}

// ---- the tree

/** Cut out of card with a machine: three branches to each side, and a foot. */
const HALF: readonly P2[] = [[0.02, 0], [0.3, -0.34], [0.19, -0.34], [0.43, -0.66], [0.27, -0.66], [0.54, -1.04], [0.12, -1.04], [0.12, -1.2]]
const FIR: readonly P2[] = [...HALF, ...[...HALF].reverse().map(([x, y]): P2 => [-x, y])]
const GREEN = hex(0x1d8a4e), EDGE = hex(0xf6fff0)
const card = (() => {
  let made: Sink | null = null
  return (): Sink => made ??= partOf((s) => {
    for (const side of [1, -1]) {
      const grown = FIR.map(([x, y]): P2 => [x * 1.13, (y + 0.6) * 1.08 - 0.6])
      for (const [outline, z, c] of [[grown, 0.02, EDGE], [FIR, 0.03, GREEN]] as const) {
        const all = triangles(outline)
        s.room(all.length)
        for (let i = 0; i < all.length; i += 3) for (const k of side > 0 ? [0, 1, 2] : [0, 2, 1]) s.corner(all[i + k]![0], all[i + k]![1], z * side, 0, 0, side, c, STUFF.gloss)
      }
      write(s, { o: [0, -0.84, 0.04 * side], x: [side, 0, 0], y: [0, 1, 0], z: [0, 0, side] }, 'TREE', { high: 0.23, middle: true, colour: EDGE, fat: 0.85, seed: 4, stuff: STUFF.flat })
    }
  })
})()
function fir(s: Sink, f: Frame): void { stamp(s, card(), f, 1.18) }

wears(ID, {
  draw(sink, s, { lid }) {
    const m = theirs(s), t = m ? s.tick - m.tick : -1
    if (!m || m.off || which(m, 2) !== 0 || t < 6 || t > HANGS || s.fall) return
    const k = Math.hypot(...lid.y), ahead: V3 = [Math.cos(s.ride.yaw), 0, -Math.sin(s.ride.yaw)], right: V3 = [-ahead[2], 0, ahead[0]]
    const hook = add(add(add(lid.o, lid.x, 0.5), lid.z, 0.58), lid.y, 0.01)
    // It swings as it was hung on, and with everything he does after that.
    const lean = s.ride.kind === 'wheel' ? s.ride.lean : 0, back = -0.24 + 0.75 * Math.exp(-(t - 6) / 34) * Math.sin((t - 6) * 0.17), side = 0.22 * Math.sin(t * 0.09) - lean * 0.5, pops = Math.min(1, (t - 5) / 5)
    const down = unit(add(add([0, -1, 0], ahead, back), right, side)), foot = add(hook, down, 0.36 * k / 0.8)
    line(sink, turned([0, 0, 0], 0), hook, foot, 0.018, white, 4)
    // Its face to whoever comes behind him on his right.
    const turn = 0.5 * Math.sin(t * 0.055), to = unit(add(mul(ahead, -0.8), right, 0.62 + turn)), y = mul(down, -1), z = unit(add(to, y, -(to[0] * y[0] + to[1] * y[1] + to[2] * y[2])))
    stamp(sink, card(), { o: foot, x: cross(y, z), y, z }, 1.02 * pops)
  },
})

// ---- the foam

const FOAMY: RGB = [1.02, 1.04, 1.1], SHADE: RGB = [0.74, 0.86, 1], DARK = hex(0x33405a)
function foamy(s: Sink, st: State, site: Site, t: number, aside: number): void {
  const r = st.ride
  if (r.kind !== 'wheel' || t < 0 || t > FOAM + BURSTS) return
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], goes = 1 - 0.35 * smooth(t / FOAM), x = r.at[0] + c * BESIDE[0] * goes - n * aside, z = r.at[2] + n * BESIDE[0] * goes + c * aside, y = Math.max(site.land(x, z), r.at[1] - 1)
  const f = turned([x, y, z], r.yaw, 0.05 * Math.sin(t * 0.2)), k = Math.min(1, t / 9) * (1 + 0.12 * Math.exp(-t / 8) * Math.sin(t * 0.7))
  if (t < FOAM) {
    const wob = (i: number): number => 1 + 0.07 * Math.sin(t * 0.22 + i * 1.9)
    const lump = (p: V3, q: number, i: number, flat: V3 = [1, 1, 1], tint = FOAMY): void => puff(s, at(f, [p[0] * k, p[1] * k, p[2] * k]), [q * flat[0] * k * wob(i), q * flat[1] * k * wob(i + 1), q * flat[2] * k * wob(i + 2)], tint, 8, STUFF.matt)
    // His wheel, with the gap in it; and he.
    for (let i = 0; i < 9; i++) { const a = r.turn * -1 + ((i + 1) / 10.5) * Math.PI * 2 - Math.PI / 2; lump([Math.cos(a) * 0.68, 1 + Math.sin(a) * 0.68, 0], 0.37, i, [1, 1, 0.95], i % 3 ? FOAMY : SHADE) }
    lump([0, 1, 0], 0.42, 9)
    lump([0, 2.35, 0], 0.4, 10, [0.9, 1.15, 0.9])
    // From half way on it looks at him.
    const turn = 1.35 * smooth((t - 24) / 14) + 0.1 * Math.sin(t * 0.3), h = at(f, [0.05 * k, 3.05 * k, 0], turn), on = (p: V3): Frame => at(h, [p[0] * k, p[1] * k, p[2] * k])
    puff(s, h, [0.52 * k, 0.48 * k, 0.52 * k], FOAMY, 10, STUFF.matt)
    puff(s, on([0.42, -0.12, 0]), [0.24 * k, 0.17 * k, 0.24 * k], FOAMY, 8, STUFF.matt)
    puff(s, on([0.66, -0.06, 0]), [0.07 * k, 0.06 * k, 0.08 * k], DARK, 7, STUFF.gloss)
    for (const d of [-1, 1]) {
      puff(s, on([-0.05, 0.42, d * 0.52]), [0.12 * k, 0.33 * k * wob(d + 3), 0.31 * k], d > 0 ? FOAMY : SHADE, 8, STUFF.matt)
      puff(s, on([0.44, 0.1, d * 0.22]), [0.05 * k, 0.09 * k, 0.07 * k], DARK, 7, STUFF.gloss)
    }
    for (let i = 0; i < 4; i++) lump([-0.45 - i * 0.24, 2.1 + 0.1 * i * i * 0.6, 0], 0.17 - i * 0.02, 20 + i)
    return
  }
  const u = (t - FOAM) / BURSTS
  for (let i = 0; i < 26; i++) {
    const a = dice(i) * 6.283, up = dice(i + 40), out = 0.3 + (1.5 + up) * (1 - (1 - u) ** 2), q = (0.1 + 0.16 * ((i * 0.377) % 1)) * (1 - u) ** 0.6
    puff(s, turned(add(f.o, [Math.cos(a) * out, 0.4 + up * 3 + u * 0.9 - 1.2 * u * u * (i % 3), Math.sin(a) * out]), 0), [q, q, q], i % 3 ? FOAMY : SHADE, 7, i % 3 ? STUFF.matt : STUFF.gloss)
  }
}
