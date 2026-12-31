import type { Pose } from '../../../../roll/pose'
import { add, clamp, cross, lerp, mix3, mul, smooth, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { wears } from '../../../hero/worn'
import { FACES } from '../../../hero/faces'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride'
import { regard } from '../../../ride/regard'
import { STUFF, type Actor, type Site, type State } from '../../../types'

// It is not solid, says the note at its foot, and it is right: it is sticky. Seven colours stay on his wheel and grow longer and longer, until they snap, and then it stands on him, a small one from ear to ear. The
// second time they snap back to where they came from, one after the other, down the scale.

/** Its two ends, the way one goes off there, and how wide a stripe is. */
export interface Foot { at: V3; go: V3 }
interface Sticks extends Beat { foot: number; snap: number; long: number }
const ID = 'ring.rainbow.last', LONG = 8.5, MOST = 58, APART = 3, LETS = 9, WORN = 130
const CALLS = ['83', '81', '79', '76', '74', '71', '69']
const theirs = (s: State): Sticks | undefined => s.cast[ID] as Sticks | undefined

export function sticks(site: Site, rail: string, feet: readonly Foot[], bow: readonly RGB[], wide: number): void {
  const n = bow.length, right = feet.map((f) => unit(cross(f.go, [0, 1, 0])))
  /** Where stripe `i` begins, on the ground at the end of the rainbow; it is the same stripe whichever way he has gone. */
  const root = (k: number, i: number): V3 => add(add(feet[k]!.at, right[k]!, (i - (n - 1) / 2) * wide * (k ? 1 : -1)), feet[k]!.go, 1.4)
  /** On the back of his wheel one over the other, the red one the lowest. */
  const his = (s: State, i: number): V3 => { const { at, yaw } = s.ride, a = -0.95 + (i / (n - 1)) * 1.75, back = Math.cos(a) * 0.97, c = Math.cos(yaw), z = -Math.sin(yaw); return [at[0] - c * back, at[1] + 1 + Math.sin(a) * 0.97, at[2] - z * back] }
  const me: Actor<Sticks> = {
    id: ID, at: mix3(feet[0]!.at, feet[1]!.at, 0.5), wakes: 90, seen: 130, roams: true,
    begin: () => ({ ...quiet(), foot: 0, snap: 0, long: 0 }),
    step(m, s) {
      const r = s.ride
      if (r.kind === 'wheel' && !s.fall && s.moments.some((o) => o.tick === s.tick && o.kind === 'off' && o.what === rail)) {
        const far = feet.map((f) => Math.hypot(f.at[0] - r.at[0], f.at[2] - r.at[2])), k = far[0]! < far[1]! ? 0 : 1
        if (far[k]! > 5) return
        if (!beats(m, s)) return
        Object.assign(m, { foot: k, snap: 0, long: 0 })
        return
      }
      const t = s.tick - m.tick
      if (t > 400) return
      if (!m.snap) {
        m.long = Math.hypot(feet[m.foot]!.at[0] - r.at[0], feet[m.foot]!.at[2] - r.at[2])
        if (t % 9 === 4) say(s, 'note', 1, r.at, 0.5, String(62 + Math.min(14, Math.round(m.long * 1.6))))
        if (m.long < LONG && t < MOST && !s.fall && !s.held && !s.rail) return
        m.snap = s.tick
        say(s, 'sproing', 3, r.at, 1)
        return
      }
      const u = s.tick - m.snap
      if (which(m, 2) === 1) {
        if (u % APART === 0 && u / APART < n) say(s, 'note', 1, r.at, 0.9, CALLS[u / APART]!)
        if (u === 12 && r.kind === 'wheel' && !s.fall) regard(r)
      } else if (u === LETS) say(s, 'plop', 2, r.at, 1), r.kind === 'wheel' && !s.fall && regard(r)
    },
    draw() {},
  }
  site.actor(me)
  // With him and not with the island: what stands still near the eye is drawn out into streaks as he rolls (draw/rush.ts), and of seven colours that is mud.
  wears(ID, { pose: leans, draw(sink, s, { lid }) {
    const m = theirs(s), t = m ? s.tick - m.tick : -1
    if (!m || t < 0 || t > 260) return
    const to = which(m, 2) === 0
    for (let i = 0; i < n; i++) {
      const u = m.snap ? s.tick - m.snap - (to ? 0 : i * APART) : -1, a = root(m.foot, i), b = his(s, i), now = s.tick + i
      if (u < 0) band(sink, a, b, bow[i]!, wide, m.long, 0, now)
      // Back to where it came from; or all of it after him.
      else if (u < LETS) { const k = 1 - (1 - u / LETS) ** 2, w = Math.sin((u / LETS) * Math.PI); to ? band(sink, mix3(a, b, k), b, bow[i]!, wide * (1 - k * 0.6), m.long, w, now) : band(sink, a, mix3(b, a, k), bow[i]!, wide, m.long, w, now) }
    }
    if (to && m.snap && !s.fall) stands(sink, lid, s.tick - m.snap - LETS, bow)
  } })
}

/** One of its colours, drawn out: broad where it still is the rainbow, as thin as gum in the middle, and hanging the less the longer it is. `whips`: how far it swings out as it goes back. */
const PARTS = 12
function band(s: Sink, a: V3, b: V3, c: RGB, wideA: number, long: number, whips: number, tick: number): void {
  const go = add(b, a, -1), side = unit([go[2], 0, -go[0]]), sag = 0.5 * Math.max(0, 1 - long / 6), thin = clamp(2.4 / Math.max(2.4, long), 0.28, 1)
  const at = (u: number): V3 => { const p = mix3(a, b, u), w = whips * Math.sin(u * 9 + tick * 1.3) * 0.7 * u; return [p[0] + side[0] * w, Math.max(a[1] - 0.05, p[1] - sag * 4 * u * (1 - u)) + whips * 1.6 * Math.sin(u * Math.PI) + 0.02, p[2] + side[2] * w] }
  const wide = (u: number): number => 0.5 * lerp(wideA, 0.3, smooth(u * 1.6)) * lerp(1, thin, smooth(u * 5) * smooth((1 - u) * 5 + 0.2))
  // It lies flat on the ground where it begins, and stands on edge where it holds on to him.
  const across = (u: number): V3 => { const k = smooth(u * 1.5) * 1.35; return [side[0] * Math.cos(k), Math.sin(k), side[2] * Math.cos(k)] }
  s.room(PARTS * 6)
  for (let i = 0; i < PARTS; i++) {
    const [u, v] = [i / PARTS, (i + 1) / PARTS], [p, q] = [at(u), at(v)], [x, y] = [wide(u), wide(v)], [e, f] = [across(u), across(v)], n = unit(cross(e, add(q, p, -1))), up = n[1] < 0 ? mul(n, -1) : n
    s.quad(add(p, e, -x), add(p, e, x), add(q, f, y), add(q, f, -y), up, c, STUFF.cloth)
  }
}

/** It holds him back, and he leans against it. */
function leans(p: Pose, s: State): void {
  const m = theirs(s)
  if (!m || m.snap || s.tick - m.tick > MOST + 2 || s.fall || s.rail) return
  const k = smooth(m.long / LONG)
  Object.assign(p, { ...FACES.strain, roll: p.roll - 0.34 * k, ears: -0.6 * k })
}

/** So far behind the middle of his helmet it stands: behind his ears, or it hides them. */
const BEHIND = 0.42
/** On him: a small one from ear to ear, that comes up with a swing and drips away. */
function stands(sink: Sink, lid: Frame, u: number, bow: readonly RGB[]): void {
  if (u < 0 || u > WORN) return
  const pops = Math.min(1, u / 7) * (1 + 0.35 * Math.exp(-u / 9) * Math.sin(u * 0.55)), goes = smooth((u - WORN + 26) / 26), n = 20
  const at = (a: number, r: number, k: number): V3 => add(add(add(lid.o, lid.z, Math.cos(a) * r), lid.y, Math.sin(a) * r * pops - 0.25), lid.x, k - BEHIND + 0.1 * Math.sin(u * 0.16) * Math.sin(a))
  for (const [i, c] of bow.entries()) {
    const [r0, r1] = [1.62 - i * 0.1, 1.62 - (i + 1) * 0.1]
    for (let j = 0; j < n; j++) {
      // From its top on it drips.
      if (goes > 0 && Math.abs(j - n / 2 + 0.5) / (n / 2) < goes * 1.3 - i * 0.03) continue
      const [a, b] = [(Math.PI * j) / n, (Math.PI * (j + 1)) / n], out = unit(add(mul(lid.z, Math.cos(a)), lid.y, Math.sin(a)))
      for (const k of [-0.11, 0.11]) sink.quad(at(a, r0, k), at(b, r0, k), at(b, r1, k), at(a, r1, k), mul(lid.x, Math.sign(k)), c, STUFF.cloth)
      if (!i) sink.quad(at(a, r0, -0.11), at(b, r0, -0.11), at(b, r0, 0.11), at(a, r0, 0.11), out, c, STUFF.cloth)
    }
    if (goes > 0 && goes < 1) for (const j of [-1, 1]) { const f = add(at(Math.PI / 2 + j * goes * 1.35, (r0 + r1) / 2, 0), [0, 1, 0], -1.2 * ((u * 0.13 + i * 0.3) % 1)); sink.quad(add(f, lid.z, -0.06), add(f, [0, 1, 0], 0.16), add(f, lid.z, 0.06), add(f, [0, 1, 0], -0.1), lid.x, c, STUFF.gloss) }
  }
}
