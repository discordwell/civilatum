import { kraft } from '../../things/packing'
import { box, hex, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, line, oak, white } from '../../../roll/props/kit'
import { duckling } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { HIS } from '../../places/rally/race'
import { LAP, highAt, trackAt, trackNear } from '../../places/rally/line'
import { GRID } from '../../places/rally/marks'
import { racersOf } from '../../places/rally/racers'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { homeOf } from './out'
import { clamp, wrap } from './sums'
import { ducklings } from './who'

// The race of the five ducks goes on without him, and his place on the grid is free. The ducklings want him to drive in it: as many as are home stand beside his place with a piece of cardboard,
// and it has his number on it. Stands he there, he has it on his back; they run behind him all the way round, and at the end they jump, wherever he has come in.

export const YOUNG = 'rally.young'
/** `on`: they are with him and not behind their mother; `worn`: the tick at which he got the number, 0 without one; `path`: where he went, a point every so often. */
export interface Young { on: boolean; all: { at: [number, number, number]; yaw: number; step: number }[]; worn: number; path: [number, number, number][] }
export const youngOf = (s: State): Young | undefined => s.cast[YOUNG] as Young | undefined

const [AT, SIDE] = GRID[HIS]!
/** Beside the road, on the side of it where his place is; and the card they lean on. */
const EDGE = Math.sign(SIDE) * 8.2
const stands = (i: number, n: number): V3 => { const { at: [x, , z] } = trackAt(LAP + AT + 0.6 + (i - (n - 1) / 2) * 1.15 + (i > (n - 1) / 2 ? 0.7 : -0.7), EDGE + 0.2 * (i % 2)); return [x, 0, z] }
const COMES = 46, GOES = 74, POINT = 0.6, FIRST = 3.2, NEXT = 1.25
const round = (v: number): number => Math.round(v * 100) / 100

export function young(site: Site): void {
  const place = trackAt(LAP + AT, SIDE).at, card = trackAt(LAP + AT + 0.6, EDGE)
  const y = site.land(card.at[0], card.at[2]), leans = turned([card.at[0], y, card.at[2]], card.yaw + (EDGE < 0 ? -1 : 1) * Math.PI / 2)
  site.actor({
    id: YOUNG, at: place, wakes: 330, seen: 330,
    begin: () => ({ on: false, all: [], worn: 0, path: [] }),
    step(me, s, w) {
      const home = homeOf(s), n = home ? ducklings(home).length : 0, r = s.ride, race = racersOf(s)?.race
      if (!n || home!.there.includes('ducks')) return void Object.assign(me, { on: false, all: [], worn: 0, path: [] })
      const far = Math.hypot(r.at[0] - place[0], r.at[2] - place[2]), runs = !!race && (race.is === 'on' || (race.is === 'after' && s.tick - race.since < 260)), mine = !!race && race.is !== 'none'
      if (!me.on && (mine || far < COMES)) me.on = true
      if (me.on && !mine && far > GOES) Object.assign(me, { on: false, worn: 0, path: [] })
      if (!me.on) return
      if (me.all.length < n) {
        // From behind their mother they come over.
        const from = w.spots['rally.mother']!.at
        while (me.all.length < n) me.all.push({ at: [round(from[0] - me.all.length * 0.6), from[1], round(from[2] + 0.8)], yaw: 0, step: 0 })
      }
      if (!me.worn && race && (race.is === 'gather' || race.is === 'count') && race.stands > 20) {
        me.worn = s.tick
        say(s, 'peep', 2, r.at, 1, 'duckling')
      }
      const last = me.path.at(-1)
      if (!s.fall && (!last || Math.hypot(last[0] - r.at[0], last[2] - r.at[2]) > POINT)) {
        me.path.push([round(r.at[0]), round(r.at[1]), round(r.at[2])])
        if (me.path.length > 24) me.path.shift()
      }
      me.all.forEach((d, i) => {
        const q = runs ? me.path[Math.max(0, me.path.length - 1 - Math.round((FIRST + i * NEXT) / POINT))] : stands(i, n), to = q ?? d.at
        const [dx, dz] = [to[0] - d.at[0], to[2] - d.at[2]], l = Math.hypot(dx, dz), v = Math.min(l, runs ? Math.min(0.62, 0.05 + l * 0.12) : 0.085)
        if (l > 0.06) {
          d.at = [d.at[0] + (dx / l) * v, d.at[1], d.at[2] + (dz / l) * v]
          d.step = (d.step + v * 0.42) % 100
          d.yaw = wrap(d.yaw + wrap(Math.atan2(-dz, dx) - d.yaw) * 0.25)
        } else d.yaw = wrap(d.yaw + wrap(Math.atan2(d.at[2] - r.at[2], r.at[0] - d.at[0]) - d.yaw) * 0.12)
        const ground = w.solid.under(d.at[0], d.at[1] + 2.4, d.at[2])?.y ?? highAt(trackNear(d.at[0], d.at[2], d.at[1]).s)
        d.at[1] += clamp(ground - d.at[1], -0.3, 0.3)
      })
    },
    draw(me, sink, s, shot) {
      if (!me.on) return
      const race = racersOf(s)?.race, glad = race?.is === 'count' || race?.is === 'after'
      me.all.forEach((d, i) => {
        const far = Math.hypot(d.at[0] - shot.at[0], d.at[2] - shot.at[2])
        if (far > 150) return
        const hop = glad ? Math.abs(Math.sin(s.tick * 0.17 + i)) * 0.55 : 0
        const f = turned([d.at[0], d.at[1] + hop, d.at[2]], d.yaw), k = 1.2
        duckling(sink, sized(f, k), { step: hop ? s.tick / 16 : d.step, jump: hop > 0.2 ? (i % 2 ? 0.75 : 0.41) : 0, call: Number(glad || Math.sin(s.tick / 9 + i * 1.7) > 0.8), live: lives(s, d, i) })
      })
      // Until he has it they hold it up.
      if (!me.worn && Math.hypot(card.at[0] - shot.at[0], card.at[2] - shot.at[2]) < 120) {
        const g = at(leans, [0.1, 0, 0], 0, 0, 0.1 + 0.03 * Math.sin(s.tick * 0.07))
        line(sink, g, [-0.06, 0, 0], [-0.06, 2.1, 0], 0.05, oak, 5)
        number(sink, at(g, [0, 1.45, 0], Math.PI / 2), 0.62)
      }
    },
  } satisfies Actor<Young>)
}

/** A piece of a box with a 2 on it, in marker: the frame's z to whoever reads. */
function number(s: Sink, f: Frame, k: number): void {
  block(s, f, [k, k * 0.92, 0.03], kraft, 0.02, STUFF.card)
  box(s, at(f, [0, 0, 0.032]), [k * 0.88, k * 0.8, 0.004], white, STUFF.paper)
  write(s, at(f, [0, 0, 0.042]), '2', { high: k * 1.25, fat: 0.95, seed: 2 })
}
/** On his back, on two strings: `body` is his chest, looking along +x. */
export function bib(s: Sink, st: State, body: Frame): void {
  const worn = youngOf(st)?.worn
  if (!worn) return
  const k = Math.min(1, (st.tick - worn) / 12), pops = k * (1 + 0.35 * Math.sin(k * Math.PI))
  const g = at(body, [-0.5, 0.1, 0], -Math.PI / 2, -0.12 + 0.05 * Math.sin(st.tick * 0.2))
  number(s, { ...g, x: scaled(g.x, pops), y: scaled(g.y, pops), z: scaled(g.z, pops) }, 0.46)
  for (const z of [-0.28, 0.28]) line(s, body, [-0.44, 0.42, z], [0.1, 0.5, z * 0.8], 0.022, white, 4)
}
const scaled = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
