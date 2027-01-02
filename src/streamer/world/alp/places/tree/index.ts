import type { RGB, Sink } from '../../../../deadwatch/ending/mesh'
import type { Place, Prop, State } from '../../../types'
import { land } from '../../height'
import { WOOD, type Crown, type Now } from '../../flora/leaves'
import { crown as shakes, hangApples, waspIn } from './apples'
import { grow } from './grow'
import { band, field, nothing, type Sown } from '../../flora/sown'
import { bank, BASKET, FLIES, FOOT, HIVES, PIVOT, TREE, VIEW } from './plan'
import { hives, honey, honeyLies } from './hives'
import { lives } from './owl'
import { crownOf, giveOf } from './shaken'
import { hang } from './swing'
import { things } from './things'
import { trunk } from './trunk'
import { backOf, flower, leafy, vine } from './vine'
import { bare, ways } from './way'
import { limbs, Net, twigs, woodOf } from './wood'

// The old apple tree. What everything of it is and where: plan.ts.

type Land = (x: number, z: number) => number
/** All its wood, for who draws it and for who rolls on it: made once. */
let wood: { net: Net; stiff: number } | null = null
function* allWood(land: Land): Generator<void, { net: Net; stiff: number }> {
  if (wood) return wood
  const g = yield* grow(), net = new Net()
  net.skin(yield* trunk(land, backOf(land)))
  yield
  vine(net, land)
  yield
  yield* limbs(net, g, land)
  bare(net, land)
  yield
  yield* honey(net, land)
  const stiff = net.order.n
  yield
  yield* twigs(net, g)
  return (wood = { net, stiff })
}

function* crown(): Generator<void, Crown> {
  const { sprays } = yield* grow(), { net, stiff } = yield* allWood(land), own = leafy(land).sprays, all = new Float32Array(sprays.length + own.length)
  all.set(sprays)
  all.set(own, sprays.length)
  yield
  return { sprays: all, wood: woodOf(net, stiff), now }
}

/** What the painter has to know of it in a picture. */
function now(s: State): Now {
  const me = crownOf(s), give = giveOf(s)
  if (!me) return { give, shaken: [0, 0, 0, 0, 0] }
  const { at, tick, hard } = me.shaken, ago = (s.tick - tick) / 60
  return { give, shaken: ago < 6 ? [...at, ago, hard] : [0, 0, 0, 0, 0] }
}

/** What he bumps into: the same triangles as are drawn, but for what moves. */
function* shell(s: Sink, net: Net, stiff: number): Generator<void, void, void> {
  const c = net.corners.all, order = net.order.all, grey: RGB = [0.4, 0.4, 0.4]
  s.room(stiff)
  // Not what moves, and not the honey.
  const moves = (i: number): boolean => c[order[i]! * WOOD + 11]! > 0 || c[order[i]! * WOOD + 9]! > 2.5
  for (let t = 0; t < stiff; t += 3) {
    if (t % 30_000 === 0) yield
    if (moves(t) || moves(t + 1) || moves(t + 2)) continue
    for (let i = t; i < t + 3; i++) { const o = order[i]! * WOOD; s.corner(c[o]!, c[o + 1]!, c[o + 2]!, c[o + 3]!, c[o + 4]!, c[o + 5]!, grey, 0) }
  }
}

/** Under it somebody has mown for the swing and the hives; round the trunk nothing grows for want of light but moss, and feet have worn a way from the path to the swing. */
const at = (d: number): readonly [number, number] => [PIVOT[0] + FLIES[0] * d, PIVOT[2] + FLIES[2] * d]
const flora: readonly Sown[] = [
  // Nothing high stands before whoever comes by on the round and looks.
  { at: [0, 0], along: [[-248, -57], [VIEW.x, VIEW.z], at(-20)], size: 11, soft: 6, grass: 0.7, thick: 0.95 },
  { at: [-200, -30], size: [36, 26], yaw: -0.7, soft: 9, grass: 0.75, thick: 0.9, damp: 0.5 },
  { at: [HIVES.x + 4, HIVES.z + 4], size: [27, 21], soft: 11, grass: 0.62, thick: 1 },
  // All of the slope under it is white, from the path on and as far as one sees.
  band('daisy', [[-226, -58], [-221, -36], [-223, -12], [-230, 12]], 12, 1.6, 4), field('daisy', -194, -4, [34, 46], 1.05, 7),
  { at: [0, 0], along: [[VIEW.x + 3, VIEW.z + 1.5], at(-22), at(-9), at(-3)], size: 2.4, soft: 2, grass: 0.35, thick: 0.12, flowers: 0.1 },
  // Round the swing it is bare, and one sees the board against the light.
  { at: [0, 0], along: [at(-5), at(6)], size: 5.5, soft: 3, grass: 0.3, thick: 0.18, flowers: 0 },
  { at: at(0), size: 13, soft: 5, grass: 0.5 },
  { at: [0, 0], along: [at(-5), at(6)], size: 4, soft: 2.5, thick: 0.1 },
  { at: [FOOT[0], FOOT[2]], size: 10, soft: 6, grass: 0.4, thick: 0.25, damp: 0.9, flowers: 0.1 },
  nothing(FOOT[0], FOOT[2], 4.6),
  nothing(BASKET[0], BASKET[2], 3.4),
  // Nor in what has run out of the hive; and before that whoever comes for it has trodden it down.
  { at: [0, 0], along: [[honeyLies().at[0] - 4, honeyLies().at[2] + 2.4], [honeyLies().at[0], honeyLies().at[2]]], size: 3.6, soft: 2, grass: 0.34, thick: 0.5, flowers: 0 },
  nothing(honeyLies().at[0], honeyLies().at[2], honeyLies().r - 0.1),
]

/** From the path one looks at the swing, and the sun stands beside it: whoever only holds W rolls onto the board. */
const LOOKS_ = Math.atan2(VIEW.z - PIVOT[2], PIVOT[0] - VIEW.x)
const BLOSSOM: Prop = { id: 'honeysuckle', draw: flower, seen: 90 }

export const tree: Place = {
  id: 'tree', file: 'tree', ...TREE, crown, flora,
  land: (x, z, y) => y + bank(x, z),
  // Whoever fetches the apples and the honey has trodden them: from the round to where one goes up at the trunk, and to the hives. Nobody had seen that one gets up there (a stranger, 2027-01-01).
  roads: [
    { id: 'tree.to-trunk', wide: 4, steep: 16, paint: { floor: 'dirt', tint: [0.58, 0.47, 0.35] }, points: [[-239, -37], [-227, -34.6], [-216, -36.2], [-206.5, -35.6]] },
    { id: 'tree.to-hives', wide: 3.6, steep: 16, paint: { floor: 'dirt', tint: [0.6, 0.49, 0.36] }, points: [[-247.5, 7], [-234, 13.5], [-217, 20], [-201, 23], [-189, 24]] },
  ],
  *build(site) {
    const { net, stiff } = yield* allWood(land)
    site.draw((s) => shell(s, net, stiff), { solid: 'only', floor: 'wood' })
    yield
    ways(site)
    yield
    hang(site)
    yield
    yield* things(site)
    yield* hives(site)
    lives(site)
    site.actor(shakes)
    hangApples(site, yield* grow())
    waspIn(site)
    for (const [i, p] of leafy(site.land).flowers.entries()) site.put(BLOSSOM, p[0], p[2], { y: p[1], abs: true, yaw: i * 2.1, size: 0.85 + 0.3 * ((i * 0.37) % 1) })
    yield
    // Whoever stops here to look is shown it: the eye goes back a few steps, and he sits before it as small as one is under such a tree.
    site.lens({ id: 'tree.postcard', at: [VIEW.x, 50, VIEW.z], half: [10, 9, 12], idle: 1.4, blend: 1.7, eye: (s, shape) => {
      if (s.ride.kind !== 'wheel' || s.fall || Math.abs(s.ride.v) > 1.5) return null
      const [x, y, z] = s.ride.at, back = shape < 1 ? 17 : 15
      return { at: [x - back * 0.85, y + 5, z - back * 0.53], aim: [x + 33, y + (shape < 1 ? 17 : 11.4), z + 22], up: [0, 1, 0], wide: 0.95, on: [x, y + 2, z], both: true, also: [x + 33, y + 14, z + 22] }
    } })
    site.spot('gate', VIEW.x, VIEW.z, LOOKS_)
    site.spot('view', VIEW.x, VIEW.z, LOOKS_)
  },
}
