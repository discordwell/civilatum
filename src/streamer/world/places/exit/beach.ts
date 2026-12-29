import { box, hex, turned } from '../../../deadwatch/ending/mesh'
import { at, block, gold, sides, white } from '../../../roll/props/kit'
import { wrap } from '../../ride/tuning'
import { heading } from '../../ride/wheel'
import { STUFF, type Actor, type Site } from '../../types'
import { fromBeach, HIGH, onBeach, slopes, toBay, UP } from './ground'

// Under the last wire: a beach down into the sea, and on it what fell off the end of the road. Six of seven come down here on their first
// try. So on the way down one is turned round, the eye with him, and sees where it goes up again; W alone does the rest.

/** For so many ticks after he came down here the way up is where he looks. */
const LASTS = 900
/** So far beside it too: the land there ends over the sea. */
const ROUND = 5
/** Radians a tick: in a fall, in the air, in the water, and on the way up. */
const TURNS = { fall: 0.045, air: 0.03, water: 0.035, ground: 0.02 }

const [mx, mz] = fromBeach(18, 0)
const shows: Actor<{ till: number }> = {
  id: 'exit-beach', at: [mx, HIGH, mz], wakes: 90, seen: 1,
  begin: () => ({ till: 0 }),
  step(me, s) {
    const r = s.ride
    const [x, y, z] = s.fall ? s.fall.him.at : r.at
    if (r.kind !== 'wheel' || s.held || s.rail || toBay(x, z) > ROUND) return
    const down = s.fall || r.air > 0
    if (down && y > HIGH + 1) me.till = s.tick + LASTS
    if (s.tick > me.till || s.input.lean) return
    const by = (most: number): number => Math.max(-most, Math.min(most, wrap(UP - (s.fall ? s.fall.from.yaw : r.yaw)) * 0.12))
    if (s.fall) s.fall.from.yaw = wrap(s.fall.from.yaw + by(TURNS.fall))
    else if (r.air) heading(r, -by(TURNS.air) * 60, 0)
    else r.yaw = wrap(r.yaw + by(r.wet > 0.3 ? TURNS.water : TURNS.ground))
  },
  draw() {},
}

/** So many pieces, from so far down, each so long; to the right of the middle, because the road's own bank comes in from the left. */
const PIECES = { n: 4, from: 1.2, long: 7.1, right: 2 }
export function theBeach(site: Site): void {
  site.actor(shows)
  for (let i = 0; i < PIECES.n; i++) {
    const d = PIECES.from + (i + 0.5) * PIECES.long
    const [x, z] = fromBeach(d, PIECES.right + 0.35 * Math.sin(i * 2.3))
    const g = turned([x, slopes(d) - 0.14, z], UP + 0.07 * Math.sin(i * 3.1 + 1), i % 2 ? 0.012 : -0.012, Math.atan(slopes(0) - slopes(1)))
    site.draw((s) => {
      block(s, g, [PIECES.long / 2 - 0.14, 0.28, 3.3], hex(0x6a6684), 0.05, STUFF.road)
      if (i !== 1) box(s, at(g, [0, 0.287, 0.1]), [PIECES.long * 0.27, 0.012, 0.17], gold)
      for (const k of sides) box(s, at(g, [0.3 * k, 0.285, 2.85 * k]), [PIECES.long * 0.38, 0.01, 0.075], white)
    }, { solid: true, floor: 'road', seen: 260 })
  }
}
