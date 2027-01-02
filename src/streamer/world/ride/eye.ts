import { boarded } from '../hero/boards'
import { skyEye } from '../isle/sky'
import { heightAt } from '../solid'
import type { Eye, State, V3, Wheel, World } from '../types'
import { carEye } from './careye'
import { composes, eyesAt, himOf, keepsAll, keepsIn, spanOf, widthFor as opensFor } from './compose'
import { outOfLeaves } from './crowns'
import { heart } from './fall'
import { along, FRAME, holds, LENS, leastOf, topOfAll, widthFor } from './frame'
import { deep, facing, going, plus } from './going'
import { glides } from './glide'
import { greets } from './guest'
import { bars, clears, CLOSER, FREE, goesClear, hides, HIGHEST, ASIDE, COAT, KEEPS, lastLook, LEVEL, LEVEL_LEANS, LIFTS, looks, QUIET, WANDERS, SKY, skyline, SLOPES, SNOWY, steady, TURNS, unclouded, spoils, underSky, type Clear, type Clearing, type Stops } from './level'
import { towerHigh } from './hats'
import { fit, lent, lentOf } from './lent'
import { inside, through, tight, type Narrow } from './narrow'
import { lineOf, middleOf, railOf } from './rails'
import { shown } from './show'
import { gapToSofts, learns } from './softs'
import { covered, filled, gapOf, leaves, meetsFor, past, sightOf, type Sight } from './sight'
import { DT, FEEL, FLOOR, G, clamp, follows, wrap } from './tuning'
import { upright } from './turns'

// The camera behind the cheese, and a good way round to its right: one sees the yellow face of it, his cheek, and where
// they are going. He rolls in the left half, because the streamer's face lies over the lower right corner.
//
// It answers what happens to him (STANDS). As a rule it is close to him, lower than his eyes, and looks up a little, so that his head stands against the sky. When he is fast
// it falls back, sinks and opens. When he leaves the ground it stays down there and looks up after him. When he is all but over it comes quickly round towards his face, and
// swings back when he has caught himself; when he has not it is there already. From one to the next it goes softly, by so much of each as there is.
// It looks where he will be, and it leans into the bend with him. What shakes it turns it and never moves it.
//
// Between him and the eye there is never a wall. It looks half a second ahead: when something will come in between, it goes to
// the first of its VIEWS from which one sees him, or comes nearer, before that happens. If all of that is too late, it is on his
// side of the wall in a few ticks. What only passes by, a post, a wire, a beam, it lets pass.
//
// It lives beside the state, not in it: it moves on by the ticks that have passed, and begins afresh with a new run.

/** Where it stands. */
export interface Stand {
  /** Metres behind him, and over his heart. */
  back: number
  up: number
  /** The angle of the lens, from top to bottom. */
  wide: number
  /** How far round to his right, in radians, besides what its view has (VIEWS). */
  round: number
  /** So far over his heart it looks past him. */
  over: number
  /** Where he is in the picture, from its middle (0) to its left edge (1). */
  left: number
  /** How much of his lean the picture has, and at most, in radians. */
  leans: number
  tilt: number
  /** So much of the picture's height he takes, where it stands level (level.ts). */
  high?: number
}
/** Low, no higher than his wheel, looking up at him; lowest where he stands and where he flies. From over his heart one had looked down on a helmet, with the horizon through the middle of every picture ("in every weak picture we look down on him", an
 * art director, 2026-12-31). One sees as much of the way from down there (97, 95 and 93 percent of the places where he is in one second, one and a half, two and a half), and his head is before the sky twice of three times and not once of two. Lower
 * still it has to get out of the way of every slope, and zooms. */
const STANDS = {
  rolls: { back: 6.3, up: -0.15, wide: 1.05, round: 0.1, over: 0.45, left: 0.24, leans: 0.15, tilt: 0.09 },
  /** He stands about: a longer lens, and more of his cheek. */
  waits: { back: 7.2, up: -0.7, wide: 0.95, round: 0.22, over: 0.5, left: 0.24, leans: 0.15, tilt: 0.09 },
  fast: { back: 7.7, up: 0, wide: 1.2, round: 0.12, over: 0.4, left: 0.22, leans: 0.15, tilt: 0.09 },
  /** Off the ground: down where he has left it, and all of the sky round him. */
  flies: { back: 6.5, up: -0.9, wide: 1.12, round: 0, over: 1, left: 0.16, leans: 0, tilt: 0 },
  /** Backwards: from far enough and high enough that one sees what he rolls into, for that lies this side of him. */
  backs: { back: 8.3, up: 3.2, wide: 1.16, round: -0.1, over: -4.4, left: 0.1, leans: 0.1, tilt: 0.06 },
  /** All but over: no farther round than this, or left would not be left any more. */
  topples: { back: 4, up: -0.6, wide: 1, round: 0.38, over: 0.35, left: 0.24, leans: 0.42, tilt: 0.19 },
} satisfies Record<string, Stand>
export type Way = Exclude<keyof typeof STANDS, 'rolls'>
/** In which order one lies over the other. */
const WAYS = ['waits', 'fast', 'backs', 'flies', 'topples'] as const satisfies readonly Way[]
/** How soon there is all of it, and how soon nothing of it any more. */
const SOON: Record<Way, readonly [comes: number, goes: number]> = { waits: [2.5, 4], fast: [2.5, 2.5], backs: [4, 3.5], flies: [11, 8], topples: [10, 5.5] }

/** No long road looks the same all the way: as he goes along it comes nearer and falls back a little, by such a part, and he moves to the left in the picture and to the right. How far, and with how many
 * metres between. It goes round him by just as much as that, so that it goes on looking the same way: the world never turns by itself. And where he stands the picture stands. */
const SWAYS = { back: 0.1, up: 0.15, left: 0.09, metres: 40 }

const VIEW = {
  /** Above his feet the point it looks at. */
  heart: 1.95,
  /** It looks past him by this much, and into a bend by so many seconds of it; and it makes room in the picture where he is turning to. */
  ahead: 3.5,
  lead: 0.3,
  turns: 0.12,
  /** In a bend it goes back by so many metres, opens by so much and rises by so many, for a radian a second: the road is at the side of the picture then. */
  bends: 0.9,
  opens: 0.1,
  rises: 0.45,
  /** Up a hill and down one it goes along with the slope, by such a part of it: so one sees the road there too. Up it is less, or all that lies on it would be a line. */
  slopes: 0.6,
  uphill: 0.4,
  /** So much higher it goes when a hump hides where he will be in so many seconds, if one sees it from up there. */
  peeks: 1.5,
  before: [1, 1.8],
  /** Ticks for which it stays as high as he was when he left the ground, and how much of the way it then looks up after him. */
  stays: 24,
  after: 0.6,
  /** How soon it swings round behind him. */
  swing: 3.4,
  /** By how much less when he only weaves. */
  sways: 0.22,
  /** It keeps this far from everything. */
  room: 0.6,
  /** Nearer than this one sees nothing but his back: then it looks from wherever there is most room. And it never comes nearer than that. */
  nearest: 2.8,
  least: 2.2,
  /** A trunk or a post in its way it passes at this distance, and begins to step aside so many seconds before. */
  clears: 1.5,
  steps: 0.55,
  /** How fast it comes nearer, in m/s: in good time, and with him hidden, faster by so much every tick. */
  pulls: 13,
  hurries: 7,
  /** Ticks for which he may be hidden; and for how many before it goes over to his other side while he steers. */
  waits: 4,
  blind: 20,
  /** And if he comes out again by himself, for so many, as long as what hides him is farther than this from the eye: with the ticks it takes to come nearer that is a third of a second. */
  lets: 11,
  fills: 4,
  /** Seconds it looks ahead. */
  soon: 0.6,
  /** And when it goes out of the way of what fills the picture: of all that does so at both of these. */
  fuller: [0.25, 0.65],
  /** Back to the first of its views it does not go for a moment only: nothing fills the picture there so soon again. */
  back: [1.2, 1.6],
}
/** At a wall it goes up by so much, in radians, and does not come nearer: so much higher it is then, for a metre back and as a rule. */
const RISES = 0.38, HIGHER = Math.tan(RISES), RISEN = STANDS.rolls.back * HIGHER
const NEARER = 0.6
/** Where it may look from, the best first: how far round to his right, in radians; how much higher than it likes to be; how much nearer; and what that costs. */
const VIEWS = [
  { aside: 0.5, up: 0, back: 1, cost: 0 },
  { aside: 0.12, up: 0, back: 1, cost: 0.08 },
  { aside: -0.42, up: 0, back: 1, cost: 0.09 },
  // Over the wall behind him, as far off as ever.
  { aside: 0.5, up: RISEN, back: 0.93, cost: 0.02 },
  { aside: 0.12, up: RISEN, back: 0.93, cost: 0.1 },
  { aside: -0.42, up: RISEN, back: 0.93, cost: 0.11 },
  // Past whatever stands before the lens, nearer to him.
  { aside: 0.5, up: -0.1, back: NEARER, cost: 0.05 },
  { aside: 0.12, up: 0, back: NEARER, cost: 0.11 },
  { aside: -0.42, up: 0, back: NEARER, cost: 0.12 },
  { aside: 0.95, up: 0, back: 1, cost: 0.12 },
  { aside: -0.95, up: 0, back: 1, cost: 0.15 },
  // Low down, and under the bridge with him.
  { aside: 0.12, up: -1.3, back: 0.9, cost: 0.17 },
  // Over a high one, and down on him.
  { aside: 0.12, up: 5, back: 0.85, cost: 0.2 },
  { aside: 1.7, up: 0, back: 0.9, cost: 0.24 },
  { aside: -1.7, up: 0, back: 0.9, cost: 0.26 },
  { aside: 2.7, up: 0.5, back: 0.8, cost: 0.34 },
] as const

interface Cam {
  tick: number
  /** Ticks it has gone along: what it asks only now and then, it asks by these. */
  gone: number
  yaw: number
  turning: number
  /** How fast he turns, to the left, eased; and the way he faced. */
  spin: number
  faced: number
  /** What it looks at, eased, and how it is moving up and down. */
  at: [number, number, number]
  aside: number
  /** Which of VIEWS, the tick since which, and the tick at which it cut last because he was too near. */
  view: number
  since: number
  cut: number
  /** For how many ticks something has been in between. */
  hid: number
  back: number
  /** How far back it may go before something is in between. */
  free: number
  up: number
  lift: number
  drop: number
  wide: number
  /** How far the lens is open, and how fast it goes. */
  lens: { tick: number; wide: number; v: number } | null
  roll: number
  /** What has hit it, 0 to 1, evenly less from then on; how far it nods, and how fast; and a sudden kick of speed. */
  shake: number
  nod: number
  nodV: number
  rush: number
  /** What `up` is as he is now, whichever view it has. */
  high: number
  /** How much there is of each of STANDS, 0 to 1; and what comes of them. */
  much: Record<Way, number>
  stand: Stand
  /** And where that is going to: its views are judged by this. */
  goal: Stand
  /** How far up he looks for him who has left the ground, in metres; and how steep it goes up, for one along. */
  gaze: number
  grade: number
  /** How much it winds: how fast he turns, on the whole of the last second; and how much of that is the same way round. */
  winds: number
  bent: number
  /** 1 while he lies in the road: then it looks at him, and not past him to where he is going. */
  down: number
  /** It looks over a hump: how much higher, in metres, and whether it has to. */
  peek: number
  blind: boolean
  /** How wide the picture is for its height. */
  shape: number
  sky: number
  /** 1: when it is near it is over his head; 0: there is a roof. */
  over: number
  /** Over the edge of the world: 1, and the eye is out there too. */
  out: number
  /** In a gate or a tunnel, 1 all the way: it is right behind him there, and no higher than `low` over what it looks at. */
  narrow: number
  low: number
  gate: Narrow | null
  /** Something it has come too close to moves it aside, softly. */
  push: V3
  /** And out of the way of a trunk or a post, before it is there: how far it has to, and how far it is. */
  clear: V3
  dodge: V3
  /** How high his hats are, in metres: it makes room for them. */
  tall: number
  /** How far to the left of the middle he is: less in a fall. */
  left: number
  seen: number
  /** The map wants the horizon where it is (level.ts): how it gets a clear view of him then, and whether there is a roof over it, 0 to 1. */
  level: Clear | null
  roof: number
  /** How fast what it follows goes up or down with the ground, in m/s: it goes along, and only what is more than that is a bump. And so far behind him that is now, up and down. */
  climb: number
  lag: number
  /** Which way is up for him, eased: what throws him about for a moment does not move the lens. And how steep it goes down before him, for one along. */
  stance: V3
  descends: number
  /** How far it has gone round him because there is snow on his wheel, 0 to 1. */
  snowy: number
  /** How steep up it has to look for the edge of the land before him, in radians. */
  line: number
  /** At which shoulder it stands (SHOULDERS): so much farther round to that side than its view has, in radians. */
  side: Side
}
/** `i`: which of them; `bad`: for how much of the next second something has an edge right behind his head from there, 0 to 1; `n`: which moment of that it asks about next; `next`, `best`: which of the others, and the best of those so far. */
interface Side { i: number; more: number; bad: number; /** And how soft what lies behind him is for that, 0 to 1. */ soft: number; n: number; next: number; best: { i: number; bad: number } | null }
const cams = new WeakMap<State, Cam>()
/** Over the picture so many looks are taken, from its middle (0) to its edges (1): what stops them nearer than he is stands before the lens. More than such a part of them is too much. */
const ACROSS = [-0.86, -0.43, 0, 0.43, 0.86] as const, UPWARDS = [0.72, 0.12, -0.5] as const
const CROWDS = 1 / 8
/** At its worst, in radians; and the swings that make it up: two for each, in radians a second, and where they begin. */
const SHAKES = { nod: 0.034, turn: 0.026, roll: 0.045 }
const WAVES = [[61, 97, 0.3], [53, 83, 2.1], [47, 71, 4.4]] as const
/** Farther than this the picture never leans, in radians: 11.5 degrees. */
const LEANS = 0.2
/** Of what it looks at, what it has to see: so far above it. */
const HEAD = 0.35

const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** So far to the left it moves him in a picture of that shape: nothing in one that is held upright, there he is in the middle. */
const beside = (shape: number): number => clamp((shape - 0.8) / 0.7)
/** What the way makes of a stand. */
function swayed(stand: Stand, [x, , z]: V3, much: number, shape: number): Stand {
  const quiet = stand.high === undefined ? 1 : QUIET
  const [u, v] = [Math.sin((x + z * 0.6) / SWAYS.metres + 1.2), Math.sin((z * 1.1 - x * 0.7) / SWAYS.metres + 4)].map((k) => k * much) as [number, number]
  const left = stand.left + SWAYS.left * quiet * v, angle = (l: number): number => Math.atan(l * beside(shape) * Math.tan(stand.wide / 2) * shape)
  const wanders = stand.high === undefined ? 0 : much * Math.sin((x * 0.8 - z * 0.5) / WANDERS.metres + 2.2)
  return { ...stand, back: stand.back * (1 + SWAYS.back * (u - 0.35 * much)), up: stand.up + SWAYS.up * u, left, round: stand.round + angle(left) - angle(stand.left) + WANDERS.round * wanders, ...(stand.high !== undefined && { high: stand.high * (1 + WANDERS.high * v) }) }
}
const smooth = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v) }
function standOf(much: Record<Way, number>, level: boolean): Stand {
  const all: Record<keyof typeof STANDS, Stand> = level ? LEVEL : STANDS, out: Stand = { ...all.rolls }
  for (const way of WAYS) for (const k of Object.keys(out) as (keyof Stand)[]) out[k] = mix(out[k]!, all[way][k]!, much[way])
  return out
}
/** What he is about, 0 to 1 each. With reduced motion he only rolls, forwards or backwards. */
function about(s: State, calm: boolean): Record<Way, number> {
  const none = { waits: 0, fast: 0, backs: 0, flies: 0, topples: 0 }, backs = s.ride.kind === 'wheel' && !s.fall && !s.rail ? smooth((-s.ride.v - 0.5) / 1.5) : 0
  if (calm || s.fall || s.rail || s.ride.kind !== 'wheel') return { ...none, backs }
  const { v, air, vy, danger, trouble } = s.ride, fast = Math.abs(v)
  return { waits: (1 - smooth((fast - 0.4) / 3.5)) * (1 - backs), fast: smooth((v - 8.6) / 5), backs, flies: air > 6 || (air && vy > 3) ? 1 : 0, topples: trouble ? smooth(0.2 + danger * 2) : 0 }
}
const apart = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function begin(w: World, s: State, calm: boolean): Cam {
  const level = !!w.map.level, much = about(s, calm), stand = swayed(standOf(much, level), s.ride.at, calm ? 0 : 1 - much.topples, 1.78), aside = VIEWS[0].aside + stand.round
  return { tick: s.tick, gone: 0, yaw: facing(s) + aside, turning: 0, spin: 0, faced: facing(s), at: [...middle(s, level ? 0 : towerHigh(s))], aside, view: 0, since: s.tick, cut: -99, hid: 0, back: stand.back, free: 99,
    up: stand.up, high: stand.up, much, stand, goal: stand, gaze: 0, grade: 0, winds: 0, bent: 0, down: s.fall ? 1 : 0, peek: 0, blind: false, shape: 1.78, nod: 0, nodV: 0, rush: 0, lift: 0, drop: 0, wide: stand.wide, lens: null, roll: 0, shake: 0, sky: 0, over: 1, out: 0, narrow: 0, low: 99, gate: null, push: [0, 0, 0], clear: [0, 0, 0],
    dodge: [0, 0, 0], tall: towerHigh(s), left: stand.left, seen: s.tick, level: level ? unclouded() : null, roof: 0, climb: 0, lag: 0, stance: [0, 1, 0], descends: 0, snowy: 0, line: -0.2, side: { i: 0, more: 0, bad: 0, soft: 0, n: 0, next: 1, best: null } }
}
/** Down from a roof it goes with him, a tenth of a second behind: it had stayed up there, and was with him again four tenths late (two art directors, 2027-01-02). From so many metres a second on, all of it so many more, and by how much it hurries then. */
const DIVES = { from: 6, over: 5, more: 8 } as const
/** How much of the slope it goes along with. */
const steep = ({ grade, level }: Cam): number => grade * (level ? (grade > 0 ? 0 : SLOPES.down) : grade > 0 ? VIEW.uphill : VIEW.slopes)
/** How steep it goes up before him, for one along; and how fast he turns to the left for his lean, in radians a second. */
const climbs = ({ up, yaw }: Pick<Wheel, 'up' | 'yaw'>): number => -(up[0] * Math.cos(yaw) - up[2] * Math.sin(yaw)) / Math.max(0.5, up[1])
const bends = (r: Wheel): number => (r.air || !r.lean ? 0 : clamp((-G * Math.tan(clamp(r.lean, -0.9, 0.9))) / Math.hypot(r.v, 2.9), -1.4, 1.4) * clamp(r.v / 3))

/** What it follows: his feet and a bit, in a fall himself with an eye on the cheese, in a loop the loop. All but over (`topples`) it is he, where he hangs out over the road. */
function middle(s: State, tall: number, loop: V3 | null = null, near = 9, topples = 0): V3 {
  if (loop) return [0, 1, 2].map((k) => mix(s.ride.at[k]!, loop[k]!, 0.62)) as unknown as V3
  if (!s.fall) {
    // Turned head over heels he stays in the middle.
    const [x, y, z] = !s.rail && s.ride.kind === 'wheel' ? upright(s, s.ride) : [0, 1, 0]
    const { at, yaw } = s.ride, lean = topples && s.ride.kind === 'wheel' ? s.ride.lean : 0
    // His cheese tips about its middle, and he bends the other way: his head is no farther out than this.
    const [aside, less] = [Math.sin(lean) * 1.1 * topples, (1 - Math.cos(lean)) * 0.3 * topples]
    return [at[0] + x * VIEW.heart + Math.sin(yaw) * aside, at[1] + y * VIEW.heart + tall * 0.44 - less, at[2] + z * VIEW.heart + Math.cos(yaw) * aside]
  }
  const [a, b] = [heart(s), s.fall.thing.at]
  // With little room it is he who counts.
  const k = apart(a, b) < 14 ? 0.4 * clamp((near - 3) / 5) : 0
  return [mix(a[0], b[0], k), mix(a[1], b[1], k) + 0.7, mix(a[2], b[2], k)]
}
/** He himself, where he really is: what the eye has to see. Under a low roof he ducks, and it is not above that; but sunk to his knees
 * in a canvas that holds him he is under no roof. */
function himself(s: State, see: Sight): V3 {
  if (s.fall) return [s.fall.him.at[0], s.fall.him.at[1] + 0.3, s.fall.him.at[2]]
  const { at } = s.ride
  const up: V3 = s.ride.kind === 'wheel' ? upright(s, s.ride) : [0, 1, 0]
  const on = (h: number): V3 => [at[0] + up[0] * h, at[1] + up[1] * h, at[2] + up[2] * h]
  const free = s.held ? 1 : see(on(1), on(VIEW.heart + HEAD + 0.3))
  return on(free < 1 ? 1 + free : VIEW.heart + HEAD)
}

/** Reduced motion: it only rolls along behind him and answers nothing. In a film it answers, but nothing trembles. */
export type Calm = boolean | 'film'

/** Whoever falls stays in the picture, whichever eye it is and wherever that is just going. */
const kept = (s: State, e: Eye, shape: number): Eye => (!s.fall || s.held || e.still ? e : holds(e, s.fall.him.at, shape, 0.82))

/** Where the lens stands level whoever rides keeps his place in the picture, whoever lends it and wherever that is just going; in the air by a little less. From a picture that is about somebody else as well he comes back to it in so many seconds. */
const COMES = 0.5, comes = new WeakMap<State, { tick: number; u: number }>()
function stays(s: State, e: Eye, shape: number): Eye {
  const was = comes.get(s), gone = was ? s.tick - was.tick : 0, free = !!(s.fall || s.hang || s.held || e.both || e.still)
  const u = free ? 0 : !was || gone < 0 || gone > 30 ? 1 : Math.min(1, was.u + (gone * DT) / COMES)
  comes.set(s, { tick: s.tick, u })
  if (!u) return e
  const k = smooth(u), to = keepsIn(e, s, shape, s.ride.kind === 'wheel' && s.ride.air > 3 ? 0.06 : 0)
  return to === e || k === 1 ? to : { ...e, wide: mix(e.wide, to.wide, k), aim: [mix(e.aim[0], to.aim[0], k), mix(e.aim[1], to.aim[1], k), mix(e.aim[2], to.aim[2], k)] }
}
/** And whatever it has just cut to, he is in the picture. */
const inPicture = (s: State, e: Eye, shape: number): Eye => (s.fall || s.hang || s.rail || s.held || e.both || e.still ? kept(s, e, shape) : holds(e, along(s, 2.4), shape, 0.72))

/** And all of him, from the feelers of whoever sits on top down to where his cheese stands, or he alone where he sits after a fall: also in a picture that somebody else has made. Somebody has him, or he hangs there: then that one knows what it shows. */
const wholes = new WeakMap<State, { tick: number; u: number }>()
function whole(s: State, e: Eye): Eye {
  const was = wholes.get(s), gone = was ? s.tick - was.tick : 0, free = !!e.part || !!e.still || !!s.hang || (!!s.held && !HIS.has(s.held)) || !!s.fall?.caught || !!s.fall?.shot || !!s.fall?.wet
  const u = free ? 0 : !was || gone < 0 || gone > 30 ? 1 : Math.min(1, was.u + (gone * DT) / COMES)
  wholes.set(s, { tick: s.tick, u })
  if (!u) return e
  const to = keepsAll(e, spanOf(s)), k = smooth(u)
  return to === e || k === 1 ? to : { ...e, wide: mix(e.wide, to.wide, k), aim: [mix(e.aim[0], to.aim[0], k), mix(e.aim[1], to.aim[1], k), mix(e.aim[2], to.aim[2], k)] }
}
/** Held like that he still stands on his cheese: a bell has rung. */
const HIS: ReadonlySet<string> = new Set(['bell'])

/**
 * Where one looks from now. `shape` is how much wider than high the picture is. A game that has an eye of its own (Game.eye)
 * is asked for it with `lend`: over to it and back goes softly, as with the eyes that places lend.
 */
export function eyeOf(w: World, s: State, shape = 1.78, calm: Calm = false, lend?: (own: Eye) => Eye | null): Eye {
  if (s.ride.kind === 'wheel') {
    if (w.map.level) learns(w)
    const own = shown(w, s, behind(w, s, shape, calm), shape, !!calm)
    const e = kept(s, greets(w, s, lent(w, s, own, shape, !!calm, lend ? lend({ ...own, shape }) : skyEye(w, s)), shape, calm === true), shape)
    // However softly it turns, he is in the picture, falling or not.
    return w.map.level ? glides(w, s, looks(s, whole(s, inPicture(s, steady(s, stays(s, e, shape), !!s.hang || (lentOf(s) === 'game' && !e.both && !!s.held), !lentOf(s)), shape))), shape) : e
  }
  // A car in a loop is seen from the side as well: behind it one would look at its floor.
  const own = carEye(w, s, shape, !!calm)
  const loop = s.rail && railOf(w, s.rail.id)?.kind === 'loop' ? behind(w, s, shape, calm) : undefined
  return lent(w, s, own, shape, !!calm, lend?.({ ...own, shape }) ?? loop ?? (lend && null))
}

function behind(w: World, s: State, shape: number, calm: Calm): Eye {
  let c = cams.get(s)
  const gone = c ? s.tick - c.tick : 0
  // A new run, or somebody has set him down somewhere else.
  const fresh = !c || gone < 0 || gone > 90 || (gone < 9 && apart(middle(s, 0), c.at) > 18)
  if (!c || fresh) cams.set(s, (c = begin(w, s, calm === true)))
  c.shape = shape
  const see = sightOf(w, s)
  if (fresh) starts(c, w, s, see, calm === true)
  // In steps of a few ticks, so that it is the same however often one looks.
  for (let left = Math.min(gone, 90); left > 0; left -= 3) follow(c, w, s, see, Math.min(3, left) * DT, calm === true)
  c.tick = s.tick
  return place(c, w, s, shape, calm)
}

function follow(c: Cam, w: World, s: State, see: Sight, dt: number, calm: boolean): void {
  const was = c.gone, every = (ticks: number): boolean => Math.floor(c.gone / ticks) > Math.floor(was / ticks)
  c.gone += dt * 60
  const r = s.ride as Wheel
  const lean = s.ride.kind === 'wheel' ? s.ride.lean : 0
  const ease = (a: number, b: number, k: number): number => a + (b - a) * (1 - Math.exp(-dt * k))
  const v = Math.abs(r.v)
  const line = s.rail && railOf(w, s.rail.id)
  const loop = line?.kind === 'loop' ? middleOf(lineOf(line)) : null
  c.tall = ease(c.tall, s.fall ? 0 : towerHigh(s), 1.6)
  const [falls, rail] = [!!s.fall, s.rail !== null]
  const now = about(s, calm)
  for (const way of WAYS) c.much[way] = ease(c.much[way], now[way], SOON[way][now[way] > c.much[way] ? 0 : 1])
  const { flies, topples } = c.much, still = calm || falls || rail ? 0 : (1 - topples) * (1 - c.narrow)
  const bend = falls || rail ? 0 : bends(r) * (1 - topples)
  c.winds = ease(c.winds, Math.abs(bend), 1.2)
  c.bent = ease(c.bent, bend, 1.2)
  // Whoever swings to and fro goes straight on, and the picture does not swing with him: that had made somebody seasick who only watched.
  const goes = mix(1, VIEW.sways, smooth((c.winds - 0.12) / 0.3) * (1 - smooth((Math.abs(c.bent) / (c.winds + 0.01) - 0.35) / 0.4)))
  if (c.level) {
    c.descends = ease(c.descends, falls || rail || r.air ? 0 : Math.max(0, -climbs(r)), 2)
    c.snowy = ease(c.snowy, !falls && !rail && s.ride.kind === 'wheel' && s.ride.snow ? 1 : 0, s.ride.kind === 'wheel' && s.ride.snow ? 5 : 1.6)
    c.stance = [0, 1, 2].map((k) => ease(c.stance[k]!, r.up[k]!, 4)) as unknown as V3
  }
  const aside = Math.max(clamp((c.descends - ASIDE.from) * ASIDE.by, 0, ASIDE.most), SNOWY * c.snowy) * (1 - topples), rounder = (a: Stand): Stand => (aside ? { ...a, round: a.round + aside } : a)
  const stand = (c.stand = rounder(swayed(standOf(c.much, !!c.level), s.ride.at, still, c.shape)))
  c.goal = rounder(swayed(standOf(now, !!c.level), s.ride.at, still, c.shape))
  // Whoever sits on him comes into the picture with him, and he stays where he was in it.
  const tall = c.level ? 0 : c.tall, m = middle(s, tall, loop, Math.min(c.back, c.free), topples)
  // Along with him; up and down later than he goes, so that one sees how high he jumps. A long way down it keeps up.
  const flat = loop ? 5 : mix(mix(18, 7, flies), 7, c.down)
  const off = m[1] - c.at[1]
  // His own jump one sees from below: it stays where he left the ground, and looks up after him. Whoever is thrown goes up three times as fast, and high over his cheese: a blanket had thrown his head out of the picture.
  const after = (r.air < VIEW.stays ? 0 : 0.4 + 0.12 * off) + 1.1 * Math.max(0, off - 3)
  const rise = rail || falls ? 9 : !r.air ? 7 : c.level ? (off < 0 ? 4.5 + Math.abs(off) + DIVES.more * clamp((-r.vy - DIVES.from) / DIVES.over) : 0.5 + 4 * Math.max(0, off - 1.3)) : off < 0 ? 4.5 + Math.abs(off) : r.leapt ? after : Math.max(after, 1.2 + 0.35 * off + 30 * Math.max(0, off - 0.5))
  if (c.level) c.climb = r.air || falls ? 0 : ease(c.climb, clamp((Math.cos(r.yaw) * r.up[0] - Math.sin(r.yaw) * r.up[2]) / -Math.max(0.5, r.up[1]), -0.7, 0.7) * r.v, 6)
  c.at = [ease(c.at[0], m[0], flat), ease(c.at[1] + c.climb * dt, m[1], rise), ease(c.at[2], m[2], flat)]
  c.lag = c.at[1] - m[1]
  c.gaze = ease(c.gaze, r.air && !calm && !c.level ? (off < 0 ? Math.max(off, -9) * 0.85 : Math.min(off, 6) * VIEW.after) : 0, 9)
  // Where it stands level it is the ground between the two that counts, and not the way he goes; and a hop on a hill does not end it.
  if (!c.level || !r.air || falls) c.grade = ease(c.grade, falls || rail || r.air || s.ride.kind !== 'wheel' ? 0 : clamp(climbs(c.level ? { up: r.up, yaw: c.yaw } : r), -0.6, 0.6), 2.6)

  const face = facing(s)
  c.down = ease(c.down, falls ? 1 : 0, falls ? 9 : 3.5)
  c.spin = ease(c.spin, clamp(wrap(face - c.faced) / dt, -2, 2), 8)
  c.faced = face
  const half = w.map.half
  c.out = ease(c.out, Math.max(Math.abs(r.at[0]), Math.abs(r.at[2])) > half && r.at[1] < (w.map.sea ?? 0) ? 1 : 0, 6)
  // Through a gate it goes after him: from before he is in it until it is out of it itself.
  const [his, its] = [tight(w, r.at, 19, face), tight(w, stands(c), 12, c.yaw)]
  c.narrow = loop ? 0 : ease(c.narrow, Math.max(his.u, its.u), 8)
  // `at` is higher the more he carries: with five hats, or Grandma, it had gone over the roof of the car wash.
  c.low = Math.min(his.low, its.low) - VIEW.heart - tall * 0.44
  if (c.out < 0.05 && every(c.level ? 3 : 6)) (c.level ? sides : look)(c, w, s, see)
  const view = VIEWS[c.view]!
  c.aside = ease(c.aside, loop ? 1.3 : asideOf(c, view), loop ? 5 : 3)
  // Into the bend. Rolling backwards it waits where it is.
  const lead = falls || rail ? 0 : -lean * VIEW.lead * clamp(v / 5) * (1 - topples) * goes
  const to = wrap(face + c.aside + lead - c.yaw)
  const swing = falls ? 1.2 : r.v < -0.5 ? 0.4 : (loop ? 6 : mix(VIEW.swing, 5, topples)) * mix(0.55, 1, clamp(v / 4)) * goes
  const changes = !!c.level && s.tick - c.since < OVER.lasts && s.tick > OVER.lasts && !c.hid
  const most = changes ? OVER.turns : c.level ? Math.max(0.5, TURNS - Math.abs(c.level.v.turn)) : c.hid > VIEW.waits ? 5 : 2.6
  c.turning = ease(c.turning, clamp(to * (c.hid > 0 ? 8 : c.view ? Math.max(swing, 2.4) : swing), -most, most), 10)
  c.yaw = wrap(c.yaw + c.turning * dt)

  const parted = falls ? Math.min(6, apart(heart(s), s.fall!.thing.at)) : 0
  // The faster he rolls back the farther off it has to be, to see where.
  const rolls = Math.max(0, -r.v - 3) * c.much.backs
  const far = (falls ? (s.fall!.shot || s.fall!.caught ? 8 : 6.6) + parted * 0.55 : loop ? 19 : stand.back + c.winds * VIEW.bends * (c.level ? 0.5 : 1) + c.drop * (c.level ? 1.2 : 2.4) * (1 - topples) + (c.level ? Math.max(0, c.tall - 1.3) * 1.1 + (r.radius - 1) * COAT : c.tall * 0.55) - r.crouch * 0.5 + (rail ? 2.6 : 0) + rolls * 0.9) * (s.feel ?? FEEL).camera
  c.back = ease(c.back, far * (loop ? 1 : closer(c, view)), falls || loop ? 3.5 : mix(2, 9, topples))
  // High up in the air it looks down past him, at where he is going to land.
  const high = falls && s.fall!.shot || r.soft ? clamp((m[1] - (w.solid.under(m[0], m[1], m[2])?.y ?? 0) - 8) / 20) : 0
  c.high = stand.up + rolls * 0.4 + c.winds * VIEW.rises * (c.level ? 0.5 : 1) - steep(c) * c.back
  // Under a roof there is no sky to go down for: in the cellar the hill outside had been its horizon.
  if (c.level) c.high = mix(Math.max(Math.min(c.high, SKY.low), Math.min(c.high, underSky(c.line, c.back, Math.tan((c.lens?.wide ?? 0.95) / 2), eyesAt(c.shape)))), c.high, c.roof)
  c.up = ease(c.up, c.high + c.drop * (c.level ? 1.2 : 2.4) + high * 7 + tall * 0.2 + (falls ? 0.9 : 0) + (rail && !loop ? 1 : 0) + (loop ? 0 : view.up), view.up || flies || topples ? 6 : 3.4)
  c.sky = ease(c.sky, high, 3)
  c.wide = ease(c.wide, stand.wide + c.winds * VIEW.opens, 6)
  // He looks into the wide side of the picture: from his left he looks to its left.
  // In a gate he stands on the side to which he turns off behind it: so it looks out through it, and not at its side.
  const off_ = c.gate ? wrap(c.yaw - c.gate.yaw) : 0, turnsOff = Math.abs(off_) > Math.PI / 2 ? wrap(off_ + Math.PI) : off_
  c.left = ease(c.left, falls || loop ? 0.1 : c.gate ? stand.left * clamp(turnsOff * 5, -1, 1) : stand.left * clamp(Math.sin(wrap(c.yaw - face)) * 5, -1, 1) - bend * VIEW.turns * goes * (c.level ? QUIET : 1), c.gate ? 7 : changes ? OVER.left : 3)
  c.roll = ease(c.roll, falls ? 0 : clamp(-lean * stand.leans, -stand.tilt, stand.tilt), 9)
  c.drop = ease(c.drop, falls || rail ? 0 : deep(w, r, c.level ? 0.6 : 0) * (1 - c.much.backs), 1.8)
  // Where the ground rises behind him it goes higher; but not onto a roof between the two.
  const need = c.out > 0.05 ? 0 : lifted(c, w, s, see)
  c.lift = ease(c.lift, need, need > c.lift ? 14 : 4)
  if (every(6)) c.blind = !calm && !falls && !rail && !r.air && blind(c, w, s, see)
  c.peek = ease(c.peek, c.blind ? VIEW.peeks : 0, c.blind ? 4 : 1.6)
  // While he hangs or falls somebody else has the picture (show.ts), and where this one had gone for a clear view says nothing any more when he is up again: it had been a metre and a half before his nose.
  if (c.level && (s.hang || s.fall)) c.level = unclouded()
  if (c.level) clearly(c, c.level, w, s, see, dt, every(3))
  else {
    // Nearer in good time, and back again at leisure.
    const room = c.out > 0.1 ? 99 : soon(c, w, s, see)
    const near = Math.min(c.free, c.back)
    c.free = room < near ? Math.max(room, near - VIEW.pulls * dt) : ease(near, Math.min(room, c.back), 2.5)
    c.over = ease(c.over, VIEWS[c.view]!.up < 0 || past(see, himself(s, see), stands(c, 1)) < 1 ? 0 : 1, 9)
    hidden(c, w, s, see, dt)
  }
  // It does not cut the corner through the side of a gate. But if he has turned off beside it, and it can no longer see him from in there, it does not stay in it.
  if (c.hid > VIEW.lets) c.gate = null
  else if ((c.gate ??= inside(w, stands(c), r.at))) {
    const at = stands(c)
    const to = through(c.gate, at)
    if (!to) c.gate = null
    else if (to[0] !== at[0] || to[2] !== at[2]) {
      c.yaw = Math.atan2(to[2] - c.at[2], c.at[0] - to[0])
      c.free = Math.hypot(to[0] - c.at[0], to[2] - c.at[2])
      c.turning = 0
    }
  }
  let out: V3 = [0, 0, 0]
  for (const { n, deep } of w.solid.touch(stands(c), 0.45).slice(0, 2)) out = [out[0] + n[0] * deep, out[1] + n[1] * deep, out[2] + n[2] * deep]
  // It goes round the crown of a tree and not through it; softly, for that is a few metres.
  const leaves = outOfLeaves(w, stands(c)), quick = leaves || Math.hypot(...c.push) > 0.6 ? 5 : 16
  if (leaves) out = [out[0] + leaves[0], out[1], out[2] + leaves[2]]
  c.push = [ease(c.push[0], out[0], quick), ease(c.push[1], out[1], quick), ease(c.push[2], out[2], quick)]
  if (every(3)) c.clear = c.out > 0.05 || loop || c.narrow > 0.5 ? [0, 0, 0] : dodges(c, w, s)
  c.dodge = [ease(c.dodge[0], c.clear[0], 9), 0, ease(c.dodge[2], c.clear[2], 9)]
  for (const e of s.moments) if (e.tick > c.seen) {
    const own = e.what === undefined
    const k = e.kind === 'land' ? (own ? 0.75 : e.what === 'him' ? 0.6 : 0.3) : e.kind === 'bump' ? 0.7 : e.kind === 'fall' ? 0.65 : 0
    c.shake = Math.max(c.shake, k * e.power)
    // Coming down it nods with him; thrown on it is left behind for a moment.
    if (e.kind === 'land' && own && !falls) c.nodV -= (c.level ? 0.6 : 1.5) * e.power
    if (e.kind === 'save' || e.kind === 'swoop' || (e.kind === 'thunk' && e.weight > 3)) c.rush = Math.max(c.rush, 0.4 + 0.6 * e.power)
  }
  c.seen = s.tick
  c.shake = Math.max(0, c.shake - dt * 2.2)
  c.rush = ease(c.rush, 0, 2.6)
  c.nodV += (-c.nod * 260 - c.nodV * 15) * dt
  c.nod += c.nodV * dt
}

/** Where it goes it would run into something, or so close past it that nothing else is to be seen: how far aside it is clear of that. */
function dodges(c: Cam, w: World, s: State): V3 {
  const at = stands(c), { yaw, v } = s.ride, fast = s.fall ? 0 : Math.abs(v)
  const a = fast < 1 ? c.yaw : v < 0 ? yaw + Math.PI : yaw
  const way: V3 = [Math.cos(a), 0, -Math.sin(a)], right: V3 = [Math.sin(a), 0, Math.cos(a)]
  const aside = (by: number): V3 => [right[0] * by, 0, right[2] * by]
  // Straight at it, it goes on to the side it has begun with.
  const begun = Math.sign(c.dodge[0] * right[0] + c.dodge[2] * right[2]) || 1
  let [to, fro] = [0, 0]
  for (let t = 0; t <= VIEW.steps; t += VIEW.steps / 3) {
    for (const { n, deep } of w.solid.touch(plus(at, [way[0] * fast * t, 0, way[2] * fast * t]), VIEW.clears)) {
      if (Math.abs(n[1]) > 0.5) continue
      const side = n[0] * right[0] + n[2] * right[2]
      const by = (Math.abs(side) > 0.12 ? Math.sign(side) : begun) * deep * (1 - (0.5 * t) / VIEW.steps)
      to = Math.max(to, by)
      fro = Math.min(fro, by)
    }
    if (!fast) break
  }
  const by = to + fro
  if (!by) return [0, 0, 0]
  const hit = w.solid.ray(at, plus(at, aside(by)))
  return aside(hit ? Math.sign(by) * Math.max(0, Math.hypot(hit.at[0] - at[0], hit.at[2] - at[2]) - VIEW.room) : by)
}

/** How much nearer a view is than the first one; but not when it is near him already, because he is all but over. */
const closer = (c: Cam, { back }: (typeof VIEWS)[number]): number => mix(back, Math.max(back, 0.9), c.much.topples)
const from = (c: Cam, yaw: number, back: number, up: number): V3 => [c.at[0] - Math.cos(yaw) * back, c.at[1] + Math.min(up, c.low), c.at[2] + Math.sin(yaw) * back]
/** In a picture that is held upright it is only so much of the way round to his side: the road before him would be past the edge of it. */
const UPRIGHT = 0.42
/** How far round one of its views is, here. */
const asideOf = (c: Cam, { aside }: (typeof VIEWS)[number], stand = c.stand, more = c.side.more): number => (Math.abs(aside) < 1.3 ? mix((aside + Math.sign(aside) * (stand.round + more)) * mix(UPRIGHT, 1, beside(c.shape)), 0.06 * Math.sign(aside), c.narrow) : aside)

/** How much of the picture from `eye` is covered by what stands nearer to it than he does, 0 to 1. `him`: where he is then. What lies on the `ground` does not count. */
function crowded(c: Cam, see: Sight, eye: V3, him: V3, ground: number): number {
  const [x, z] = [him[0] - eye[0], him[2] - eye[2]], far = Math.hypot(x, z), high = Math.tan(c.stand.wide / 2), wide = high * c.shape
  if (far < 2) return 0
  // Past him on his right, as it looks (place).
  const turn = Math.atan(c.left * beside(c.shape) * wide), [n, m] = [Math.sin(turn), Math.cos(turn)]
  const f = [(x * m - z * n) / far, (z * m + x * n) / far] as const, long = far * m - 1.2, floor = ground + 0.6
  let hits = 0
  for (const a of ACROSS) for (const b of UPWARDS) {
    const d: V3 = [f[0] - f[1] * a * wide, b * high + 0.05, f[1] + f[0] * a * wide]
    const l = d[1] < 0 ? Math.min(long, (eye[1] - floor) / -d[1]) : long
    if (l > 0.5 && see(eye, [eye[0] + d[0] * l, eye[1] + d[1] * l, eye[2] + d[2] * l]) < 1) hits++
  }
  return hits / (ACROSS.length * UPWARDS.length)
}

/** From before him left is right: as long as he rolls on it looks from there only if one sees him from nowhere else. Backwards he goes away from there. */
const turnsRound = (s: State, i: number): boolean => !s.fall && !s.rail && s.ride.v > 1 && Math.abs(VIEWS[i]!.aside) > 1.3

/** How much of the picture will be full of something before him, from one of its views, in so many seconds. */
function fills(c: Cam, w: World, s: State, see: Sight, i: number, t: number): number {
  const far = (c.back / closer(c, VIEWS[c.view]!) + c.goal.back - c.stand.back) * closer(c, VIEWS[i]!), h = himself(s, see), { by, eye, face } = going(c, w, s, see, t)
  return crowded(c, see, plus(from(c, face + asideOf(c, VIEWS[i]!, c.goal), far, c.high + VIEWS[i]!.up), eye), plus(h, by), h[1] + by[1] - (s.fall ? 0.9 : VIEW.heart + HEAD))
}

/** How good one of its views is, now and in a moment: 1 for all of him from as far as it likes. `room`: and nothing that fills the picture. */
function worth(c: Cam, w: World, s: State, see: Sight, i: number, room = true): number {
  const { up } = VIEWS[i]!, cost = VIEWS[i]!.cost + (turnsRound(s, i) ? 0.45 : 0)
  const aside = asideOf(c, VIEWS[i]!, c.goal)
  const far = (c.back / closer(c, VIEWS[c.view]!) + c.goal.back - c.stand.back) * closer(c, VIEWS[i]!)
  const [h, v] = [himself(s, see), Math.abs(s.ride.v)]
  let [most, full] = [1, 0]
  for (const t of s.fall ? [0, VIEW.soon / 2] : v > 1.5 && !s.rail ? [0, VIEW.soon] : [0]) {
    const { by, eye: along, face } = going(c, w, s, see, t)
    const eye = plus(from(c, face + aside, far, c.high + up), along)
    most = Math.min(most, past(see, plus(h, by), eye))
    if (t || most < 0.5 || s.held) continue
    // All of him, if he stands about; and what he has fallen off.
    const low: V3 = s.fall ? s.fall.thing.at : [h[0], h[1] - 1.7, h[2]]
    if (see(eye, low) < 0.93) most -= s.fall ? 0.2 : 0.08 + 0.3 * clamp(1 - (v - 1) / 3)
  }
  // Something fills the picture there, and not for a moment only: it would rather be anywhere else.
  if (room && most > cost && !s.held && !s.rail && c.narrow < 0.5) full = Math.min(...VIEW.fuller.map((t) => fills(c, w, s, see, i, t)))
  return Math.min(1, most * 1.1) - (full > CROWDS ? 0.12 + full * 0.7 : 0) - cost
}

/** Never over to his other side while he steers: his left would lie somewhere else all at once, and it had thrown somebody into the river (2026-12-31). Unless one has not seen him for a while. */
const goesOver = (c: Cam, s: State, view: (typeof VIEWS)[number]): boolean => Math.abs(s.input.lean) > 0.1 && !s.fall && c.hid < VIEW.blind && Math.sign(view.aside) !== Math.sign(VIEWS[c.view]!.aside)

/** Which way it can see him: it stays where it is as long as it can. */
function look(c: Cam, w: World, s: State, see: Sight): void {
  // After a cut it stays longer: two of them, one after the other, are worse than a little in between.
  if (s.tick - c.since < (c.cut === c.since ? 75 : c.hid ? 20 : 75) && c.hid < VIEW.waits) return
  const now = worth(c, w, s, see, c.view) + VIEWS[c.view]!.cost
  const first = c.view === 0 ? 0 : worth(c, w, s, see, 0)
  if (now > 0.92 && first < 0.95) return
  // With a roof or a wall between here and there it does not go through it: it cuts. It would rather not, and never as long as it sees him.
  const here = stands(c), sees = c.hid === 0 && worth(c, w, s, see, c.view, false) + VIEWS[c.view]!.cost > 0.92
  const cuts = (view: (typeof VIEWS)[number]): boolean =>
    past(see, here, from(c, facing(s) + asideOf(c, view), (c.back / closer(c, VIEWS[c.view]!)) * closer(c, view), c.high + view.up)) < 1
  // It changes only for something better; but back to the first of them as soon as that is good again.
  if (first >= 0.95 && !goesOver(c, s, VIEWS[0]) && !cuts(VIEWS[0]) && !(c.view && VIEW.back.some((t) => fills(c, w, s, see, 0, t) > CROWDS))) return void Object.assign(c, { view: 0, since: s.tick })
  let [best, most, at] = [c.view, now - VIEWS[c.view]!.cost + 0.1, false]
  // Up only over what hides him: past what merely stands beside him one sees better from near him.
  const walled = worth(c, w, s, see, 0, false) < 0.92
  VIEWS.forEach((view, i) => {
    if (i === c.view || (view.back === NEARER && c.narrow > 0.3) || (view.up === RISEN && !walled) || goesOver(c, s, view)) return
    const k = worth(c, w, s, see, i)
    if (k <= most) return
    const through = cuts(view)
    if (through && sees) return
    if (k - (through ? 0.15 : 0) > most) [best, most, at] = [i, k - (through ? 0.15 : 0), through]
  })
  // Hidden already it does not go a long way round, nor rush at him first.
  const far = VIEWS[best]!.up !== VIEWS[c.view]!.up || Math.abs(wrap(facing(s) + asideOf(c, VIEWS[best]!) - c.yaw)) > 0.7
  if (at || (far && c.hid >= VIEW.waits && s.tick - c.cut > 75)) cut(c, s, see, best)
  else if (best !== c.view) Object.assign(c, { view: best, since: s.tick })
}

/** It has only just come here, and nobody has seen it anywhere else: from the first picture on it is where one sees most, and as it would be by now if it had come along with him. */
function starts(c: Cam, w: World, s: State, see: Sight, calm: boolean): void {
  for (const how of ['looks', 'stands'] as const) {
    const all = how === 'looks' && !s.held && !s.rail ? VIEWS.map((_, i) => worth(c, w, s, see, i)) : [], best = all.indexOf(Math.max(...all))
    if (best > 0) cut(c, s, see, best)
    for (let i = 0; i < 12; i++) follow(c, w, s, see, 6 * DT, calm)
  }
}

/** Where it has gone for a clear view, and where it wants to go: for whoever measures it (games/alp/free.check.ts). */
export const clearingOf = (s: State): Clear | null => cams.get(s)?.level ?? null
/** Where it would be so many seconds from now, if it went that way for a clear view of him. */
function wayTo(c: Cam, w: World, s: State, see: Sight, view = VIEWS[c.view]!, more = c.side.more): { at: (way: Clearing, t: number) => V3; by: (t: number) => V3 } {
  const soon = new Map<number, ReturnType<typeof going>>(), on = (t: number): ReturnType<typeof going> => { let g = soon.get(t); if (!g) soon.set(t, (g = going(c, w, s, see, t))); return g }
  const swings = view !== VIEWS[c.view] || more !== c.side.more || s.tick - c.since < 40
  return {
    by: (t) => on(t).by,
    at: (way, t) => plus(from(c, (swings ? on(t).face + asideOf(c, view, c.stand, more) : c.yaw + c.turning * t * 0.7) + way.turn, c.back * way.near, highOf(c, way)), on(t).eye),
  }
}
/** The ground and the floor he rolls on stand before nobody; a beam one looks down on does. */
const stopsFor = (w: World, s: State, see: Sight): Stops => (a, b) => {
  if (see(a, b) === 1) return false
  const hit = w.solid.ray(a, b, false, true)
  return !hit || (!(hit.at[1] < heightAt(w.land, hit.at[0], hit.at[2]) + 0.4) && (hit.n[1] < 0.6 || hit.at[1] > s.ride.at[1] + 0.5))
}
/** How near the lens would stand to anything there, 0 from KEEPS on, 1 right at it. Not what lies under it, the ground, a floor; nor what it has behind it, for that is not in the picture. */
function near(w: World, p: V3, him: V3, gap: (p: V3, most: number) => number): number {
  const x = him[0] - p[0], y = him[1] - p[1], z = him[2] - p[2], l = Math.hypot(x, y, z) || 1
  let least = Math.min(gap(p, KEEPS), gapToSofts(w, p, him, KEEPS))
  for (const { at } of w.solid.touch(p, least)) { const far = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]); if (far < least && p[1] - at[1] < UNDER * far && (at[0] - p[0]) * x + (at[1] - p[1]) * y + (at[2] - p[2]) * z > AHEAD * far * l) least = far }
  return 1 - least / KEEPS
}
/** Steeper down than this it is under the lens, and farther round from where it looks than that, 72 degrees, beside it or behind it. */
const UNDER = 0.78, AHEAD = 0.3
/** Nothing stands between the two (level.ts). */
function clearly(c: Cam, me: Clear, w: World, s: State, see: Sight, dt: number, looks: boolean): void {
  if (looks && !s.fall && !s.rail) {
    const { at, by } = wayTo(c, w, s, see)
    const full = filled(w, s), gap = gapOf(w, s), over = s.ride.at[1] > heightAt(w.land, s.ride.at[0], s.ride.at[2]) - 1
    clears(me, s, see, stopsFor(w, s, see), at, by, (p) => w.solid.touch(p, 0.35).length > 0 || full(p, 0.6) || !!leaves(w, s, p) || (over && p[1] < heightAt(w.land, p[0], p[2]) + 0.3), (p, him) => near(w, p, him, gap), c.roof > 0.5, sightOf(w, s, true, true))
  }
  goesClear(me, dt)
  const eye = stands(c)
  if (looks) c.line = ease_(c.line, skyline(w, eye, c.yaw + me.now.turn), 2, dt * 3)
  c.free = c.back * me.now.near
  c.roof = ease_(c.roof, see(eye, [eye[0], eye[1] + 16, eye[2]]) < 1 ? 1 : 0, 7, dt)
  // From nowhere all round him one sees him (level.ts, `around`), and not for a moment only: wherever there is most room.
  c.hid = me.comes > 0.6 ? c.hid + dt * 60 : 0
  if (c.hid > 120 && s.tick - c.cut > 90 && !s.held) {
    const best = roomiest(c, s, see, himself(s, see))
    if (best.room > c.free + 1 && best.i !== c.view) cut(c, s, see, best.i), (c.level = unclouded())
  }
}
/** So far before the face of it. */
const OUT_ = 0.4
const ease_ = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-dt * k))
/**
 * At which shoulder of his it stands: where nothing with an edge will be right behind his head in the next second, and it has not to go a long way for a clear view (`bars`, `clears`, level.ts). It looks that far ahead, for it goes there softly; each time at one moment of it, and at one of the other places only when it is bad here.
 * There it stays for more than a second, and goes home to his right when that has been free for a while: he looks into the picture from its left. Two art directors, 2027-01-02: "give the camera a clear side to escape to".
 */
function sides(c: Cam, w: World, s: State, see: Sight): void {
  if (sideways(c, w, s, see)) return
  const me = c.level!, it = c.side, kept = s.tick - c.since, again = (): void => void Object.assign(it, { next: 1, best: null })
  // (Somebody has cut it to another of its views meanwhile.)
  if (c.view !== SHOULDERS[it.i]!.view) Object.assign(it, { i: Math.max(0, SHOULDERS.findIndex(({ view }) => view === c.view)), more: 0 })
  if (s.fall || s.rail || s.held || s.hang || s.ride.kind !== 'wheel') return again()
  const meets = meetsFor(w, s, true), runs = (i: number, t: number, way = FREE): number => { const { view, more } = SHOULDERS[i]!, { at, by } = wayTo(c, w, s, see, VIEWS[view], more); return bars(s, meets, at(way, t), by(t)) }
  it.n = (it.n + 1) % SHOULDER.ahead.length
  // (Under a roof there are beams and shelves on every side: there it goes over only for what stands before him. In the cellar it had swung to and fro in the first ten seconds of the game.)
  it.bad += (Math.max(c.roof > 0.5 ? 0 : runs(it.i, SHOULDER.ahead[it.n]!, me.to), me.hid > SPOILT ? 0.8 : 0) - it.bad) * SHOULDER.learns
  it.soft += (clamp(it.bad / 0.6) - it.soft) * (it.bad > it.soft ? 0.1 : 0.05)
  if (kept < SHOULDER.stays || s.tick < me.holds) return again()
  /** Only to where one sees him on the way there and for a while after that, and nothing stands before the lens. */
  const clear = (i: number, lets: number): boolean => {
    const { view, more } = SHOULDERS[i]!, { at, by } = wayTo(c, w, s, see, VIEWS[view], more), gap = gapOf(w, s), stops = stopsFor(w, s, see)
    return [0.35, 0.8].every((t) => { const eye = at(FREE, t); return !leaves(w, s, eye) && hides(s, see, eye, by(t), 0.02) === 0 && spoils(s, see, stops, (p, him) => near(w, p, him, gap), eye, by(t), lets) < lets })
  }
  const goes = (i: number): void => { const { view, more } = SHOULDERS[i]!; Object.assign(it, { i, more, bad: 0 }); Object.assign(c, { view, since: s.tick }); again() }
  const wish = wishes.get(s), wanted = wish && s.tick - wish.tick < WISH && s.tick >= wish.tick ? wish.side : 0
  if (wanted && wanted !== Math.sign(VIEWS[c.view]!.aside)) {
    const i = SHOULDERS.findIndex(({ view }, i) => Math.sign(VIEWS[view]!.aside) === wanted && clear(i, SHOULDER.lets))
    if (i >= 0) return goes(i)
  }
  if (it.bad < SHOULDER.bad) {
    again()
    if (!(wanted < 0) && it.i && kept > SHOULDER.home && !goesOver(c, s, VIEWS[0]) && it.n === 0 && SHOULDER.ahead.every((t) => !runs(0, t)) && clear(0, 0.06)) goes(0)
    return
  }
  // Two in each look.
  for (let n = 0; n < 2 && it.next <= SHOULDERS.length; n++, it.next++) {
    const i = it.next % SHOULDERS.length, { view, cost } = SHOULDERS[i]!
    if (i === it.i || goesOver(c, s, VIEWS[view]!)) continue
    const most = Math.min(it.best?.bad ?? 1, it.bad - SHOULDER.better)
    let bad = cost + (Math.sign(VIEWS[view]!.aside) === Math.sign(VIEWS[c.view]!.aside) ? 0 : SHOULDER.over)
    for (const t of SHOULDER.ahead) if ((bad += runs(i, t) / SHOULDER.ahead.length) >= most) break
    if (bad < most && clear(i, SHOULDER.lets)) it.best = { i, bad }
  }
  if (it.next <= SHOULDERS.length) return
  const { best } = it
  again()
  if (best) goes(best.i)
}
/** While the film, a game or a place looks at him from elsewhere his own lens waits on the side of his way from which that looks, and gets him back there: to the other side nobody cuts (two art directors, 2027-01-02). Home it goes from there by and by, as from any other shoulder. */
function sideways(c: Cam, w: World, s: State, see: Sight): boolean {
  const seen = lastLook(s)
  if (!seen || (seen.eye.take === undefined && !lentOf(s)) || s.ride.kind !== 'wheel' || s.fall || s.rail) return false
  const { yaw } = s.ride, right = (seen.eye.at[0] - seen.him[0]) * Math.sin(yaw) + (seen.eye.at[2] - seen.him[2]) * Math.cos(yaw), now = Math.sign(VIEWS[c.view]!.aside)
  if (Math.abs(right) < 1 || Math.sign(right) === now) return true
  const all = SHOULDERS.map((to, i) => ({ ...to, i })).filter(({ view }) => Math.sign(VIEWS[view]!.aside) !== now), free = all.find(({ view, more }) => { const { at, by } = wayTo(c, w, s, see, VIEWS[view], more); return [0, 0.5].every((t) => hides(s, see, at(FREE, t), by(t), 0.1) < 0.1) }) ?? all[0]!
  c.side = { i: free.i, more: free.more, bad: 0, soft: 0, n: 0, next: 1, best: null }
  cut(c, s, see, free.view)
  if (c.level) c.level = unclouded()
  return true
}
/** The film would rather see him from that side of his way next, 1 his right: in good time his lens goes over to it, softly, and nobody has to cut there. It is asked that for so many ticks. */
const wishes = new WeakMap<State, { side: number; tick: number }>(), WISH = 420
export const wishesSide = (s: State, side: number): void => void wishes.set(s, { side, tick: s.tick })
const LEFT = 2
/** Behind him to his right, where it is at home, and to his left; and at each side two that are farther round: 40, 54 and 69 degrees beside his way on the right, 36, 50 and 64 on the left. So much more one likes the first. */
const SHOULDERS = [{ view: 0, more: 0, cost: 0 }, { view: 0, more: 0.25, cost: 0.04 }, { view: 0, more: 0.5, cost: 0.1 }, { view: LEFT, more: 0, cost: 0.04 }, { view: LEFT, more: 0.25, cost: 0.06 }, { view: LEFT, more: 0.5, cost: 0.12 }] as const
/** The moments it asks about, in seconds from now; how soon it believes what it sees; from so much on it looks for another place, and that has to be better by so much; going round behind him to his other side counts as much as that, for there one sees his back; what may stand beside him there; and so many ticks it stays, and stays away from home. */
const SHOULDER = { ahead: [0.25, 0.55, 0.85, 1.15], learns: 0.3, bad: 0.34, better: 0.2, over: 0.1, lets: 0.16, stays: 78, home: 210, /** Where no place is free the lens opens by as much as that, three times as far as on the way: a beam behind him is a soft dark then, and no bar. */ softer: 0.62 } as const
/** So bad is the picture on this side that the other one is asked for; and where the lens stands level it goes over no faster than this, in radians a second, for so many ticks: in four tenths of a second he had jumped from a third of the picture to two (an art director, 2027-01-01: "half as fast would do"). */
const SPOILT = 0.2, OVER = { turns: 0.95, lasts: 75, left: 1.6 } as const

/** At once to one of its views, as far back as there is room. */
function cut(c: Cam, s: State, see: Sight, i: number): void {
  const { up } = VIEWS[i]!
  const aside = asideOf(c, VIEWS[i]!)
  Object.assign(c, { view: i, since: s.tick, cut: s.tick, hid: 0, aside, yaw: wrap(facing(s) + aside), turning: 0, up: c.high + up, lift: 0,
    back: (c.back / closer(c, VIEWS[c.view]!)) * closer(c, VIEWS[i]!) })
  const h = himself(s, see)
  c.free = Math.max(VIEW.least, past(see, h, stands({ ...c, free: 99 })) * c.back - VIEW.room)
}

/** How far back it may be now, so that coming nearer steadily is enough for all that will come in between. What will be gone again at once does not count. */
function soon(c: Cam, w: World, s: State, see: Sight): number {
  let most = 99
  const h = himself(s, see)
  const stays = s.rail || (!s.fall && Math.abs(s.ride.v) < 1)
  const seen = (stays ? [0] : [0, 0.3, 0.6, 0.85]).map((t) => {
    const { by, eye: along, face } = going(c, w, s, see, t)
    // Just on its way round, it will be there by then.
    const yaw = t && s.tick - c.since < 30 ? face + asideOf(c, VIEWS[c.view]!) : c.yaw + c.turning * t * 0.7
    return { t, u: past(see, plus(h, by), plus(from(c, yaw, c.back, c.up + c.lift), along)) }
  })
  for (const [i, { t, u }] of seen.entries()) {
    if (t > VIEW.soon || u === 1 || (seen[i + 1]?.u === 1 && (1 - u) * c.back > VIEW.fills)) continue
    most = Math.min(most, Math.max(VIEW.nearest, u * c.back - VIEW.room) + VIEW.pulls * t)
  }
  return most
}

/** How much higher it has to be, so that it is over the ground where it is, and still sees him. */
function lifted(c: Cam, w: World, s: State, see: Sight): number {
  const near = Math.min(c.back, c.free)
  const at = from(c, c.yaw, near, capped(c, c.up))
  // A hill behind him may be higher than that; only below the land itself there is no hill.
  const hill = heightAt(w.land, at[0], at[2])
  const above = !(c.at[1] < heightAt(w.land, c.at[0], c.at[2]) - 2) && hill === hill ? hill : -Infinity
  // What is over it is ground only if it is in it, and then it cannot see him: else it is a roof.
  const h = himself(s, see)
  const floor = Math.max(w.solid.under(at[0], at[1] + (see(h, at) < 1 ? 3.5 : 0.3), at[2])?.y ?? -Infinity, above)
  const need = floor + 1.1 - at[1]
  return need > 0 && past(see, h, [at[0], at[1] + need, at[2]]) === 1 ? (c.level ? Math.min(need, LIFTS) : need) : 0
}

/** Whether the ground hides where he will be, and does not from a little higher. */
function blind(c: Cam, w: World, s: State, see: Sight): boolean {
  const { at, yaw, v } = s.ride
  if (v < 3) return false
  const [low, high] = [stands({ ...c, peek: 0 }), stands({ ...c, peek: VIEW.peeks })]
  return VIEW.before.some((t) => {
    const [x, z] = [at[0] + Math.cos(yaw) * v * t, at[2] - Math.sin(yaw) * v * t], y = w.solid.under(x, at[1] + 2, z)?.y
    return y !== undefined && y > at[1] - 6 && see(low, [x, y + 0.4, z]) < 0.97 && see(high, [x, y + 0.4, z]) >= 0.97
  })
}

/** How high it stands over his heart where it stands level: as high as it likes and a clear view asks for, but not so high that it looks down on him, unless the ground lifts it. */
const capped = (c: Cam, up: number, near = 1): number => (c.level ? Math.min(up, HIGHEST.eyes + HIGHEST.more * c.back * near) : up)
const highOf = (c: Cam, { rise, near }: Clearing): number => Math.max(capped(c, c.up) + c.lift, capped(c, c.up + Math.max(c.peek, rise), near))
/** Where it is now: round behind him, so far back. Nearer it goes higher, by RISES at most, and looks down on him; or, under a roof, down to him. */
const stands = (c: Cam, over = c.over): V3 => {
  const near = Math.min(c.back, c.free)
  if (c.level) return from(c, c.yaw + c.level.now.turn, c.back * c.level.now.near, highOf(c, c.level.now))
  const [k, up] = [near / c.back, c.up + Math.max(c.lift, c.peek)]
  return from(c, c.yaw, near, mix(HEAD + (up - HEAD) * k, up + clamp((1 - k) / 0.4) * HIGHER * near, over))
}

/** Will he be in sight again in a moment, all by itself or because it swings round, and does what is in between not fill the picture until then? */
function passes(c: Cam, w: World, s: State, see: Sight, h: V3, u: number): boolean {
  const near = Math.min(c.free, c.back)
  const swings = s.tick - c.since < 30
  if (c.hid > (swings ? 1.5 : 1) * VIEW.lets || (1 - u) * near < (swings ? 1.5 : VIEW.fills)) return false
  return [0.2, 0.35].some((t) => {
    const { by, eye, face } = going(c, w, s, see, t)
    const view = VIEWS[c.view]!
    const at = swings ? from(c, face + asideOf(c, view), c.back, c.high + view.up) : from(c, c.yaw + c.turning * t * 0.7, near, c.up + c.lift)
    return past(see, plus(h, by), plus(at, eye)) === 1
  })
}

/** Something is in between all the same: in front of it, quickly; and where that is too close to him, wherever there is most room. */
function hidden(c: Cam, w: World, s: State, see: Sight, dt: number): void {
  const [h, at] = [himself(s, see), stands(c)]
  const u = c.out > 0.1 ? 1 : s.fall && covered(see, h, at) ? Math.min(0.99, see(h, at)) : past(see, h, at)
  if (u >= 1) return void (c.hid = 0)
  c.hid += dt * 60
  const late = c.hid - VIEW.waits
  if (late <= 0 || passes(c, w, s, see, h, u)) return
  const near = Math.min(c.free, c.back)
  const room = Math.max(VIEW.least, near * u - VIEW.room)
  if (room < VIEW.nearest && late > 4 && s.tick - c.cut > 45) {
    const best = roomiest(c, s, see, h)
    if (best.room > room + 1) return cut(c, s, see, best.i)
  }
  c.free = Math.max(room, near - Math.min(70, VIEW.pulls + VIEW.hurries * late) * dt)
}
/** From which of its views there is most room before him. */
function roomiest(c: Cam, s: State, see: Sight, h: V3): { i: number; room: number } {
  const open = VIEWS.map((view, i) => {
    const to = from(c, facing(s) + asideOf(c, view), STANDS.rolls.back * view.back, c.high + view.up)
    const u = see(h, to)
    // Where it stands level it stays as high as he is: from over him one sees a helmet.
    return u * apart(h, to) * (u < 1 ? 0.6 : 1) * (turnsRound(s, i) || goesOver(c, s, view) ? 0.4 : 1) * (c.level && Math.abs(view.up) > 0.6 ? 0.2 : 1)
  }), room = Math.max(...open)
  return { i: open.indexOf(room), room }
}

/** The lens goes after it softly. Where the eye had to come nearer it opened by twenty degrees within the same second, and two who watched were queasy (2026-12-31): now he is larger for a moment.
 * It closes faster: open for longer than it has to be, it has the next board beside the road in it. */
function lens(c: Cam, s: State, to: number, fast: number): number {
  const was = c.lens, dt = was ? (s.tick - was.tick) * DT : -1
  const [wide, v] = was && dt >= 0 && dt < 1.5 && c.cut !== s.tick ? follows(was.wide, was.v, to, fast, dt) : [to, 0]
  c.lens = { tick: s.tick, wide, v }
  return wide
}

function place(c: Cam, w: World, s: State, shape: number, calm: Calm): Eye {
  // It goes down with him where the ground takes his weight (ride/body.ts), and back up past it as his cheese does.
  const dips = calm || s.fall || s.ride.kind !== 'wheel' ? 0 : c.level ? -0.27 * ((s.ride.body?.dent ?? 0) + boarded(s, true)) : -0.15 * (s.ride.body?.dent ?? 0)
  let at = plus(plus(plus(stands(c), c.push), c.dodge), [0, dips, 0])
  if (c.out > 0.01) at = outside(at, s.ride.at, w.map.half, c.out)
  const t = s.tick * DT
  // It trembles by turning, a little all the time when he is very fast, and more on something rough.
  const { v, air, floor } = s.ride as Wheel
  const rough = s.fall || air ? 0 : clamp((Math.abs(v) - 8) / 10) * (0.24 + 0.3 * clamp(FLOOR[floor]?.shake ?? 0))
  const shake = calm ? 0 : Math.min(1, c.shake + rough) ** 2
  const [nods, turns, rolls] = [WAVES[0], WAVES[1], WAVES[2]].map(([a, b, p]) => shake * (Math.sin(t * a + p) * 0.6 + Math.sin(t * b + p * 2) * 0.4)) as [number, number, number]
  const nod = calm ? 0 : c.nod + nods * SHAKES.nod
  // He belongs a good way to the left: it looks past him on his right. Close to him it sees more to all sides.
  const far = Math.hypot(at[0] - c.at[0], at[2] - c.at[2]) || 1
  const f: V3 = [(c.at[0] - at[0]) / far, 0, (c.at[2] - at[2]) / far]
  const right: V3 = [-f[2], 0, f[0]]
  // From too near it opens until he is no larger than he should be, and from too far it closes; but not in a loop, nor when it looks at him who has fallen.
  const punch = calm ? 0 : 0.09 * c.rush, { topples } = c.much
  // Round a corner it comes along the stone, and not through it.
  const out = c.level && !s.fall && !s.hang && !s.held ? leaves(w, s, at) : null
  if (out) { const l = Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]) || 1; at = [out[0] + ((s.ride.at[0] - at[0]) / l) * OUT_, out[1], out[2] + ((s.ride.at[2] - at[2]) / l) * OUT_] }
  if (c.level && !s.fall && !s.hang && !s.held) return composed(c, s, at, shape, { punch, dips, nod, turn: turns * SHAKES.turn, roll: calm === true ? 0 : c.roll + rolls * SHAKES.roll })
  const open = fit(c.wide, shape), free = s.fall || s.rail || s.hang || s.held ? 1 : 0
  const sees = free ? Math.min(LENS.most, open + 0.3 * clamp((4.4 - far) / 3)) : widthFor({ at, aim: c.at, up: [0, 1, 0], wide: open }, s, leastOf(shape) * mix(1, 0.94, c.much.backs) * (1 - topples), mix(FRAME.most, 0.7, topples))
  const wide = lens(c, s, sees, free ? 9 : sees > (c.lens?.wide ?? 0) ? 3.6 : 14) + punch
  const half = Math.hypot(far, at[1] - c.at[1]) * Math.tan(wide / 2) * shape
  const aside = c.left * half * beside(shape)
  const on = mix(VIEW.ahead * clamp(far / c.back), 0.5, c.down)
  const past = (aside / far + turns * SHAKES.turn) * (far + on)
  const over = mix(c.stand.over + c.gaze + steep(c) * on, 0.45, c.down)
  const aim: V3 = [c.at[0] + right[0] * past + f[0] * on, c.at[1] + over + dips - c.drop * 1.9 - c.sky * 2.4 + nod * (far + on), c.at[2] + right[2] * past + f[2] * on]
  const most = c.level ? LEVEL_LEANS : LEANS, roll = calm === true ? 0 : clamp(c.roll + rolls * SHAKES.roll, -most, most) * (far / Math.hypot(far, at[1] - c.at[1]))
  return { at, aim, up: [right[0] * roll, 1, right[2] * roll], wide, near: 1, ...(c.level && { open: 1 - c.roof }), on: s.fall ? heart(s) : [s.ride.at[0], s.ride.at[1] + (c.level ? (topOfAll(s)[1] - s.ride.at[1]) / 2 : VIEW.heart), s.ride.at[2]] }
}

/** Where the lens stands level he has his place in the picture, and which way it looks is what comes of that (compose.ts). What shakes it turns it a little all the same. */
function composed(c: Cam, s: State, at: V3, shape: number, by: { punch: number; dips: number; nod: number; turn: number; roll: number }): Eye {
  const from: V3 = [at[0], at[1] - by.dips, at[2]], him = himOf(s, c.lag, c.stance), to = opensFor(from, him, c.stand.high! * (1 + CLOSER * (1 - c.level!.now.near)), shape)
  const wide = lens(c, s, to, to > (c.lens?.wide ?? 0) ? 7 : 5) + by.punch, { yaw, tilt } = composes(from, him, wide, shape, c.left * beside(shape)), a = yaw + by.turn, l = 10
  const aim: V3 = [at[0] + Math.cos(a) * l, at[1] + Math.tan(tilt + by.nod) * l, at[2] + Math.sin(a) * l], roll = clamp(by.roll, -LEVEL_LEANS, LEVEL_LEANS) / Math.cos(tilt)
  return { at, aim, up: [-Math.sin(a) * roll, 1, Math.cos(a) * roll], wide, near: 1, open: 1 - c.roof, softer: SHOULDER.softer * c.side.soft, on: [s.ride.at[0], s.ride.at[1] + (topOfAll(s)[1] - s.ride.at[1]) / 2, s.ride.at[2]] }
}

/** He has gone over the edge of the world: out there with him, or one would look at him through all that is on it. */
function outside(at: V3, him: V3, half: number, u: number): V3 {
  const k = Math.abs(him[0]) > Math.abs(him[2]) ? 0 : 2
  const way = Math.sign(him[k])
  const to: [number, number, number] = [...at]
  to[k] = way * Math.max(way * at[k], mix(way * at[k], half + 5, u))
  return to
}
