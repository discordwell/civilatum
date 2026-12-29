import type { V3 } from '../../../deadwatch/ending/mesh'
import { turned } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { find } from '../../isle/finds'
import { say } from '../../ride/moments'
import type { Actor, Body, Site, State } from '../../types'
import { BALCONY, F, PIPE, PIPE_HIGH, PIPE_LIP, RUNUP, SEESAW, SEESAWS } from './plan'
import { arrows, C, slab, stops, way } from './shapes'

// What was put up here when nobody drove a car any more, for somebody on a cheese: a ramp to the first seesaw, whose end is up in the
// air because an anvil lies on the other one; railings on the half pipe, and on its south side a balcony for the jack in the box.

const TOP = F + PIPE_HIGH + 0.03
const WALL = PIPE_LIP + PIPE.deck
/** Where the box stands, across the pipe: in the middle of all there is to land on. */
const JACK = PIPE.z + PIPE_LIP + (PIPE.deck + BALCONY) / 2

function runUp(site: Site): void {
  const { x0, x1, high } = RUNUP
  const n = 12
  const points: V3[] = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [x0 + (x1 - x0) * u, F + high * u * u * (3 - 2 * u), SEESAW.z]
  })
  const st = stops(points, points.map((): V3 => [0, 1, 0]))
  site.draw((s) => way(s, st, { half: SEESAW.wide / 2 + 0.15, down: F - 0.2, edge: 0.2 }), { solid: true, floor: 'wood' })
  site.draw((s) => arrows(s, st, [4, 8], 0.6, 0.8))
  // Whoever just holds W stays on the planks.
  site.way({ id: 'planks', pull: 3.2, points: [[x0 - 4, F + SEESAW.high, SEESAW.z], [SEESAWS[2].x + 9, F + SEESAW.high, SEESAW.z]] })
}

function railings(site: Site): void {
  const { x0, x1, z } = PIPE
  const south = z + WALL + BALCONY, north = z - WALL
  site.draw((s) => {
    for (let i = 0; i < 16; i++) slab(s, x0 + 3 * i, x0 + 3 * (i + 1), TOP - 0.3, TOP, z + WALL, south, i % 2 ? C.blue : C.pale)
    // On the north side it begins later: the eye of whoever rolls up the ramp to the seesaws is there.
    for (const [k, end, from] of [[1, south, x0], [-1, north, x0 + 12]] as const) {
      const rail = end - k * 0.15
      for (let x = from + 0.15; x < x1; x += 2.98) slab(s, x - 0.12, x + 0.12, TOP, TOP + 1.1, rail - 0.12, rail + 0.12, C.white)
      slab(s, from, x1, TOP + 0.85, TOP + 1.12, rail - 0.15, rail + 0.15, C.red)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  // What holds the balcony up, clear of the pipe's name.
  site.draw((s) => {
    for (const x of [x0 + 0.6, 196.6, 204, 214, x1 - 0.6]) {
      slab(s, x - 0.18, x + 0.18, F - 0.2, TOP - 0.3, south - 0.5, south - 0.14, C.red)
      slab(s, x - 0.14, x + 0.14, TOP - 0.62, TOP - 0.3, z + WALL, south - 0.14, C.deep)
    }
  }, { solid: true, floor: 'metal', seen: 300 })
}

/** The jack in the box cannot wait: whoever pumps himself up the pipe sees it hop along its balcony, to where he is going to come up. */
interface Jack { x: number; from: number; to: number; t: number }
const JUMP = { ticks: 20, far: 2.2, high: 1.1 }
const jack: Actor<Jack> = {
  id: 'flips.jack', at: [PIPE.x0 + 24, TOP, JACK], wakes: 110,
  begin: () => ({ x: PIPE.x0 + 24, from: 0, to: 0, t: JUMP.ticks }),
  body: (me): readonly Body[] => {
    const u = me.t / JUMP.ticks
    return [{ shape: 'ball', f: turned([me.x, TOP + 0.03 + 4 * u * (1 - u) * JUMP.high, JACK], 0), half: [0.05, 0.05, 0.05], floor: 'card' }]
  },
  step(me, s: State) {
    if (s.found.includes('jack')) return
    if (me.t < JUMP.ticks) {
      const u = ++me.t / JUMP.ticks
      me.x = me.from + (me.to - me.from) * u
      return
    }
    const [x, y, z] = s.ride.at
    if (Math.abs(z - PIPE.z) > WALL + BALCONY || x < PIPE.x0 || x > PIPE.x1 || y > TOP + 12 || Math.abs(x - me.x) < 0.7) return
    Object.assign(me, { from: me.x, to: clamp(me.x + clamp(x - me.x, -JUMP.far, JUMP.far), PIPE.x0 + 2, PIPE.x1 - 2), t: 0 })
    say(s, 'knock', 1, [me.x, TOP, JACK], 0.4, 'jack')
  },
  draw() {},
}

export function setBalcony(site: Site): void {
  runUp(site)
  railings(site)
  site.actor(jack)
  find(site, 'jack', 0, 0, { on: jack.id, at: [0, 0, 0] })
}
