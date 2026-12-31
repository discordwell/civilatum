import { add, hex, mix3, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { line as rod, oak, puff, white } from '../../../roll/props/kit'
import { meets } from '../../isle/lines/hop'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { HILL, TRACK } from './ground'
import { roofOf } from './river'
import { wrap } from './sums'

// Three ropes with little flags across the track of the wagon train, a hand higher than its roofs: whoever sits up there sees them come one after the other, and hops.

/** Where on their round, in radians from the east; and so much nearer to the middle of the hill than the track, and farther, stand their poles. */
const AT = [2.15, 3.05, 3.95] as const
const ASIDE = 4
/** So far over the canvas. */
const HIGH = 0.42
const FLAGS = 9, SAG = 0.35
const COLOURS = [hex(0xd8302a), hex(0xffc34a), hex(0x2f9aa0), white]
/** How fast the train goes where he is. */
const goes = (s: State): [number, number] => {
  const t = s.cast['trail.train'] as { v: number; f: Frame[]; on: number } | undefined, f = t?.f[t.on + 1]
  return t && f && t.on >= 0 ? [f.x[0] * t.v, f.x[2] * t.v] : [0, 0]
}
interface RopesMe { was: number; tick: number[]; much: number[] }
const spot = (a: number, off: number): readonly [x: number, z: number] => [HILL.x + Math.cos(a) * (TRACK.rx + off), HILL.z + Math.sin(a) * (TRACK.rz + off)]

export function ropes(site: Site): void {
  const ground = AT.map((a) => site.land(...spot(a, 0)))
  const ends = AT.map((a, i) => [-ASIDE, ASIDE].map((off): V3 => {
    const [x, z] = spot(a, off)
    return [x, ground[i]! + roofOf(0) + HIGH + SAG, z]
  }) as [V3, V3])
  site.draw((s) => ends.forEach((two) => two.forEach(([x, y, z]) => {
    rod(s, WORLD, [x, site.land(x, z) - 0.4, z], [x, y + 0.5, z], 0.13, oak, 7)
    puff(s, turned([x, y + 0.62, z], 0), [0.2, 0.2, 0.2], COLOURS[1]!, 9, 1)
  })), { seen: 300 })
  const actor: Actor<RopesMe> = {
    id: 'trail.ropes', at: [HILL.x - 20, ground[1]!, HILL.z], wakes: 120, seen: 260,
    begin: () => ({ was: 0, tick: [-1e6, -1e6, -1e6], much: [0, 0, 0] }),
    step(me, s) {
      const [x, y, z] = s.ride.at, [dx, dz] = [x - HILL.x, z - HILL.z]
      const now = Math.atan2(dz / TRACK.rz, dx / TRACK.rx), was = me.was
      me.was = now
      if (Math.abs(Math.hypot(dx / TRACK.rx, dz / TRACK.rz) - 1) * TRACK.rz > 2.6 || y < ground[0]! + 3.4 || s.rail) return
      AT.forEach((a, i) => {
        const [before, after] = [wrap(was - a), wrap(now - a)]
        if (Math.abs(after) > 0.2 || (before < 0) === (after < 0)) return
        me.tick[i] = s.tick
        const over = meets(s, ground[i]! + roofOf(0) + HIGH, goes(s)), train = s.cast['trail.train'] as { trip?: number } | undefined
        me.much[i] = over ? 0.35 : 1
        if (!over && train) train.trip = s.tick
      })
    },
    draw(me, s, st) {
      AT.forEach((_, i) => rope(s, ends[i]!, st.tick / 60 + i * 2, Math.exp(-(st.tick - me.tick[i]!) / 40) * me.much[i]!, (st.tick - me.tick[i]!) / 60))
    },
  }
  site.actor(actor)
}
/** It hangs a little, and when somebody has been at it it swings. */
function rope(s: Sink, [a, b]: readonly [V3, V3], t: number, much: number, since: number): void {
  const swing = much * Math.cos(since * 11)
  // Along the track, the way they drive.
  const [nx, nz] = [b[2] - a[2], a[0] - b[0]], l = Math.hypot(nx, nz)
  const p = (u: number): V3 => {
    const k = 4 * u * (1 - u)
    return add(mix3(a, b, u), [(nx / l) * swing * k, -SAG * k + 0.5 * Math.abs(swing) * k, (nz / l) * swing * k])
  }
  const n = FLAGS + 1
  for (let i = 0; i < n; i++) rod(s, WORLD, p(i / n), p((i + 1) / n), 0.03, white, 5)
  for (let i = 1; i < n; i++) {
    const o = p(i / n), w = 0.27, wave = 0.16 * Math.sin(t * 3.1 + i * 1.3) + 0.5 * swing
    const [ax, az] = [((b[0] - a[0]) / l) * w, ((b[2] - a[2]) / l) * w]
    const q: V3 = [o[0] - ax, o[1], o[2] - az], r: V3 = [o[0] + ax, o[1], o[2] + az], tip: V3 = [o[0] + (nx / l) * wave, o[1] - 0.62, o[2] + (nz / l) * wave]
    for (const k of [1, -1]) {
      s.room(3)
      for (const v of k > 0 ? [q, r, tip] : [r, q, tip]) s.corner(v[0], v[1], v[2], (nx / l) * k, 0, (nz / l) * k, COLOURS[i % 4]!, STUFF.cloth)
    }
  }
}
