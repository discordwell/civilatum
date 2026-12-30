import { mul, turned } from '../../../deadwatch/ending/mesh'
import type { Actor, GiftKind, Site, V3 } from '../../types'
import { KINDS } from './all'
import { near, shove } from './rules'

// Where one of the six lies until he comes: it moves by itself, and cannot wait when he is near.
//
//   gift(site, 'spring', x, z)            on the land
//   gift(site, 'balloon', x, z, { y: 21.4, abs: true })

interface Home { yaw: number; glad: number; back: number }
/** It sees him from here, and hopes from here. So much larger it lies there than it is in the gap. */
const SEES = 40, HOPES = 12, LARGE = 1.3

export function gift(site: Site, kind: GiftKind, x: number, z: number, how: { y?: number; abs?: boolean; yaw?: number } = {}): void {
  const at: V3 = [x, how.abs ? how.y ?? 0 : (site.land(x, z) || 0) + (how.y ?? 0), z]
  const id = `gift-${kind}-${Math.round(x)}-${Math.round(z)}`
  const k = KINDS[kind]
  site.actor({
    id, at, wakes: 120, seen: 190,
    begin: () => ({ yaw: how.yaw ?? 0, glad: 0, back: 0 }),
    step(me, s) {
      const away = s.gifts?.away[id]
      if (away !== undefined && away > s.tick) return void (me.back = 0)
      if (away !== undefined && !me.back) me.back = s.tick
      const r = s.ride, far = Math.hypot(r.at[0] - at[0], r.at[2] - at[2])
      const want = far < SEES ? Math.atan2(at[2] - r.at[2], r.at[0] - at[0]) : me.yaw + 0.005
      me.yaw += Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)) * 0.12
      me.glad += ((far < HOPES ? 1 : 0) - me.glad) * 0.08
      if (r.kind === 'wheel' && near(s, r, at)) shove(s, { kind, home: id, n: 0, tick: s.tick }, at)
    },
    draw(me, sink, s, shot) {
      if ((s.gifts?.away[id] ?? 0) > s.tick) return
      const t = s.tick / 60 + x
      const age = me.back ? Math.min(1, (s.tick - me.back) / 20) : 1
      const far = Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2])
      const size = LARGE * age * Math.max(1, Math.min(1.5, far / 50))
      const mood = { t, s, g: { kind, home: id, n: 0, tick: -1e6 }, stuck: null, glad: me.glad, shot }
      const beat = (t % 2.6) / 0.45
      const up = k.lies ? 0 : (beat < 1 ? Math.sin(beat * Math.PI) * 0.3 : 0) * (1 - me.glad) + Math.abs(Math.sin(t * 6.2)) * 0.55 * me.glad
      const f = turned([at[0], at[1] + 0.02 + up, at[2]], me.yaw)
      const g = { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) }
      if (k.lies) k.lies(sink, g, mood)
      else k.draw(sink, { ...g, o: [g.o[0], g.o[1] - k.foot * size, g.o[2]] }, mood)
    },
  } satisfies Actor<Home>)
}
