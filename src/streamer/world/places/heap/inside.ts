import { smooth, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { startAt } from '../../../roll/engine'
import { local } from '../../../roll/head'
import { hourAt, lampAt } from '../../../roll/hours'
import { lens } from '../../../roll/lens'
import { drawnBy } from '../../../roll/drawn'
import { tread } from '../../../roll/heap/tread'
import { riding, type Pose } from '../../../roll/pose'
import { helmetCone } from '../../../roll/props/road'
import { company, himself } from '../../../roll/scene'
import { squeaking } from '../../../roll/squeak'
import { tell, toldNow, type Tells } from '../../../roll/tells'
import { T } from '../../../roll/tuning'
import type { Look as ClimbLook, Shot as ClimbShot, State as Climb } from '../../../roll/types'
import { mouse, ON_CHEESE } from '../../hero/mouse'
import { viewOf } from '../../draw/eye'
import { crumbs } from '../../fx/landing'
import { marked } from '../../fx/memory'
import { glint } from '../../hero/glint'
import { drawWheel } from '../../hero/wheel'
import { hands } from '../../hands'
import { himself as hero } from '../../land/stage'
import type { Eye, Frame, Look, Shot, State, Take, V3, Wheel, World } from '../../types'
import { isLit, up } from './awake'
import { markOf, wantsTo } from './climbsigns'
import { climbOf, fromFoot, gateOf, SETTLES, turnedIn, type Gate } from './gate'
import { CLIMB } from './shape'

// The climb, seen: it goes on where it stands, on the top of the Heap, and the island's painter draws it with everything else. What roll/ says in its own
// heights is lifted up there. On his way in from the gate, and out of it again, the eye swings round between him seen from behind and him seen from his side, and the
// light goes over with it.

const lift = ([x, y, z]: V3): V3 => [x, y + CLIMB, z]

interface Eyes { see: ReturnType<typeof lens>; shot: ClimbShot; look: ClimbLook }
const eyes = new WeakMap<Climb, Eyes>()
/** What the climb's own words over the picture ask: the last picture in its own terms. */
export const seenOf = (c: Climb): Eyes | undefined => eyes.get(c)

/** What the page says, as roll/ wants to hear it. */
const told = (s: State, look: Look, w: number, h: number): ClimbLook => ({
  lit: isLit(s), calm: look.calm, px: h, face: look.face ? { x: look.face.x / w, y: look.face.y / h, w: look.face.w / w, h: look.face.h / h } : undefined,
})

/** The climb as he comes into it: where the eye has to be by then. */
const foot = startAt({ course: 'full' }, 0)
/** The last picture of a climb that he has just come out of, and where he was in it. */
const last = new WeakMap<State, { eye: Eye; look: Partial<Look>; at: V3 }>()
/** Ticks in which the eye goes back to him from there. */
const BACK = 80
/** Metres before the foot of the climb in which he takes on the pose he has in there; and after it, in which he leaves it. */
const TAKES = 3.5

/** How much larger he is in the climb than out there: one looks at him from nearer, and all his poses are made for it. */
const TALL = 1 / ON_CHEESE

/** A film has an eye of its own (film/reel.ts), and whoever turns to whoever looks turns to that. */
function through(shot: ClimbShot, eye: Eye, aspect: number): ClimbShot {
  const down = ([x, y, z]: V3): V3 => [x, y - CLIMB, z], at = { at: down(eye.at), aim: down(eye.aim), up: eye.up, wide: eye.wide }
  return { ...shot, lens: at, vp: viewOf(at, aspect).vp, eye: unit([0, 1, 2].map((k) => at.at[k]! - at.aim[k]!) as unknown as V3) }
}
function seen(c: Climb, s: State, look: Look, w: number, h: number): { eye: Eye; look: Partial<Look>; shot: ClimbShot; mine: ClimbLook } {
  const mine = told(s, look, w, h)
  const see = eyes.get(c)?.see ?? lens()
  const shot = see(c, w, h, mine)
  eyes.set(c, { see, shot, look: mine })
  const { at, aim, up: over, wide } = shot.lens!
  const lamp = lampAt(c, isLit(s))
  return {
    shot, mine,
    eye: { at: lift(at), aim: lift(aim), up: over, wide, on: lift(shot.aim), open: 1 - 0.45 * shot.far, soft: 1.7 },
    look: { weather: { ...look.weather, ...hourAt(c, shot.far) }, turned: 1, lamp: lamp && { ...lamp, at: lift(lamp.at) }, well: { wide: 29, dark: CLIMB - 9, light: CLIMB + 17, much: 1 - 0.6 * shot.far } },
  }
}

/** CSS pixels. */
const SMALL = 420
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
/** From one eye round to the other, on a bow round him: `a` as it stands to him at `p`, `b` as it stands to him at `q`. */
function between(a: Eye, p: V3, b: Eye, q: V3, u: number): Eye {
  const [from, to] = [[a, p], [b, q]].map(([e, o]) => [(e as Eye).at[0] - (o as V3)[0], (e as Eye).at[1] - (o as V3)[1], (e as Eye).at[2] - (o as V3)[2]] as V3) as [V3, V3]
  const [r0, r1] = [Math.hypot(from[0], from[2]), Math.hypot(to[0], to[2])]
  const [t0, t1] = [Math.atan2(from[2], from[0]), Math.atan2(to[2], to[0])]
  const turn = t0 + (((t1 - t0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * u
  const r = mix(r0, r1, u)
  const aims = mix3([a.aim[0] - p[0], a.aim[1] - p[1], a.aim[2] - p[2]], [b.aim[0] - q[0], b.aim[1] - q[1], b.aim[2] - q[2]], u)
  return {
    at: [p[0] + Math.cos(turn) * r, p[1] + mix(from[1], to[1], u), p[2] + Math.sin(turn) * r],
    aim: [p[0] + aims[0], p[1] + aims[1], p[2] + aims[2]],
    up: mix3(a.up, b.up, u), wide: mix(a.wide, b.wide, u), on: [p[0], p[1] + 1.7, p[2]], open: (b.open ?? 0) * u, soft: 0.3 + ((b.soft ?? 0.3) - 0.3) * u,
  }
}
const some = ({ weather, well, lamp }: Partial<Look>, u: number): Partial<Look> => ({
  weather, turned: u, well: well && { ...well, much: well.much * u }, lamp: lamp && { ...lamp, hue: [lamp.hue[0] * u, lamp.hue[1] * u, lamp.hue[2] * u] },
})

/** Out here he goes over from the pose the climb has him in into his own, and in there the other way round: how he holds himself in the climb now, and how much of that is left. */
function led(me: Gate, s: State): State['lead'] {
  const { glide, left } = me
  if (glide?.to === 'in') {
    // As the climb would have him so many metres before its beginning, his feet and all.
    const m = fromFoot(glide)
    return m < TAKES ? { pose: riding({ ...foot, x: -m, angle: T.phase - m, gait: -m * 5.4, speed: glide.v }), much: 1 - smooth(m / TAKES) } : null
  }
  const much = !left ? 0 : 1 - smooth(glide ? fromFoot(glide) / TAKES : me.top ? (s.tick - me.top) / SETTLES : 1)
  return much ? { pose: riding(left!), much } : null
}
/** The cone that came along: up there it hops off his head. */
function hops(m: Sink, { ride }: State, age: number): void {
  const u = age / 45, [x, y, z] = ride.at
  if (u < 1) helmetCone(m, turned([x + 3.2 * u, y + 3.5 + 6 * u - 9 * u * u, z - 1.5 * u], 0.4 + 5 * u, 0.1 + 7 * u, 0.16))
}

/** The island's mouse in the climb's poses: whoever makes him better out there makes him better in here. */
function he(m: Sink, s: State, c: Climb, mine: ClimbLook, shot: Shot, tells: Tells | null): void {
  const his: State = { ...s, act: null, acting: undefined, tall: TALL, foot: null, fall: null, bugs: [], gear: { head: 'helmet', dents: c.dents },
    input: { ...s.input, squeak: squeaking(c) > 0.3 }, ride: { ...(s.ride as Wheel), v: c.fall ? 6 : c.speed, lean: c.fall ? 0 : c.lean, danger: c.peril ? 0.6 : 0, air: +!!(c.air || c.fall), whole: false } }
  const last = c.charge >= 1 ? c.moments.filter((o) => o.kind === 'cocked').at(-1) : undefined, [ex, ey, ez] = shot.at, below: V3 = [ex, ey - CLIMB, ez]
  const hand = {
    figure: (m: Sink, sole: Frame, pose: Pose): void => {
      if (tells && !c.fall) wantsTo(pose, tells)
      const lid = mouse(m, his, sole, pose, c.lean > 0.1 ? -1 : 1, shot)
      // One of the cones came along. He does not notice.
      if (c.charge >= 1 && !c.air) glint(m, lid, c.tick - (last?.tick ?? c.tick), below)
      if (c.hat) helmetCone(m, local(lid, [-0.08, -0.105, 0], 0.4, 0.1, 0.16))
    },
    cheese: (m: Sink, hub: Frame): void => drawWheel(m, his, hub, 1),
  }
  up(m, () => drawnBy(hand, () => himself(m, c, mine)))
}

export function takes(w: World, s: State, own: () => Eye, look: Look, wide: number, high: number): Take | null {
  const me = gateOf(s)
  const c = climbOf(s)
  if (!c) {
    const age = me?.top ? s.tick - me.top : BACK, glide = me?.glide
    const was = glide?.to === 'out' || age < BACK ? last.get(s) : undefined
    const u = glide ? turnedIn(me) : was ? 1 - smooth(age / BACK) : 0
    // Without sweeps the picture stays where it is until he is in there.
    if (!u || look.calm) return null
    const there = was ?? seen(foot, s, look, wide, high)
    const big = { ...s, tall: mix(1, TALL, u), lead: led(me!, s) }
    return {
      eye: between(own(), s.ride.at, there.eye, was?.at ?? [0, CLIMB, 18.5], u), look: some(there.look, u), s,
      others: age < BACK && me!.left?.hat ? (m) => hops(m, s, age) : undefined,
      him: (m, shot) => hero(m, w, big, shot, look.style),
    }
  }
  const filmed = look.lit ? own() : null, { eye, look: light, shot: his, mine } = seen(c, s, look, wide, high), shot = filmed ? through(his, filmed, wide / high) : his
  if (filmed) light.weather = { ...look.weather, ...hourAt(c, 0, Math.atan2(filmed.at[0], filmed.at[2])) }
  last.set(s, { eye, look: light, at: s.ride.at })
  const [x, y, z, dark] = tread(c)
  const him: V3 = c.fall ? lift(shot.aim) : [x, y + CLIMB, z]
  // The roll page asks for itself: there the island thinks the autopilot has him. In a window as narrow as that nobody plays with keys: it is a small picture of the game.
  if (!filmed && !s.auto && !c.menu && (hands() !== 'keys' || wide > SMALL)) tell(c, s.input)
  const tells = filmed ? null : toldNow(c), mark = tells && markOf(c, tells)
  const it: State = { ...s, night: (s.night ?? 0) + shot.night, ride: { ...s.ride, at: him, air: -9 * Math.log(Math.max(1e-3, dark)) } }
  if (mark) marked(it, mark)
  return {
    eye, alone: true, look: light, s: it,
    others: (m) => {
      up(m, () => company(m, c, mine, shot))
      if (mark?.lands) crumbs(m, mark.lands, mark.much, eye.at)
    },
    him: (m, shot) => he(m, s, c, mine, shot, tells),
  }
}
