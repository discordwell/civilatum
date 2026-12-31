import { inHisWay } from '../draw/way'
import { dice, Sink, stamp, turned, type Frame } from '../../deadwatch/ending/mesh'
import { say, toFrame, toQuat } from '../ride'
import { spun } from '../ride/loose'
import type { Actor, LooseKind, Quat, State, V3 } from '../types'

// The title of Flip Lot, where the bounce is turned up far too high: the letters hop one after the other as if on a canvas. Who
// runs one over sends it off, and it does not come to rest: each bounce goes higher than the last, until it is out of the picture. Then it
// falls out of the sky onto its place.

interface Off { at: V3; q: Quat; v: V3; w: V3; squash: number }
interface Hop {
  /** For each letter null as long as it hops at its place, and otherwise where it is. */
  off: (Off | null)[]
  /** The tick at which it lands at its place again, 0 for has been there all along. */
  back: number[]
  /** The tick at which one that was not hit itself flies up after its neighbour, 0 for none. */
  due: number[]
}
/** A wave of hops goes through the word every so many ticks; a hop is so long in the air, and the next letter so much later. */
const WAVE = 96, AIR = 40, NEXT = 8
const G = 17, MORE = 1.17, GONE = 90, FALLS = 100

/** How high it is just now, and how much it is squashed (1) or stretched (-1). */
function hop(t: number): [up: number, squash: number] {
  if (t < 0) return [((t / FALLS) ** 2) * 80, -0.5]
  const k = t % WAVE, u = k / AIR
  if (t >= WAVE && u < 1) return [4 * u * (1 - u), -0.55 * Math.abs(1 - 2 * u)]
  // Down again it wobbles like jelly, and ducks before the next one.
  const since = t < WAVE ? k : k - AIR, left = WAVE - k
  return [0, Math.exp(-since / 9) * Math.cos(since * 0.42) + (left < 14 ? Math.sin(((14 - left) / 14) * Math.PI * 0.5) * 0.8 : 0)]
}

/** `more`: metres somebody else throws one up besides, at that place, now (places/flips/quake.ts). */
export function hopping(id: string, letters: readonly { kind: LooseKind; at: V3; yaw: number }[], more?: (s: State, at: V3) => number): Actor<Hop> {
  const mid = letters.reduce((m, l) => [m[0] + l.at[0] / letters.length, m[1] + l.at[1] / letters.length, m[2] + l.at[2] / letters.length], [0, 0, 0])
  const parts: Sink[] = []
  const phase = (me: Hop, i: number, tick: number) => (me.back[i] ? tick - me.back[i] : tick - i * NEXT + WAVE)
  return {
    id, at: mid as unknown as V3, wakes: 220, seen: 320,
    begin: () => ({ off: letters.map(() => null), back: letters.map(() => 0), due: letters.map(() => 0) }),
    step(me, s, w) {
      const r = s.ride
      const v: V3 = [Math.cos(r.yaw) * r.v + Math.sin(r.yaw) * r.side, r.vy, -Math.sin(r.yaw) * r.v + Math.cos(r.yaw) * r.side]
      const fast = Math.hypot(...v), big = r.kind === 'car' ? 1.9 : 0.9
      letters.forEach(({ kind, at, yaw }, i) => {
        const off = me.off[i]
        const high = kind.half[1]
        const home = off ? null : hop(phase(me, i, s.tick))
        const f = off ? toFrame(off.q, off.at) : turned([at[0], at[1] + home![0], at[2]], yaw)
        // Does he run into it?
        const d = [r.at[0] - f.o[0], r.at[1] + 1.3 - f.o[1], r.at[2] - f.o[2]]
        const near = [f.x, f.y, f.z].every((a, k) => Math.abs(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) < kind.half[k] + big)
        if (near && fast > 2 && !s.fall && (!off || off.v[0] * v[0] + off.v[2] * v[2] < fast * fast * 0.5)) {
          const [a, b, c, e] = [1, 2, 3, 4].map((n) => dice(i * 7 + s.tick + n * 31) * 2 - 1)
          me.off[i] = { at: f.o, q: toQuat(f), squash: 1, v: [v[0] * (0.95 + a * 0.25) - d[0] * 1.2, 9 + fast * 0.25 + b * 2, v[2] * (0.95 + c * 0.25) - d[2] * 1.2], w: [a * 4, e * 3, b * 4 - 2] }
          me.back[i] = me.due[i] = 0
          say(s, 'boing', 2, f.o, Math.min(1, fast / 16), kind.id)
          // Its neighbours go up after it, away from him, so that nobody stands before the eye that follows him.
          letters.forEach((o, j) => {
            const far = Math.hypot(o.at[0] - at[0], o.at[2] - at[2])
            if (j !== i && far < 13 && !me.off[j] && !me.due[j] && s.tick >= me.back[j]) me.due[j] = s.tick + Math.round(far * 2.2)
          })
          return
        }
        if (!off && me.due[i] && s.tick >= me.due[i]) {
          const aside = d[0] * Math.sin(r.yaw) + d[2] * Math.cos(r.yaw) > 0 ? -1 : 1
          const [a, b] = [dice(i * 13 + s.tick), dice(i * 13 + s.tick + 7)]
          me.off[i] = { at: f.o, q: toQuat(f), squash: 1, v: [Math.sin(r.yaw) * aside * (6 + 3 * a), 11 + 3 * b, Math.cos(r.yaw) * aside * (6 + 3 * a)], w: [a * 4 - 2, b * 4 - 2, aside * 2] }
          me.back[i] = me.due[i] = 0
          say(s, 'boing', 1, f.o, 0.5, kind.id)
          return
        }
        if (!off) return
        off.v = [off.v[0], off.v[1] - G / 60, off.v[2]]
        off.at = [off.at[0] + off.v[0] / 60, off.at[1] + off.v[1] / 60, off.at[2] + off.v[2] / 60]
        off.q = spun(off.q, off.w, 1 / 60)
        off.squash *= 0.86
        const reach = kind.half[0] * Math.abs(f.x[1]) + high * Math.abs(f.y[1]) + kind.half[2] * Math.abs(f.z[1])
        const g = w.solid.under(off.at[0], off.at[1] + 0.5, off.at[2])?.y ?? -Infinity
        if (off.v[1] < 0 && off.at[1] - reach < g) {
          off.at = [off.at[0], g + reach, off.at[2]]
          off.v = [off.v[0] * 0.9, Math.max(7, -off.v[1] * MORE), off.v[2] * 0.9]
          off.squash = 1
          say(s, 'boing', 1, off.at, Math.min(1, off.v[1] / 30), kind.id)
        }
        if (off.at[1] > at[1] + GONE || off.at[1] < at[1] - 60) {
          me.off[i] = null
          me.back[i] = s.tick + FALLS + 120 + i * 18
        }
      })
    },
    draw(me, sink, s, shot) {
      letters.forEach(({ kind, at, yaw }, i) => {
        const part = (parts[i] ??= new Sink())
        if (!part.n) kind.draw(part)
        const off = me.off[i]
        const t = phase(me, i, s.tick)
        if (!off && t < -FALLS) return
        const [own, flat] = off ? [0, off.squash * 0.7] : hop(t), up = own + (off ? 0 : more?.(s, at) ?? 0)
        const k = 1 - 0.3 * flat, wide = 1 / Math.sqrt(k)
        const f: Frame = off ? toFrame(off.q, off.at) : turned([at[0], at[1] + up - kind.half[1] * (1 - k), at[2]], yaw)
        // It goes from before him (draw/way.ts), and nobody else does it: all of them are one drawing.
        if (!inHisWay(f, [0, 0, 0], kind.half, shot)) stamp(sink, part, f, [wide, k, wide])
      })
    },
  }
}
