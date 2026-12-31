import { atIn, box, hex, rod, turned } from '../../../../deadwatch/ending/mesh'
import { block } from '../../../../roll/props/kit'
import { say } from '../../../ride'
import { STUFF, type Actor, type Frame, type Site } from '../../../types'
import { onTrack } from '../ball'
import { JOY } from './acts'
import { tilt } from './crooked'
import { beside, locate, ROUTE, yawOf } from './route'

// Toy bricks in a row along the outside of the first slope. With W alone everybody drifted off it, three times at the same spot, before he knew that he can steer (two strangers, 2026-12-31).
// Now he rolls along them, and each brick is a note, higher than the one before.

const LONG = 1.92, ASIDE = 4.25, HIGH = 0.52, HALF = 0.46
const N = Math.floor((JOY.to - JOY.kerb - 2) / LONG)
const at = (i: number): number => JOY.kerb + 2.4 + (i + 0.5) * LONG
const COLOURS = [0xe61d21, 0xffbd17, 0x2374de, 0x1fae5e, 0xf6f1e4].map(hex)
const SCALE = [0, 2, 4, 7, 9]
const note = (i: number): number => 60 + 12 * Math.floor(i / SCALE.length) + SCALE[i % SCALE.length]!
/** He is this near to them when he touches them. */
const TOUCHES = ASIDE - HALF - 0.62

/** On the road and as crooked as that: by the land beside it, which falls away there, he had rolled over them. */
function lies(i: number): Frame {
  const { go } = onTrack(ROUTE, at(i)), leans = (14 * Math.PI * tilt(at(i))) / 180
  return turned(beside(at(i), ASIDE, HIGH - 0.12 - Math.tan(leans) * (ASIDE - HALF)), yawOf(go), leans, Math.asin(go[1]))
}
const bricks: Actor<{ on: number }> = {
  id: 'heap.way.kerb', at: [35, 11, 74], wakes: 60, seen: 1, begin: () => ({ on: -1 }),
  step(me, s) {
    const r = s.ride, here = r.kind === 'wheel' && !s.fall && !s.held ? locate(r.at, 6) : null
    const i = here && here.aside > TOUCHES && here.aside < ASIDE + 1 ? Math.floor((here.d - JOY.kerb - 2.4) / LONG) : -1
    if (i === me.on || i >= N) return
    me.on = i
    if (i >= 0) say(s, 'note', 1, r.at, 0.8, `bar:${note(i)}`)
  },
  draw() {},
}
export function kerb(site: Site): void {
  const frames = Array.from({ length: N }, (_, i) => lies(i))
  site.actor(bricks)
  site.draw((s) => frames.forEach((f, i) => block(s, f, [LONG / 2 - 0.02, HIGH, HALF], COLOURS[i % COLOURS.length]!, 0.06, STUFF.gloss)), { seen: 260 })
  site.draw((s) => frames.forEach((f, i) => {
    for (const x of [-0.72, -0.24, 0.24, 0.72]) for (const z of [-0.23, 0.23]) rod(s, atIn(f, [x, HIGH, z]), atIn(f, [x, HIGH + 0.11, z]), 0.15, COLOURS[i % COLOURS.length]!, STUFF.gloss, 10)
    // They throw no shadow: nobody sees it, and it was half of what the kerb cost.
  }), { seen: 60, flat: true })
  // One wall for whoever rolls along it: no corner of one of them stops him.
  site.draw((s) => frames.forEach((f) => box(s, f, [LONG / 2 + 0.06, HIGH + 0.05, HALF], COLOURS[0]!)), { solid: 'only', floor: 'rubber' })
}
