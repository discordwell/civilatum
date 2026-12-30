import { box, hex, turned, WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, white } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { toEye } from '../../isle/bubble'
import { say } from '../../ride'
import { STUFF, type Actor, type Prop, type Shot, type Site, type State } from '../../types'
import { at, into, part, put } from './bake'
import { bowl, drawPeg, NAMES, newPeg, stepPeg, topple, type One } from './crowd'
import { WEST } from './ground'
import { theWest } from './river'
import { words } from './words'

// THE WEST. A piece of the grey plate laid on the grass at the end of the land, a sign on it, and behind it the sea. There is
// nothing here yet. A queue of pegs with suitcases waits for it, and it moves on, every quarter of a minute, by one.

const HALF = 6, THICK = 0.3
/** The queue stands so far to the left of the sign's middle: one reads the sign past their names. */
const ASIDE = 3.4
const grey = hex(0xb6bfca)
const stud: Prop = {
  id: 'west stud', seen: 130,
  draw: (s) => lathe(s, WORLD, [[0, 0.44], [0.17, 0.44], [0.2, 0.4]], grey, 10, 0, 'top'),
}
interface WestMe { all: One[]; line: number[]; moved: number; away: number; y: number }
const MOVES = 900

/** A name over somebody, for whoever is near: it turns to the eye. */
export function nameTag(s: Sink, o: V3, name: string, shot: Shot): void {
  const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
  const f = toEye(o, shot)
  const p = part(`name ${name}`, (k) => {
    words(k, at(WORLD, [0.02, -0.02, -0.02]), name, { high: 0.3, colour: hex(0x302035), fat: 1.5, stuff: STUFF.flat })
    words(k, WORLD, name, { high: 0.3, colour: white, fat: 0.62, stuff: STUFF.flat })
  })
  const k = Math.max(1, far / 11)
  put(s, p, { o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: f.z })
}

export function west(site: Site): void {
  const y = WEST.y - 0.02
  const f = turned([WEST.x, y, WEST.z], WEST.yaw + Math.PI)
  site.draw((s) => box(s, at(f, [0, THICK / 2 - 0.5, 0]), [HALF, THICK / 2 + 0.5, HALF], grey, STUFF.matt), { solid: true, floor: 'plate', seen: 500 })
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const p = at(f, [-5 + i * 2, THICK, -5 + j * 2]).o
    site.put(stud, p[0], p[2], { y: p[1], abs: true })
  }
  const board = at(f, [-4.4, THICK, 0])
  site.draw((s) => theWest(s, board), { solid: true, floor: 'wood', seen: 500 })

  const slot = (k: number): V3 => {
    const p = at(f, [-1.7 + k * 1.45, 0, ASIDE + (k % 2) * 0.24 - 0.1]).o
    const on = Math.abs(-1.7 + k * 1.45) < HALF
    return [p[0], on ? y + THICK : site.land(p[0], p[2]), p[2]]
  }
  const queue: Actor<WestMe> = {
    id: 'trail.west', at: f.o, wakes: 130, seen: 300,
    begin: () => ({ all: Array.from({ length: 7 }, (_, i) => newPeg(slot(i), WEST.yaw, i, { case: i % 2 === 0, name: i })), line: [0, 1, 2, 3, 4, 5, 6], moved: 0, away: 0, y }),
    step(me, s, w) {
      const r = s.ride.at
      const far = Math.hypot(r[0] - f.o[0], r[2] - f.o[2])
      // Whoever comes back finds one more, and he has a plaster on.
      if (far > 90) me.away++
      else {
        if (me.away > 900 && me.all.length < 12) {
          me.line.push(me.all.length)
          me.all.push(newPeg(slot(me.all.length), WEST.yaw, me.all.length, { plaster: true, case: true, name: me.all.length }))
        }
        me.away = 0
      }
      if (s.tick - me.moved > MOVES) {
        me.moved = s.tick
        me.line.push(me.line.shift()!)
        say(s, 'queue', 1, f.o)
      }
      const ground = (x: number, from: number, z: number): number => w.solid.under(x, from + 0.4, z)?.y ?? y
      me.line.forEach((i, k) => {
        const p = me.all[i]!
        const home = slot(k)
        // The one who was the first goes round the others.
        const l = into(f, p.at)
        const goes = Math.hypot(home[0] - p.at[0], home[2] - p.at[2]) > 3.2
        const to = goes ? at(f, [l[0] + 1.6, 0, ASIDE - 2.1]).o : home
        if (!p.down && s.tick - me.moved < k * 5) return
        stepPeg(p, s, { at: [to[0], goes ? ground(to[0], p.at[1] + 1, to[2]) : home[1], to[2]], yaw: WEST.yaw }, ground)
        bowl(p, s)
      })
      // One takes the next one with him.
      for (const p of me.all) if (p.down && s.tick - p.down < 40) for (const q of me.all)
        if (q !== p && !q.down && Math.hypot(q.at[0] - p.at[0], q.at[2] - p.at[2]) < 0.8 && Math.hypot(p.v[0], p.v[2]) > 1.5) topple(q, s, [p.v[0] * 0.7, 2.2, p.v[2] * 0.7])
    },
    heard(me) {
      me.all.forEach((p) => {
        if (p.down || p.hop) return
        p.hop = 0.001
        p.from = p.at
        p.to = p.at
      })
    },
    draw(me, sink, s, shot) {
      me.all.forEach((p, i) => drawPeg(sink, p, shot, { live: lives(s, me, i) }))
      // The nearest three say who they are, one over the other: the one furthest from the eye on top.
      const far = (p: One, o: V3 = s.ride.at): number => Math.hypot(p.at[0] - o[0], p.at[2] - o[2])
      me.all.filter((p) => !p.down && far(p) < 12).sort((p, q) => far(p) - far(q)).slice(0, 3).sort((p, q) => far(p, shot.at) - far(q, shot.at))
        .forEach((p, i) => nameTag(sink, [p.at[0], p.at[1] + 1.95 + i * 0.5, p.at[2]], nameOf(s, p.name ?? 0), shot))
    },
  }
  site.actor(queue)
  const from = at(f, [22, 0, 0.5]).o
  site.spot('west', from[0], from[2], WEST.yaw)
}
export const nameOf = (s: State, i: number): string => (s.names?.length ? s.names[i % s.names.length]! : NAMES[i % NAMES.length]!)
