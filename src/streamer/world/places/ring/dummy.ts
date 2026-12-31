import { kraft as card } from '../../things/packing'
import { atIn, box, hex, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, puff, sides } from '../../../roll/props/kit'
import { dummy } from '../../cast'
import { twoFeet } from '../../isle/first/box'
import { CARTON, cartonOf, comesTo, FIRST_ONE, HOME, homeOf, NEAR, POST, stepCarton, type CartonMe, type Comes } from '../../isle/first/errand'
import { waitsFor } from '../../isle/first/state'
import { drawBoards, isOut, points, type Points } from '../../isle/home/signpost'
import { lift, meOf } from '../../isle/lift'
import { say } from '../../ride'
import { write } from '../../signs'
import { STUFF, type Site, type State } from '../../types'
import { along, whereOn } from './road'

// Behind the singing road the dummy slides to and fro with his arms out, for ever. A little farther on stands the carton he came in, foam inside, in the foam a hole in the shape of somebody with his
// arms out. In there he fits: clack. He is the first one anybody new has on his hats, wherever that one goes, and the carton has small feet (isle/first/errand.ts).

const DUMMY_ = {}
interface DummyMe extends Comes { way: number; spin: number; v: number }
/** So far he slides, in metres along the ring, before he turns round. */
const SLIDES = { from: POST.s - 4, to: HOME.s - 12 }
/** On its feet it is so much higher. */
const rises = ({ does, hop }: Pick<CartonMe, 'does' | 'hop'>): number => (does === 'runs' ? 0.62 + 0.14 * Math.abs(Math.sin(hop * 5)) : 0)
const frameOf = ({ at, yaw }: Pick<CartonMe, 'at' | 'yaw'>): Frame => turned(at, yaw)

export function dummies(site: Site): void {
  const home = homeOf((x, z) => site.land(x, z)), from = along(POST.s, POST.side)
  const where = (s: State): Pick<CartonMe, 'at' | 'yaw' | 'does' | 'hop'> => cartonOf(s) ?? { ...home, does: 'stands', hop: 0 }
  site.spot('carton', home.at[0], home.at[2], home.yaw)
  site.actor(lift({
    id: FIRST_ONE, awake: true, at: [from.x, from.z, from.yaw + Math.PI], to: 'ring.carton', near: NEAR, tall: 2.5, reach: 1.45, weight: 1, size: 0.94, bubble: 3,
    moves(s) {
      const now = where(s), p = atIn(frameOf(now), [0.15, rises(now), 0])
      return { at: p, yaw: now.yaw, runs: now.does === 'runs' }
    },
    want: package_, lives: points,
    ready: (me, s) => !waitsFor(s, 'rider') || !!(me.own as DummyMe | undefined)?.may,
    step(me, s, w) {
      const own = (me.own ??= { way: 1, spin: 0, v: 0 }) as DummyMe
      own.spin *= 0.985
      me.yaw += own.spin / 60
      if (me.does === 'rides') {
        // A side wind turns him, and he turns the whole tower a little.
        if (s.ride.kind === 'wheel') s.ride.leanV += Math.sin(s.tick * 0.021) * 0.004
        return
      }
      if (waitsFor(s, 'rider')) {
        // Passed by, he does not walk home.
        if (me.does === 'walks') me.does = 'waits'
        if (me.does === 'waits') own.may = comesTo(me, own, s, w)
        return
      }
      if (me.does !== 'waits') return
      const here = whereOn(me.at[0], me.at[2])
      const p = along(here.s + own.way * (2 / 60), here.side + (POST.side - here.side) * 0.01)
      me.at = [p.x, w.solid.under(p.x, me.at[1] + 2, p.z)?.y ?? me.at[1], p.z]
      me.yaw = p.yaw + Math.PI
      if ((own.way > 0 && here.s > SLIDES.to) || (own.way < 0 && here.s < SLIDES.from)) own.way *= -1
    },
    heard(me, s) {
      const own = me.own as DummyMe | undefined
      if (me.does !== 'waits' || !own || waitsFor(s, 'rider')) return
      own.way = -own.way
      say(s, 'slide', 1, me.at, 1, 'dummy')
    },
    draw(s, p) {
      const own = p.own as DummyMe | undefined
      if (p.does === 'there') drawBoards(s, turned([0, 0, 0], 0), (p.own ?? {}) as Partial<Points>, p.now)
      const stiff = p.does === 'flies' || p.does === 'hops' ? p.now * 1.2 : 0
      // He cannot wave: he rocks from one foot to the other, all of him; and when he comes he leans back, as whoever slides does.
      const rocks = p.wave && !own?.run ? 0.13 * Math.sin(p.now * 7) : 0, slides = own?.run && p.does === 'waits' ? 0.2 : 0
      dummy(s, turned([0, 0.24 * Math.abs(rocks), 0], p.does === 'rides' ? Math.sin(p.now * 0.7) * 0.25 : 0, rocks, slides), { spin: stiff + (own?.spin ?? 0) * 0.02, bonk: p.does === 'cross' || p.does === 'sits' ? 1 : 0, live: { now: p.now, seed: 0, him: p.does === 'rides' ? null : p.him ?? null, me: p.me ?? DUMMY_ } })
    },
  }))
  let still: Sink | null = null
  site.actor<CartonMe>({
    id: CARTON, at: home.at, wakes: 1e4, seen: 260, roams: true,
    begin: () => ({ ...home, does: 'stands', v: 0, hop: 0, since: 0, went: 0, near: 0, when: 0, shut: 0 }),
    where: (me) => me.at,
    // On its feet it is no wall that comes at him.
    body: (me) => (me.does === 'runs' ? [] : WALLS.map(([o, half, turns]) => ({ shape: 'box', f: at(frameOf(me), o, turns), half, floor: 'card' }))),
    step(me, s, w) {
      stepCarton(me, s, w, meOf(s, FIRST_ONE))
      if (me.does === 'runs' && s.tick % 17 === 0) say(s, 'kadunk', 2, me.at, 0.5)
    },
    draw(me, sink, s) {
      const step = me.hop * 5, up = rises(me), f = frameOf(me)
      if (!still) carton((still = new Sink()))
      stamp(sink, still, up ? at({ ...f, o: [f.o[0], f.o[1] + up, f.o[2]] }, [0, 0, 0], 0, 0.05 * Math.sin(step), -0.07) : f)
      if (up) twoFeet(sink, f, step, 2.1)
      if (!me.shut || isOut(s)) return
      // Cellophane, and a bow, until he has seen that he is needed elsewhere (isle/home/signpost.ts).
      // To one side: across the middle it lay on his face.
      const u = Math.min(1, (s.tick - me.shut) / 14), g = at(f, [0.86, 1.62, 0]), z = -0.92
      for (const k of sides) puff(sink, at(g, [0.02, 1.2 * u, z + k * 0.3]), [0.05, 0.16 * u, 0.28 * u], gold, 8, 1)
      box(sink, at(g, [0, 0, z]), [0.008, 1.5 * u, 0.05], gold)
      box(sink, at(g, [0, 0.9, 0]), [0.008, 0.05, 1.55 * u], gold)
    },
  })
}

const foam = hex(0xf7f3e6)
/** What it is made of, 3.4 m high and open to +x: its back, its sides, its two doors, which stand open, floor and lid. Their middles, half their sides, and how they are turned. */
const WALLS: readonly (readonly [o: V3, half: V3, turns: number])[] = [
  [[-0.5, 1.7, 0], [0.06, 1.7, 1.75], 0],
  ...sides.flatMap((k) => [[[0.15, 1.7, k * 1.75], [0.7, 1.7, 0.06], 0], [[1.2, 1.7, k * 2.15], [0.6, 1.7, 0.05], k * -0.75]] as [V3, V3, number][]),
  ...[0.04, 3.4].map((y) => [[0.15, y, 0], [0.7, 0.05, 1.8], 0] as [V3, V3, number]),
]
function carton(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  for (const [o, half, turns] of WALLS) box(s, at(f, o, turns), half, card, STUFF.card)
  // The foam, with a hole like him: a round one for the head, one for the arms, one for body and legs.
  const back = at(f, [-0.38, 0, 0], Math.PI / 2)
  const pad = (x: number, y: number, w: number, h: number): void => block(s, at(back, [x, y, 0.36]), [w, h, 0.36], foam, 0.05, STUFF.cloth)
  for (const k of sides) {
    pad(k * 1.02, 0.66, 0.64, 0.6)
    pad(k * 1.1, 2.62, 0.58, 0.72)
  }
  pad(0, 3.16, 0.5, 0.2)
  box(s, at(back, [0, 1.7, 0.03]), [1.6, 1.6, 0.02], ink, STUFF.flat)
  // A label across the slit: on the foam alone half of it hung before the dark.
  box(s, at(f, [0.88, 3.2, 0], Math.PI / 2), [0.98, 0.2, 0.012], hex(0xf6ecd2), STUFF.paper)
  write(s, at(f, [0.895, 3.2, 0], Math.PI / 2, 0), '1x HUMAN', { high: 0.26, fat: 0.6 })
  for (const k of sides) {
    const g = at(f, [0.15, 2.2, k * 1.82], k > 0 ? 0 : Math.PI)
    write(s, g, '1x HUMAN', { high: 0.26, wide: 1.2, fat: 0.6, seed: 3 + k })
  }
}

/** A carton with its doors open, and in it a hole for somebody with a head, two legs and his arms out. (A stranger had read it as a "+", 2026-12-31.) */
function package_(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  block(s, at(f, [0, 0, -0.2]), [0.4, 0.56, 0.2], card, 0.03)
  for (const k of sides) block(s, at(f, [k * 0.53, 0, 0.05], k * 0.55), [0.14, 0.54, 0.02], card, 0.01)
  block(s, at(f, [0, 0, 0.1]), [0.35, 0.5, 0.05], foam, 0.02)
  puff(s, at(f, [0, 0.32, 0.3]), [0.125, 0.135, 0.05], ink, 14)
  block(s, at(f, [0, 0.12, 0.3]), [0.3, 0.045, 0.04], ink, 0.02)
  block(s, at(f, [0, 0.02, 0.3]), [0.1, 0.15, 0.04], ink, 0.02)
  for (const k of sides) block(s, at(f, [k * 0.085, -0.25, 0.3], 0, 0, k * 0.16), [0.045, 0.18, 0.04], ink, 0.02)
}
