import { atIn, turned } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { at, block } from '../../../roll/props/kit'
import { lives, regard, blink } from '../../cast/craft/alive'
import { jack as inHisBox } from '../../cast/figures'
import { piece } from '../../cast/paint'
import { find } from '../../isle/finds'
import { say } from '../../ride/moments'
import type { Actor, Body, Frame, RGB, Site, State } from '../../types'
import { BALCONY, F, PIPE, PIPE_HIGH, PIPE_LIP, RUNUP, SEESAW, SEESAWS } from './plan'
import { arrows, C, slab, stops } from './shapes'
import { seesaws, type SeesawState } from './toys'

// What was put up here when nobody drove a car any more, for somebody on a cheese: a board up to the first seesaw, whose end is in the
// air because an anvil lies on the other one; railings on the half pipe, and on its south side a balcony for the jack in the box.

const TOP = F + PIPE_HIGH + 0.03
/** All his colours are that of paper, for the edge round him. */
const PAPER = Array.from({ length: 10 }, (): RGB => [1.3, 1.27, 1.2])
const WALL = PIPE_LIP + PIPE.deck
/** Where the box stands, across the pipe: in the middle of all there is to land on. */
const JACK = PIPE.z + PIPE_LIP + (PIPE.deck + BALCONY) / 2

/** A board that leans on the near end of the first seesaw: up when that is up, and flat on the floor when it is down. */
interface Board { up: number }
const LONG = RUNUP.x1 - RUNUP.x0
const leans = (me: Board): Frame => turned([RUNUP.x0 + (Math.cos(me.up) * LONG) / 2, F + 0.02 + (Math.sin(me.up) * LONG) / 2, SEESAW.z], 0, 0, me.up)
const runUp: Actor<Board> = {
  id: 'flips.board-up', at: [RUNUP.x0 + LONG / 2, F, SEESAW.z], wakes: 90, seen: 220,
  begin: () => ({ up: 0 }),
  body: (me): readonly Body[] => {
    const f = leans(me)
    return [{ shape: 'box', f: { ...f, o: atIn(f, [0, -0.1, 0]) }, half: [LONG / 2, 0.12, SEESAW.wide / 2 + 0.1], floor: 'wood' }]
  },
  step(me, s) {
    const tip = (s.cast[seesaws.id] as SeesawState | undefined)?.tip[0] ?? 0
    me.up = Math.asin(clamp((SEESAW.high + Math.sin(tip) * (SEESAWS[0].long / 2)) / LONG))
  },
  draw(me, s) { board(s, leans(me)) },
}
const board = piece((s, f) => {
  const [n, half] = [8, SEESAW.wide / 2 + 0.1]
  for (let k = 0; k < n; k++) block(s, at(f, [-LONG / 2 + (k + 0.5) * (LONG / n), -0.1, 0]), [LONG / n / 2 - 0.03, 0.12, half], k % 2 ? C.pale : C.blue, 0.04)
  for (const z of [-1, 1]) block(s, at(f, [0, -0.08, z * (half - 0.06)]), [LONG / 2, 0.13, 0.08], C.white, 0.04)
  arrows(s, stops([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => atIn(f, [-LONG / 2 + (k * LONG) / 8, 0.03, 0])), Array.from({ length: 9 }, () => f.y)), [3, 6], 0.6, 0.7)
})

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
  site.actor(runUp)
  // Whoever just holds W stays on the planks.
  site.way({ id: 'planks', pull: 4.4, points: [[RUNUP.x0 - 12, F + SEESAW.high, SEESAW.z], [SEESAWS[2].x + 14, F + SEESAW.high, SEESAW.z]] })
  railings(site)
  site.actor(jack)
  // He jumps out by himself, looks round for whoever is there, and is wound up again.
  find(site, 'jack', 0, 0, { on: jack.id, at: [0, 0, 0], lies(sink, f, s, white) {
    const live = lives(s, jack, 5), box = at(f, [0, 0, 0], 0.45), sees = regard(live, at(f, [0, 1.05, 0]), 0.9)
    inHisBox(sink, box, live.now, { look: Math.PI / 2 - 0.45 + sees.turn, mien: white ? { paints: PAPER } : { gaze: sees.gaze, shut: blink(live.now, 5) } })
  } })
}
