import { atIn, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { puff, wheat } from '../../../roll/props/kit'
import { headAt } from '../../cast/craft/alive'
import { brought, lately } from '../lift'
import { rides } from '../pile'
import { say } from '../../ride/moments'
import type { Actor, Beam, Body, Many, Prop, Site } from '../../types'
import { boards, drawBand, plays, type BandMe } from './band'
import { drawGuests, minds } from './guests'
import { HOME, homeOf, type HomeMe } from './out'
import { LIGHTS, place, SHINES } from './place'
import { CHAIR, setOf } from './set'
import { crumbOf, drawCheese, round, stepSits } from './sits'
import { clamp } from './sums'
import { ducklings, gather, TABLE } from './who'

// Whoever is brought home changes something for good, and in the evening they are all together.
//
//   out.ts     what the rest of the island asks: is he at the table just now?      who.ts     who is home, and when they sit together
//   place.ts   the table, the tree and its lamps       set.ts     each his own chair and plate, and what he leaves there by day (where: seats.ts)
//   guests.ts  how they sit there                      band.ts    the eleven cones, who are the band once there is a cake
//   sits.ts    he gets down, and it is his chair
//   opera.ts oxen.ts guide.ts signpost.ts race.ts fourth.ts answers.ts     what each of them has changed where he lives

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

export function home(site: Site): void {
  const f = place(site)
  boards(site, f)
  site.spot('party', TABLE.x, TABLE.z, 0)
  // The road's side of it, for whoever wants to sit down.
  site.spot('table', f.o[0] + CHAIR.x + 0.4, f.o[2] + CHAIR.z + 4, Math.PI / 2)
  site.lens(round(f))
  const of: V3 = f.o, seen = 230
  site.actor({
    id: HOME, at: of, wakes: 1e5, seen,
    begin: (): HomeMe => ({ who: [], home: [], there: [], came: {}, out: [], until: 0, lit: false, sits: null, calm: 0, laughs: -1e6, met: 0, eyes: {} }),
    step(me, s, w) {
      if (s.tick % 15 === 0 || s.tick < 3) {
        gather(me, s, w)
        me.lit = (s.night ?? 0) > 0.5
      }
      const him = s.fall?.him.at ?? s.ride.at
      if (flat(him, of) > 130 && !me.sits) return
      minds(me, s, [him[0] - of[0], him[1] - of[1] + 2, him[2] - of[2]])
      stepSits(me, s, f)
    },
    body: (me) => bodies(me, f),
    shines: (me, s): readonly Beam[] => (me.lit && flat(s.ride.at, of) < 150 ? lights(f) : []),
    copies: (me): readonly Many[] => [one(setOf(me.home, me.there, ducklings(me).length, !!me.sits), f), one(LIGHTS[me.lit ? 'on' : 'off'], f)],
    draw(me, sink, s, shot) {
      drawGuests(sink, { f, me, tick: s.tick, night: me.lit })
      if (!me.sits) return
      drawCheese(sink, s, shot)
      // Somebody gives him a crumb.
      const c = crumbOf(me, s.tick), u = clamp(c / 34)
      if (c >= 0 && u < 1) puff(sink, turned(atIn(f, [CHAIR.x - 0.4 - 1.6 * (1 - u), 1.75 + 2.6 * u * (1 - u), -1.5 + (CHAIR.z + 1.1) * u]), c * 0.2), [0.085, 0.07, 0.075], wheat, 6)
    },
  } satisfies Actor<HomeMe>)
  site.actor({
    id: 'party', at: of, wakes: 130, seen: 190,
    begin: (): BandMe => ({ fed: 0, beat: 0 }),
    step(b, s) {
      if (!b.fed && brought(s, 'cake')) {
        // The cake of an earlier playtest has been there all the time.
        b.fed = lately(s, 'cake') ? s.tick : -1e4
        if (b.fed > 0) say(s, 'party', 5, of, 1, 'cake')
      } else if (b.fed && !brought(s, 'cake')) b.fed = 0
      plays(b, s, flat(s.ride.at, of))
    },
    draw(b, sink, s, shot) {
      const me = homeOf(s), him = s.fall?.him.at ?? s.ride.at
      if (me) drawBand(sink, { f, me, b, tick: s.tick, him: [him[0] - of[0], 0, him[2] - of[2]], head: headAt(s), carries: rides(s, 'cake') })
    },
  } satisfies Actor<BandMe>)
}

const frames = new WeakMap<Frame, Float32Array>()
const one = (prop: Prop, f: Frame): Many => {
  let at = frames.get(f)
  if (!at) frames.set(f, (at = Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z])))
  return { prop, at, n: 1 }
}
const beams = new WeakMap<Frame, readonly Beam[]>()
function lights(f: Frame): readonly Beam[] {
  let all = beams.get(f)
  if (!all) beams.set(f, (all = SHINES.map(({ at, way, reach }) => ({ at: atIn(f, at as unknown as V3), way: way as readonly [number, number], reach }))))
  return all
}
/** Nobody rolls through somebody's lap: the far side is one long thing, each end another, and on the near side one gets between them to the table. */
function bodies(me: HomeMe, f: Frame): readonly Body[] {
  const box = (x: number, z: number, half: V3): Body => ({ shape: 'box', f: { ...f, o: atIn(f, [x, half[1], z]) }, half, floor: 'cloth', bounce: 0.3 })
  const has = me.home, out: Body[] = [box(CHAIR.x, CHAIR.z, [0.5, 0.8, 0.45])]
  if (has.some((g) => g === 'flamingo' || g === 'one' || g === 'grandma' || g === 'ducks')) out.push(box(-0.1, -2.05, [5.5, 0.8, 0.95]))
  if (has.includes('ox')) out.push(box(8.3, -0.25, [2.2, me.there.includes('ox') ? 1.05 : 0.3, 1.25]))
  if (has.includes('dummy')) out.push(box(-6.75, 0, [0.7, me.there.includes('dummy') ? 1.2 : 0.1, 0.8]))
  if (has.includes('green')) out.push(box(3.7, 2, [0.85, me.there.includes('green') ? 0.85 : 0.2, 0.85]))
  if (has.includes('pigeon')) out.push(box(-3.35, 1.8, [0.45, 0.6, 0.45]))
  return out
}
