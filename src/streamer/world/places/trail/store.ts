import { turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, ink, lathe, line } from '../../../roll/props/kit'
import { beginFall, say } from '../../ride'
import type { Actor, Body, Site, State } from '../../types'
import { at, into, part, put } from './bake'
import { drawPeg, newPeg, type One } from './crowd'
import { dust } from './hotel'
import { peg } from './pegs'
import { bathtub, piano } from './river'
import { dampen } from './sums'
import { PORCH, SHED } from './town'

// EVERYTHING MUST GO WEST. Whoever drives through a shed has bought what is in it, and it comes down from above. The first thing in
// the north shed is a hat. The next time it is something bigger.

type Goods = 'bathtub' | 'piano' | 'pianist'
/** What comes down in each shed, one after the other; the last one again and again. */
const SELLS: Record<'hats' | 'pianos', readonly Goods[]> = { hats: ['bathtub', 'piano', 'pianist'], pianos: ['piano', 'bathtub', 'pianist'] }
/** Something he has bought: it falls, it rolls into the street, it lies there. */
interface Sold { what: Goods; at: V3; v: V3; yaw: number; tip: number; tipV: number; hit: number; since: number; gone: number }
interface StoreMe { n: { hats: number; pianos: number }; was: { hats: boolean; pianos: boolean }; sold: Sold[]; bell: number; near: boolean; yaw: number; glad: number; wavers: One[] }
interface Where { hats: Frame; pianos: Frame; porch: Frame }

const FALLS = 0.62, G = 26, LIES = 3600

export function store(site: Site, where: Where, along: number): void {
  const { porch } = where
  const ground = porch.o[1]
  const way: V3 = [Math.cos(along), 0, -Math.sin(along)]
  const stand = at(porch, [PORCH.long - 2, PORCH.high, 0])

  const actor: Actor<StoreMe> = {
    id: 'trail.store', at: porch.o, wakes: 100, seen: 260,
    begin: () => ({ n: { hats: 0, pianos: 0 }, was: { hats: false, pianos: false }, sold: [], bell: -1e6, near: false, yaw: 0, glad: -1e6,
      wavers: [0, 1].map((i) => newPeg(at(porch, [-1.6 - i * 1.1, PORCH.high, i ? 0.45 : -0.35]).o, 0, i + 4)) }),
    step(me, s, w) {
      const r = s.ride
      const far = Math.hypot(r.at[0] - porch.o[0], r.at[2] - porch.o[2])
      // A customer.
      if (far < 20 && !me.near) {
        me.bell = s.tick
        say(s, 'bell', 1, stand.o)
      }
      me.near = far < (me.near ? 26 : 20)
      const you = Math.atan2(stand.o[2] - r.at[2], r.at[0] - stand.o[0])
      me.yaw = dampen(me.yaw, me.near ? Math.atan2(Math.sin(you - along - Math.PI), Math.cos(you - along - Math.PI)) : Math.sin(s.tick * 0.006) * 0.8, 0.1)
      for (const shed of ['hats', 'pianos'] as const) {
        const [x, y, z] = into(where[shed], r.at)
        const inside = Math.abs(x) < SHED.long && Math.abs(z) < SHED.wide && y > -1 && y < 4
        const comes = inside && !me.was[shed]
        me.was[shed] = inside
        if (!comes || s.fall || Math.abs(r.v) < 1) continue
        // The hat comes first, and only the hat.
        if (shed === 'hats' && s.tick - (s.moments.find((m) => m.kind === 'hat' && m.what === 'cowboy')?.tick ?? -1e6) < 400) continue
        if (shed === 'hats' && !s.found.includes('cowboy')) continue
        const what = SELLS[shed][Math.min(me.n[shed]++, 2)]!
        // It comes down where he will be. Whoever brakes sees it come down before him.
        const ahead = Math.max(-SHED.long + 0.8, Math.min(SHED.long - 0.8, x + Math.sign(-x) * Math.abs(r.v) * FALLS))
        const p = at(where[shed], [ahead, 0, z * 0.9]).o
        me.sold.push({ what, at: [p[0], ground + 0.5 * G * FALLS * FALLS + 1.6, p[2]], v: [0, 0, 0], yaw: along + Math.PI * 0.5 + (s.tick % 7) * 0.1, tip: 0, tipV: 0, hit: 0, since: s.tick, gone: 0 })
        if (me.sold.length > 5) me.sold.shift()
        say(s, 'sold', 3, p, 1, what)
        me.glad = s.tick
      }
      for (const b of me.sold) move(b, s)
      me.sold = me.sold.filter((b) => !(s.tick - b.since > LIES && (far > 40 || s.tick - b.since > LIES * 2)))

      function move(b: Sold, st: State): void {
        if (b.hit > 2 && b.v[1] === 0 && Math.hypot(b.v[0], b.v[2]) < 0.05) return
        b.v = [b.v[0], b.v[1] - G / 60, b.v[2]]
        b.at = [b.at[0] + b.v[0] / 60, b.at[1] + b.v[1] / 60, b.at[2] + b.v[2] / 60]
        b.tip += b.tipV / 60
        const under = !st.fall && Math.hypot(b.at[0] - r.at[0], b.at[2] - r.at[2]) < 1.75 && b.hit === 0
        const low = Math.max(ground, site.land(b.at[0], b.at[2]) || ground)
        const floor = under ? r.at[1] + 2.1 : low
        if (b.at[1] > floor) return
        if (under) {
          beginFall(w, st, 'squash')
          say(st, 'crash', 4, b.at, 1, b.what)
        } else say(st, 'crash', b.hit ? 1 : 3, b.at, b.hit ? 0.3 : 0.8, b.what)
        b.hit++
        b.at = [b.at[0], floor, b.at[2]]
        // Off him, and on down the street, end over end.
        if (b.hit === 1) {
          const side = into(porch, b.at)[2] > 0 ? 1 : -1
          b.v = [way[0] * 11 - porch.z[0] * side * 2.6, 7.6, way[2] * 11 - porch.z[2] * side * 2.6]
          b.tipV = -6.5
        } else if (b.hit === 2) {
          b.v = [way[0] * 5, 3.4, way[2] * 5]
          b.tipV = -3
        } else {
          b.v = [0, 0, 0]
          b.tipV = 0
          // On its feet, or on its back.
          b.tip = Math.round(b.tip / (Math.PI / 2)) * (Math.PI / 2)
        }
      }
    },
    body(me) {
      const out: Body[] = []
      for (const b of me.sold) if (b.hit > 2) out.push({ shape: 'box', f: at(turned(b.at, b.yaw), [0, 0.95, 0]), half: b.what === 'bathtub' ? [1.7, 0.95, 1] : [0.95, 1.1, 1.5], floor: 'wood' })
      return out
    },
    hit(me, _i, hard, s) { if (hard > 2 && me.sold.some((b) => b.what !== 'bathtub')) say(s, 'plink', 1, s.ride.at, Math.min(1, hard / 8)) },
    draw(me, sink, s, shot) {
      const t = s.tick / 60
      const d = Math.hypot(porch.o[0] - shot.at[0], porch.o[2] - shot.at[2])
      for (const b of me.sold) {
        // It turns about its middle.
        const f = turned([b.at[0], b.at[1] + 1.15, b.at[2]], b.yaw)
        const g = at(at(f, [0, 0, 0], 0, b.tip), [0, -1.15, 0])
        put(sink, part(b.what === 'bathtub' ? 'bathtub' : 'piano', (k) => (b.what === 'bathtub' ? bathtub(k, WORLD) : piano(k, WORLD))), g)
        if (b.what === 'pianist') {
          // He does not stop playing.
          const hop = Math.abs(Math.sin(t * 9)) * 0.12
          peg(sink, at(g, [1.15, hop, Math.sin(t * 2.3) * 0.5], Math.PI), { colour: 5, hat: 'bowler', squash: hop > 0.05 ? -0.06 : 0.06, lids: 0.5 })
        }
        const u = (s.tick - b.since) / 60 - FALLS
        if (u > 0 && u < 0.6) dust(sink, [b.at[0] - b.v[0] * u, ground, b.at[2] - b.v[2] * u], u / 0.6, 3.2)
      }
      if (d > 170) return
      const rings = (s.tick - me.bell) / 60
      const glad = (s.tick - me.glad) / 60
      const hop = rings < 0.9 ? Math.abs(Math.sin(rings * 10.5)) * 0.35 : glad < 1.6 ? Math.abs(Math.sin(glad * 8)) * 0.5 : 0
      peg(sink, at(stand, [0, hop, 0], me.yaw), { colour: 7, hat: 'bowler', moustache: true, squash: hop > 0.05 ? -0.1 : rings < 0.9 || glad < 1.6 ? 0.14 : 0 }, d > 60)
      const swing = rings < 1.6 ? Math.sin(rings * 26) * 0.6 * (1 - rings / 1.6) : 0
      put(sink, part('store bell', bell), at(porch, [PORCH.long - 0.55, 3.35, 0], 0, swing))
      me.wavers.forEach((p, i) => {
        const y = me.near && (t * 1.4 + i * 0.5) % 1 < 0.5 ? Math.sin(((t * 1.4 + i * 0.5) % 1) * 2 * Math.PI) * 0.4 : 0
        const you = Math.atan2(p.at[2] - s.ride.at[2], s.ride.at[0] - p.at[0])
        drawPeg(sink, { ...p, at: [p.at[0], p.at[1] + y, p.at[2]], yaw: me.near ? you : along + Math.PI + i }, shot)
      })
    },
  }
  site.actor(actor)
}
const bell = (s: Sink): void => {
  line(s, WORLD, [0, 0, 0], [0, 0.55, 0], 0.03, ink, 4)
  lathe(s, at(WORLD, [0, -0.38, 0]), [[0, 0.34], [0.08, 0.27], [0.3, 0.2], [0.42, 0.05]], gold, 10, 1)
  lathe(s, at(WORLD, [0, -0.46, 0]), [[0, 0.08], [0.1, 0.08]], ink, 6)
}
