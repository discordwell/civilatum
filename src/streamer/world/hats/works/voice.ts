import { add, along as ringsAlong, hex, tube, type V3 } from '../../../deadwatch/ending/mesh'
import { call } from '../../isle/pocket/flock'
import { giftsOf } from '../../isle/pocket/rules'
import { blow } from '../../isle/pocket/hop'
import { ways } from '../../isle/pocket/kind'
import { confetti } from '../../isle/finds'
import { AT as WALL, breakThrough } from '../../places/ring/cartons'
import { along } from '../../places/ring/road'
import { bodiesNear } from '../../ride/bodies'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { STUFF, type Shot, type Sink, type State } from '../../types'
import { eases, type Work } from './work'

// Four that listen when he squeaks.

/** Ticks it is red. */
const RED = 330
export const light: Work = {
  id: 'light',
  rides(me, s) {
    const red = (s.halt ?? 0) > s.tick
    eases(me, red, 1, 1)
    if (!red && me.n) {
      me.n = 0
      say(s, 'greenLight', 2, s.ride.at)
    }
  },
  squeaks(me, s) {
    // Red, and squeaked once more green.
    s.halt = (s.halt ?? 0) > s.tick ? 0 : s.tick + RED
    me.n = me.tick = s.tick
    if (s.halt) say(s, 'redLight', 3, s.ride.at)
  },
  goes(_me, s) {
    s.halt = 0
  },
  draws(sink, me, s) {
    // Red, all round him.
    const t = (s.tick - me.tick) / 60
    if (!me.on || t > 0.9) return
    ring(sink, add(s.ride.at, [0, 0.1, 0]), 2 + 46 * t, 0.9 * (1 - t / 0.9), [5, 0.5, 0.4])
  },
}

/** Yee-haw: an ox comes along. */
export const cowboy: Work = {
  id: 'cowboy',
  rides(me, s) {
    eases(me, !!giftsOf(s).herd?.all.length, 0.1, 0.1)
  },
  squeaks(_me, s, _w, r) {
    call(s, r, 'herd')
  },
}

/** Ticks after which it freezes behind him, as long as he squeaks; metres between two patches, how wide each is and how long it stays. */
const COLD = { after: 14, every: 1, wide: 1.75, stays: 20 * 60, grip: 0.04 }
export const storm: Work = {
  id: 'storm',
  // Not at once: as long as he squeaks (`rides`).
  squeaks() {},
  rides(me, s, w, r) {
    me.n = (s.input.squeak || me.tries) && !s.fall ? me.n + 1 : 0
    const on = me.n > COLD.after && !r.air && !r.wet
    eases(me, on, 0.3, 0.06)
    if (me.n === COLD.after + 1) say(s, 'freeze', 3, r.at)
    s.slick ??= []
    if (on) {
      const { ahead } = ways(r)
      const at = add(r.at, ahead, -2.4 * Math.sign(r.v || 1))
      const last = s.slick.filter((p) => p.ice !== undefined).at(-1)
      if (!last || Math.hypot(last.at[0] - at[0], last.at[2] - at[2]) > COLD.every) {
        const y = w.solid.under(at[0], r.at[1] + 1.2, at[2])?.y ?? at[1]
        s.slick.push({ at: [at[0], y, at[2]], r: COLD.wide, grip: COLD.grip, till: s.tick + COLD.stays, ice: s.tick })
        if (s.slick.length > 90) s.slick.splice(0, s.slick.length - 90)
      }
    }
    slips(s, w)
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.1) return
    // It snows out of it, backwards.
    const { ahead } = ways(s.ride as Parameters<typeof ways>[0])
    for (let i = 0; i < 22; i++) {
      const u = (s.tick / 40 + i * 0.137) % 1, a = i * 2.4
      const o = add(add(top.o, ahead, -(0.4 + 3 * u) - Math.abs(Math.cos(a)) * 0.6), [Math.cos(a) * 0.9, 0.2 - 4 * u, Math.sin(a) * 0.9])
      const k = 0.05 * me.on
      sink.quad(add(o, [k, 0, 0]), add(o, [0, k, 0]), add(o, [-k, 0, 0]), add(o, [0, -k, 0]), [0, 1, 0], [1.6, 1.7, 1.9], STUFF.glow)
    }
  },
}
/** Whoever drives over it spins, as if he had been hit. */
function slips(s: State, w: Parameters<Work['rides']>[2]): void {
  if (s.tick % 6) return
  const ice = s.slick!.filter((p) => p.ice !== undefined && s.tick - p.ice > 45)
  if (!ice.length) return
  for (const n of bodiesNear(w, s)) {
    const { v, f, half } = n.body
    if (!v || Math.hypot(v[0], v[2]) < 3 || !n.actor.hit) continue
    if (ice.some((p) => Math.hypot(p.at[0] - f.o[0], p.at[2] - f.o[2]) < p.r && Math.abs(p.at[1] - f.o[1] + half[1]) < 1.6)) n.actor.hit(s.cast[n.actor.id], n.i, 9, s, w)
  }
}
/** The ice, as long as it is there, whoever has what on his head by then. */
export function drawIce(sink: Sink, s: State, shot: Shot): void {
  for (const p of s.slick ?? []) {
    if (p.ice === undefined || Math.hypot(p.at[0] - shot.at[0], p.at[2] - shot.at[2]) > 130) continue
    const k = Math.min(1, (s.tick - p.ice) / 16, (p.till - s.tick) / 60), n = 11, seed = p.ice * 0.37
    if (k <= 0) continue
    const at = (i: number, r: number, up: number): V3 => {
      const a = (i / n) * 6.2832, q = p.r * r * k * (1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2))
      return [p.at[0] + Math.cos(a) * q, p.at[1] + up, p.at[2] + Math.sin(a) * q]
    }
    const mid: V3 = [p.at[0], p.at[1] + 0.06, p.at[2]]
    for (let i = 0; i < n; i++) {
      sink.quad(mid, at(i + 1, 0.86, 0.06), at(i, 0.86, 0.06), mid, [0, 1, 0], ICE, STUFF.gloss)
      sink.quad(at(i, 0.86, 0.06), at(i + 1, 0.86, 0.06), at(i + 1, 1.08, 0.03), at(i, 1.08, 0.03), [0, 1, 0], FROST, STUFF.matt)
    }
  }
}
const ICE = hex(0xa9e2ff), FROST = hex(0xf2faff)

/** He blows into it, and whatever stands before him flies. */
export const party: Work = {
  id: 'party',
  rides(me, s) {
    eases(me, s.tick - me.tick < 14 && me.tick > 0, 0.6, 0.12)
  },
  squeaks(me, s, w, r) {
    const { ahead } = ways(r)
    me.tick = s.tick
    say(s, 'toot', 3, r.at, 1)
    blow(w, s, r.at, ahead, 13, 15)
    // The wall across the road stands or falls as a whole.
    const wall = along(WALL), [wx, wz] = [wall.x - r.at[0], wall.z - r.at[2]]
    if (Math.hypot(wx, wz) < 15 && wx * ahead[0] + wz * ahead[2] > 0) breakThrough(s, 11, 0)
    for (const n of bodiesNear(w, s)) {
      const [x, z] = [n.body.f.o[0] - r.at[0], n.body.f.o[2] - r.at[2]]
      if (n.body.v && Math.hypot(x, z) < 9 && x * ahead[0] + z * ahead[2] > 0) n.actor.hit?.(s.cast[n.actor.id], n.i, 8, s, w)
    }
  },
  draws(sink, me, s) {
    const u = (s.tick - me.tick) / 66
    if (!me.tick || u >= 1) return
    const { ahead } = ways(s.ride as Parameters<typeof ways>[0])
    // The paper tongue that rolls out of his mouth, and paper snippets all the way.
    confetti(sink, add(add(s.ride.at, ahead, 2 + 5 * Math.min(1, u * 3)), [0, 1.8, 0]), u, me.tick, 40)
    const out = Math.min(1, u * 12) * clamp((0.55 - u) * 6)
    if (out <= 0) return
    const o = add(add(s.ride.at, ahead, 0.62), [0, 2.62, 0]), n = 12
    const p = (i: number): V3 => add(add(o, ahead, (i / n) * 3.4 * out), [0, 1, 0], 0.12 * Math.sin(i * 0.9 + s.tick * 0.9))
    const rings = ringsAlong(Array.from({ length: n + 1 }, (_, i) => p(i)), () => 0.12, [0, 1, 0])
    rings.forEach((r, i) => { r.c = i % 2 ? hex(0xff3f74) : hex(0xffc51f) })
    tube(sink, rings, { c: hex(0xffc51f), segs: 8 })
  },
}

/** A band of light on the ground that runs out from him. */
export function ring(s: Sink, o: V3, r: number, wide: number, c: V3, n = 40): void {
  const p = (i: number, k: number): V3 => [o[0] + Math.cos((i / n) * 6.2832) * k, o[1], o[2] + Math.sin((i / n) * 6.2832) * k]
  for (let i = 0; i < n; i++) s.quad(p(i, r), p(i + 1, r), p(i + 1, Math.max(0, r - wide)), p(i, Math.max(0, r - wide)), [0, 1, 0], c, STUFF.glow)
}
