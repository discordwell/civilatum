import { mul, turned } from '../../../deadwatch/ending/mesh'
import type { Actor, GiftKind, Site, V3, World } from '../../types'
import { along } from '../../places/ring/road'
import { find, shown } from '../finds'
import { KINDS } from './all'
import { near, shove } from './rules'

// Where each of the six lies until he comes: it moves by itself, and cannot wait when he is near.
//
//   gift(site, 'spring', x, z)              on whatever is there
//   gift(site, 'balloon', x, z, 45)         the highest thing below that height

/** Metres along the ring road (places/ring/road.ts). */
const WEST = 296

interface Home { yaw: number; glad: number; back: number; y: number | null }
/** From here it sees him, and hopes; before that it goes round once in six seconds. So much larger it lies there than it is in the gap. */
const HOPES = 12, ROUND = (Math.PI * 2) / 360, LARGE = 1.3

export function gift(site: Site, kind: GiftKind, x: number, z: number, from?: number): void {
  const land = site.land(x, z) || 0, id = `gift-${kind}-${Math.round(x)}-${Math.round(z)}`
  const k = KINDS[kind]
  const at = (me: Home): V3 => [x, me.y ?? land, z]
  site.actor({
    id, at: [x, from ?? land, z], wakes: 120, seen: 190,
    begin: () => ({ yaw: 0, glad: 0, back: 0, y: null }),
    lure: (me, s) => (me.y === null || (s.gifts?.away[id] ?? 0) > s.tick ? null : at(me)),
    step(me, s, w: World) {
      me.y ??= w.solid.under(x, from ?? land + 2, z)?.y ?? land
      const away = s.gifts?.away[id]
      if (away !== undefined && away > s.tick) return void (me.back = 0)
      if (away !== undefined && !me.back) me.back = s.tick
      const r = s.ride, far = Math.hypot(r.at[0] - x, r.at[2] - z)
      const to = Math.atan2(z - r.at[2], r.at[0] - x) - me.yaw
      me.yaw += far < HOPES ? Math.atan2(Math.sin(to), Math.cos(to)) * 0.12 : ROUND
      me.glad += ((far < HOPES ? 1 : 0) - me.glad) * 0.08
      if (r.kind === 'wheel' && near(s, r, at(me))) shove(s, { kind, home: id, n: 0, tick: s.tick }, at(me))
    },
    lights: (me, s) => (me.y === null || (s.gifts?.away[id] ?? 0) > s.tick ? [] : [shown(at(me))]),
    draw(me, sink, s, shot) {
      if (me.y === null || (s.gifts?.away[id] ?? 0) > s.tick) return
      const o = at(me), t = s.tick / 60 + x
      const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
      const size = LARGE * (me.back ? Math.min(1, (s.tick - me.back) / 20) : 1) * Math.max(1, Math.min(1.5, far / 50))
      const mood = { t, s, g: { kind, home: id, n: 0, tick: -1e6 }, stuck: null, glad: me.glad, shot }
      const up = k.lies ? 0 : (0.3 + 0.06 * Math.sin(t * 1.9)) * (1 - me.glad) + Math.abs(Math.sin(t * 6.2)) * 0.55 * me.glad
      const f = turned([o[0], o[1] + 0.02 + up, o[2]], me.yaw)
      const g = { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) }
      if (k.lies) k.lies(sink, g, mood)
      else k.draw(sink, { ...g, o: [g.o[0], g.o[1] - k.foot * size, g.o[2]] }, mood)
    },
  } satisfies Actor<Home>)
}

/** Each lies where it is most fun; what it is for stands in sight of it. */
export function gifts(site: Site): void {
  // Right behind the first gate, where everybody comes by; whoever is new has it brought to him instead, wherever he goes (first/duck.ts). Beside the mother of all ducklings;
  // where the paddling pool is.
  gift(site, 'duck', 0, 181)
  const west = along(WEST)
  // And the hat that is good for a road with room on both sides, before it comes to the folder it is from.
  find(site, 'cowboy', west.x, west.z, { also: true })
  gift(site, 'duck', 150, 94)
  gift(site, 'duck', -32, -254)
  // Below what is just too high.
  gift(site, 'spring', -26, 214)
  gift(site, 'spring', 172, -128)
  gift(site, 'spring', 58, -222)
  gift(site, 'spring', -6, 106)
  // Five turns before the loop; before the wall of cartons; before the gate of the race; and on the prairie.
  gift(site, 'firework', 163, -190.5)
  gift(site, 'firework', 50, -163)
  gift(site, 'firework', 159, 111)
  gift(site, 'firework', -186, 168)
  // On edges: at the end of the road up, on the deck of the stunt lot, on the roof of the filling station; and before the diving board on the hill over the sea (coast/dive.ts).
  gift(site, 'balloon', -7, 23, 46)
  gift(site, 'balloon', 137, -160, 22)
  // In its corner away from the road: elsewhere it stood before whoever rides the line of that place (exit/line.ts).
  gift(site, 'balloon', -175, -160.8, 26)
  // Where one sees what one writes: the grey plate, the foot of the Heap, wet sand.
  gift(site, 'pen', 20, 240)
  gift(site, 'pen', 12, 96)
  gift(site, 'pen', 34, -250)
  gift(site, 'pen', -170, -98)
  // Before whatever stands in rows.
  gift(site, 'brick', 12, 222)
  gift(site, 'brick', 169, -14)
  gift(site, 'brick', 212, -150)
  gift(site, 'brick', 186, 74)
}
