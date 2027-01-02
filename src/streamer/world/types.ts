import type { Writing } from './draw/reading'
import type { Crown } from './alp/flora/leaves'
import type { Flora, Sown } from './alp/flora/sown'
import type { Floor as WoodFloor } from './alp/places/wood/floor'
import type { Standing } from './alp/places/wood/sown'
import type { Threads } from './alp/places/wood/web'
import type { ComponentType, FC } from 'react'
import type { Out } from '../../ui/audio/synth'
import type { Frame, RGB, Sink, V3 } from '../deadwatch/ending/mesh'
import type { Pose } from '../roll/pose'
import type { Figure, Mien } from './cast/craft/figure'
import type { Gets } from './ride/onward'

// What the parts of the world tell each other. What stands still is in a World, built once from a MapDef. What changes
// while one plays is in a State: plain JSON, stepped 60 times a second, the same for the same seed and keys.
//
// Directions, in metres (the radius of the cheese): x east, y up, z south. A thing faces +x in its own frame and has z to
// its right, as everything in roll/props does. A heading `yaw` goes [cos yaw, 0, -sin yaw], which is the x of
// mesh.ts turned(at, yaw), and grows to the left.

export type { Frame, RGB, Sink, V3 }
/** x, y, z, w. */
export type Quat = readonly [number, number, number, number]
export type PlaceId = 'plate' | 'trail' | 'exit' | 'coast' | 'flips' | 'rally' | 'heap' | 'under' | 'ring'
/** Where somebody stands, and which way it looks. */
export interface Spot { at: V3; yaw: number }

// ---- what a map is made of

/** What one rolls on: how it grips, how it sounds, how it looks. */
export type Floor =
  | 'plate' | 'grass' | 'dirt' | 'sand' | 'mud' | 'road' | 'stone' | 'wood' | 'metal' | 'card' | 'paper' | 'cloth'
  | 'rubber' | 'ice' | 'glass'
  /** Sand the sea has just left, firm and fast; and what clouds are made of, soft and without a sound. */
  | 'wet' | 'cloud'
  /** Old snow, coarse and wet. By alp/places/rocks. */
  | 'snow'
export interface Paint { floor: Floor; tint?: RGB }

/** The tenth number of a Sink's corner: how the painter lights a surface. 6 to 8 are free, 10 to 19 are pale ones; from 50 on it keeps its colour where
/** The tenth number of a Sink's corner: how the painter lights a surface. The first five are the oldest, 6 to 9 are free, 10 to 19 are the pale ones; from 50 on it keeps its colour where
/** The tenth number of a Sink's corner: how the painter lights a surface. 9 is free, 10 to 19 are pale ones; from 50 on it keeps its colour where
 * the place is still a plan (draw/kept.ts). */
export const STUFF = {
  matt: 0, gloss: 1, cheese: 2, flat: 3, water: 4,
  grass: 20, dirt: 21, sand: 22, road: 23, stone: 24, wood: 25, card: 26, paper: 27, cloth: 28, metal: 29, glass: 30,
  studs: 31, leaves: 32, glow: 33, fur: 34,
  /** The storm that eats the world: nothing of it is ever eaten, and it does not pale. `cloudlit`: the same without light on it (its eyes). */
  cloud: 35, cloudlit: 36,
  /** Of the wastebasket: metal, but where Eye.open says so it is not in the picture between him and whoever looks. Its shadow stays. By roll/heap/cage.ts. */
  wire: 5,
  /** What a screen shows, wherever it stands: it has its own light, day and night, hardly pales with distance and throws no shadow. `pane`: the same as glass one sees through a
   * little. By isle/story, read by draw/. (37 to 39 are isle/cursor's.) */
  screen: 40, pane: 41,
  /** A shadow on what hangs over the picture (Look.over), and only there: it darkens what is there already. */
  shade: 9,
  /** A window with somebody behind it: as it is painted by day, and at night most of them have a light on. */
  window: 42,
  /** The checks that are under every picture, where the world has been cut out; and whatever is the arrow's own or lies in such a cut: it is painted as it is and
   * never cut away; the arrow itself is white in any light. By isle/cursor, read by draw/. */
  nothing: 37, cutting: 38, arrow: 39,
  /** Packing tape, a manila folder, crumpled paper, the rim of a sheet of card. */
  tape: 43, folder: 44, crumple: 45, edge: 46,
  /** The broad face of a torn sheet, even when cut into narrow triangles; and the stroke of a marker pen, which keeps in the blue of its paint how far across the stroke one is. */
  liner: 47, marker: 48, rubber: 49,
  /** A sheet of ice on the ground (hats/works/voice.ts), only for what moves: the length of the normal is how far from its edge one is, 0 to 1. */
  ice: 6,
  /** What somebody has written on something (signs/hand.ts), dark, and light: like `matt`, and the one that is to be read now has more light on its board (draw/reading.ts). */
  written: 7, chalked: 8,
} as const
type Stuffs = typeof STUFF
/** Two that have the same number: there must be none (2026-12-30: two builders each took 43, the merge was clean, and the ice was as white as paper). */
type Twins = { [K in keyof Stuffs]: { [J in Exclude<keyof Stuffs, K>]: Stuffs[J] extends Stuffs[K] ? J : never }[Exclude<keyof Stuffs, K>] }[keyof Stuffs]
const noTwins: [Twins] extends [never] ? true : Twins = true
void noTwins
/** The studs of the toy plate (STUFF.studs): metres from one to the next, each in the middle of its square, and how large. The painter draws them (draw/shade.ts), and whatever is set down there lies on them
 * (things/small/lying.ts): when they were made half as large in one of the two only, half of it hung in the air (2026-12-30). */
export const STUDS = { apart: 0.5, r: 0.15 } as const

/** So many boxes at most has the arrow in its hand at a time. */
export const MOST_CUTS = 8
/** A box of the world that the arrow has marked: upright, `half` along its x, up, and along its z, as `yaw` turns it. The painter turns it blue and cuts it out (draw/cuts.ts), and for
 * everybody who asks `World.solid` it is out (solid/cuts.ts). By isle/cursor. */
export interface Cut {
  id: string
  at: V3
  half: V3
  yaw: number
  /** How blue it is, 0 to 1. */
  blue: number
  /** The height of the ground in it: above that it is of blue glass. */
  floor: number
  /** Only what stands on the ground is in it: the ground stays. */
  thing?: boolean
  /** What was in it is not there; and with `moved` it is somewhere else: so far from there, and turned to the left about its middle. */
  gone?: boolean
  moved?: { by: V3; turn: number } | null
}

/** The light and the air of a place. */
export interface Weather {
  /** The sky overhead and at the horizon. */
  top: RGB
  low: RGB
  /** Towards the sun, and what it paints; `shade` is what lies in the shadow. */
  sun: V3
  glow: RGB
  shade: RGB
  /** Metres at which things begin to pale, and at which they are all haze. */
  haze: readonly [from: number, to: number]
  clouds: number
  rain: number
  /** How wet the ground and what lies open are, 0 to 1, where it does not rain any more. By places/exit. */
  wet?: number
  /** Towards the sun one sees, where that is not where the light comes from: one that sinks, or bounces. */
  disc?: V3
  /** How flat that sun is pressed, 0 to 1, and below 0 how long and thin. Written by games/flipLot, drawn in the style `sunset`. */
  flat?: number
}

/** The light of an hour of the day, for the whole map. By isle/story/hour.ts, read by draw/light.ts. */
export interface Hour {
  /** Which hour of the alp that is, 0 to 1 (alp/hours.ts): its sky, its clouds and its peaks go by it (draw/alp/). */
  at?: number
  light: Partial<Weather>
  /** How much of a place's own colours is left in it, 0 to 1: at noon all of it. A place that is `timeless` keeps its own light whatever the hour. */
  own: number
  /** So much of it holds even where the hour is always the same one, 0 to 1. By isle/finale: behind its window everything is grey. */
  over?: number
  /** How much of a night it is, 0 to 1: so much of State.night comes from the hour. */
  night: number
  /** What the film makes of it, over what the style says: how strong the sun is, how much light the film gets, how golden the foot of the sky is, how much dust hangs in the air. */
  mood?: { sun?: number; film?: number; gold?: number; dust?: number }
}

/**
 * Flat water that lies about after rain, all of it at one height, and shows what is over it. By places/exit, read by draw/pools.ts; one place of a map may have it. It is a
 * picture and no floor: what rolls through it is on the road.
 */
export interface Pools {
  /** The rectangle it lies in: its middle, which way it runs, and half of it along that and across. */
  at: V3
  yaw: number
  long: number
  wide: number
  /** How much there is at a point: from 0.5 on it is a pool, below that the ground is only wet, 0 is dry. */
  deep(x: number, z: number): number
  /** Rings that run over it now: where they began, how many seconds ago, and how strong, 0 to 1. The last ten. */
  rings?(s: State): readonly (readonly [x: number, z: number, age: number, power: number])[]
  /** What is seen in it and nowhere else: what stands there, made once, and what moves. It hides whatever is behind it, so eyes that are open go before those that are shut. */
  still?(sink: Sink): void
  live?(sink: Sink, s: State, shot: Shot, w: World): void
}

export interface Place {
  id: PlaceId | (string & {})
  /** Its name in the trash, as a file: it is what one reads on arriving. */
  file: string
  /** The middle and half the size of its rectangle. The builder blends its land into the island over the last 14 m.
   * One without a size is all that lies between the others (`ring`). */
  x: number
  z: number
  rx: number
  rz: number
  /** The land here, given the island's own height. */
  land?(x: number, z: number, y: number): number
  /** What the ground is here; null leaves the island's. `steep`: metres up for a metre along. */
  paint?(x: number, z: number, y: number, steep: number): Paint | null
  /** Whose colour the ground has here, where it is not the place's own: it is a grey plan as long as that one is. The Heap is made of the
   * others (places/heap). */
  layer?(x: number, z: number, y: number): PlaceId | null
  /** Roads of its own: the builder smooths them, digs them in and paints them. */
  roads?: readonly Road[]
  /** It is only between these heights (`under`). Left out: at every height. */
  y?: readonly [low: number, high: number]
  light?: Partial<Weather>
  /** What is different about its light just now: the sun of the lot hops off the sea. By places/flips, read by draw/light.ts. */
  now?(s: State): Partial<Weather> | null
  /** Its light is the same at every hour: the sunset at the lot, the storm that never left. `'day'`: at every hour of the day, and at night it is night there too: the morning at the beach. */
  timeless?: boolean | 'day'
  /** The sea before its shore, where that has a shape. */
  bay?: Bay
  /** Points of the land's grid (even numbers) that are not there: each is a hole of 4 by 4 m, and the land round it is no higher than `y`. */
  holes?: readonly (readonly [x: number, z: number, y: number])[]
  /** Puddles that mirror the world, and what of it is only in them. */
  pools?: Pools
  /** A wood with a floor and a light of its own, made on its land: draw/alp/grove/ paints it. By alp/places/wood. */
  grove?(w: World): Generator<void, Grove>
  /** The water that runs through it, made on its land. */
  runs?(land: Land): Generator<void, Stream>
  /** Sets everything down. A generator may `yield` between parts: the slicer goes on there in the next frame. */
  build(site: Site): void | Generator<void, void, void>
  /** What of it may come later than the rest: right after it, or on Big Cheese's own page while he is already rolling (places/first.ts). */
  more?(site: Site): void | Generator<void, void, void>
  /** What it lays over the picture, in HTML; and whether that covers all of it now, so that the world need not be drawn.
   * By places/heap, whose top is the climb of roll/. */
  Over?: ComponentType<{ s: State; w: World; shot: Shot; look: Look; sound?: () => Out | null; talking?: boolean }>
  covers?(s: State): boolean
  /** It takes the picture over while he is somewhere in it: another eye, another light, and he as he is there. By places/heap: the climb of roll/. */
  takes?(w: World, s: State, own: () => Eye, look: Look, wide: number, high: number): Take | null
  /** What is to be heard here, over the game's own wish. noise/ */
  hear?(s: State): Sounds | null
  /** The autopilot's hands where one needs others than on a road; null: not now. */
  leads?(s: State): Input | null
  /** Ponds of its own. Unlike those of the map, no road makes room for them. */
  waters?: readonly Water[]
  /** Only its ground is here yet: what stands on it is fetched later, and `grown` (land/build.ts) sets it down. */
  later?: boolean
  /** On the alp: what grows here, where it is to be something else than the land's own. alp/flora/sown.ts */
  flora?: readonly Sown[]
  /** On the alp: a crown of leaves that moves, worked out a little at a time. By alp/places/tree, drawn by draw/alp/crown.ts. */
  crown?(): Generator<void, Crown>
}
/** Of a place all that is known without what stands on it, and who lives there. */
export type Bare = Omit<Place, 'build' | 'more' | 'Over' | 'covers' | 'takes' | 'hear' | 'leads' | 'later'>

/** A piece of the sea with waves one can stand before: instead of the flat sea there. By places/coast (breakers.ts), drawn by draw/bay.ts; ride/water.ts lifts by it whoever swims there. */
export interface Bay {
  /** Where the flat sea is left out. Its net has to cover that, but for what lies under the land, and be level along the edge. */
  box: readonly [x0: number, z0: number, x1: number, z1: number]
  /** x and z of each point, and three points for each triangle: the farthest first, for one sees through the waves. */
  net(): { points: Float32Array; order: Uint16Array }
  /** GLSL, with `bayNow` and `time`: `float offShore(vec2 p)`, metres from the sand, and `vec2 rolled(vec2 p, float ground, out vec4 how)`, how high the water stands at p and how far it hangs over to the south. */
  shape: string
  numbers(s: State): readonly [number, number, number, number]
  /** How much higher than the sea it stands there now, for whoever swims. */
  lift(s: State, x: number, z: number): number
}

/** What a game or a place asks of the ears, all of it optional; from 0 to 1 where it is a number. Read by noise/ear.ts. */
export interface Sounds {
  /** Who plays. Left out, the style of the game says it; near a place the organ gets that place's instrument by itself. */
  band?: 'organ' | 'march' | 'surf' | 'radio' | 'beeps' | 'mouth' | 'thunk' | 'line' | 'alp' | 'none'
  /** `band: 'alp'`: how many of the twelve bells have rung. With each one more joins in. noise/alp/band.ts */
  bells?: number
  /** `band: 'alp'`: they play by themselves, slowly, all of them, whatever the wheel does: everybody is together. */
  plays?: boolean
  /** Silence is better: the music leaves within three seconds, and comes back when this is gone. */
  hush?: boolean
  /** Inside something, or under water. */
  dull?: number
  /** The rules stand still, and it is no pause: a title. The band plays on. */
  standing?: boolean
  /** The last lap, a hurry: the marching band runs out of breath. */
  rush?: number
  /** The radio's station is lost: the storm is near. */
  lost?: number
  /** What his mouth does, in the game in which it does everything (games/carGame/mouth.ts): the word one hears is the word one sees. */
  mouth?: { kind: string; tick: number; till: number; loud: number; many: number; gear?: number } | null
  /** `band: 'line'`: so many of its bars and voices, and when the newest came, the plug was pulled, the last chord was played (ticks, 0 for not). isle/lines */
  line?: { voice: 'exit' | 'trail'; got: number; of: number; came: number; off: number; won: number; seed: number }
  /** A cat purrs there: so loud, 0 to 1. By places/under, noise/always.ts. */
  purr?: { at: V3; much: number } | null
  /** Others who drive: the two nearest are heard. */
  motors?: readonly { id: string; motor: 'racer' | 'stunt' | 'family'; at: V3; v: number }[]
}

/**
 * A road, a track, a path: a line of points and a width. The builder rounds the line, finds its height, digs it into the land
 * and names a Way after it. Where it crosses water it becomes a bridge. Where it meets an earlier one it joins it, but passes 3 m
 * or more over or under it if its own heights say so: over it, it is a bridge.
 */
export interface Road {
  id: string
  /** [x, z] where it takes the land's height, [x, y, z] where it has its own. */
  points: readonly (readonly [number, number] | V3)[]
  wide: number
  /** Its width at each point, where it changes. */
  wides?: readonly number[]
  /** How far it leans over at each point, in degrees: its left side up. */
  banks?: readonly number[]
  loop?: boolean
  /** Where it forks, whoever does not steer goes this way (ride/pull.ts). */
  main?: boolean
  /** How much of that he feels at a point: 1 all of it. Left out, 1. Written by places/heap. */
  pull?(x: number, z: number): number
  /** Where it has slid away: its way goes on, but it is not dug into the land there. Written by places/heap. */
  gone?(x: number, z: number): boolean
  /** It has its colour while everything round it is still a grey plan: the road is what one has to read. Written by places/heap. */
  kept?: boolean
  paint?: Paint | ((x: number, z: number) => Paint)
  /** How much deeper its middle is than its edges (default 0.12). */
  dish?: number
  /** The steepest it may be, in degrees (default 12). */
  steep?: number
  /** What a bridge of it is made of: false for none, and then it is a ford. */
  bridge?: false
}

/** See Place.takes. `s`: the state as the painter shall have it. */
export interface Take { eye: Eye; look: Partial<Look>; s: State; /** It has sounds and music of its own: nothing else is heard. */ alone?: boolean; /** Everybody else in there. */ others?(sink: Sink): void; him(sink: Sink, shot: Shot): void }
export interface MapDef {
  id: string
  /** It lies in a square of twice this, round (0, 0). */
  half: number
  /** Metres between the points of its land (default 2). A long road's map takes 4 and lays the road as shapes of its own. */
  cell?: number
  land(x: number, z: number): number
  paint(x: number, z: number, y: number, steep: number): Paint
  /** The height of the water all round, or null where there is none. */
  sea: number | null
  /** The sea stops where the map does, and one sees it: straight as the edge of a table. Left out, it goes on to the horizon. */
  ends?: boolean
  /** Where it ends over nothing but air: how far a point is from there, in metres, and below 0 out beyond it. Whoever rides on a map that says so looks after himself (ride/onward.ts): with nothing but W held he stops at that edge and goes along whatever stands in his way, and S holds him on a slope. */
  edge?(x: number, z: number): number
  weather: Weather
  places: readonly Place[]
  /** Roads that belong to no place. Later ones join earlier ones, and those of the places come after these. */
  roads?: readonly Road[]
  /** Rivers and ponds that belong to no place. */
  waters?: readonly Water[]
  /** The id of the place that has the ground at a point, where the rectangles alone do not say it. */
  whose?(x: number, z: number): string | null
  /** What grows on the land and belongs to no place: it counts as the one without a size. */
  build?(site: Site): void | Generator<void, void, void>
  start: Spot
  /** These are built before the others, so that what can be knocked over there has the same number whether the others come with them or later. */
  first?: readonly string[]
  /** The eye behind him is as high as his own, keeps the horizon where it is, and looks for a clear view of him (ride/level.ts). Left out, it is low and looks up at him. */
  /** From these spots one sees everything that has a program of its own: the painter looks there, small and for nobody, while whoever plays is still inside (draw/paint.ts, `ahead`). */
  ahead?: readonly string[]
  level?: {
    /** How high the grass stands at a point, in metres: an eye that waits for somebody who has fallen waits over it. */
    grass(w: World, x: number, z: number): number
  }
  /** What he rides here is a whole wheel, a small round cheese in red wax with a tab to pull: with a piece missing one waits for it to stop each time that comes round (user, 2027-01-01). ride/state.ts `rounded` */
  round?: boolean
  /** So many of his hats lie on one another and no more: for the next one he lays the lowest down where that lay. And whoever rides along has his helmet to himself: they hang on his back meanwhile. Left out: as many as he has found, and
   * whoever rides along sits on top of them all. Read by ride/hats.ts. */
  wears?: number
  /** What grows where, in the style `alp`: the painter asks once, a little at a time. alp/flora/grows.ts */
  flora?(w: World): Generator<void, Flora, void>
  /** Says of the corners of a shape how they lie on it, along and across, a little at a time: only the alp wants to know (draw/alp/axes.ts). */
  lays?(d: Float32Array, n: number): Generator<void, Int16Array, void>
}

/** A thing made once and set down many times. Its foot is at the origin of its frame. */
export interface Prop {
  id: string
  draw(s: Sink): void
  /** The same from far away, in a tenth of the triangles. */
  far?(s: Sink): void
  /** True: solid as drawn. A function: plainer shapes to stand on and bump into. Left out, one goes through it. */
  solid?: true | ((s: Sink) => void)
  floor?: Floor
  /** Metres from which on it is drawn as `far`. Left out, its size decides (13 times that). */
  plain?: number
  /** Metres beyond which it is not drawn at all. Left out, its size decides. */
  seen?: number
  /** Between the two: from `plain` on it is drawn like this, and as `far` only beyond so many metres. */
  between?: { upto: number; draw(s: Sink): void }
  /** What grows on its `leaves` (draw/crown.ts) are needles. */
  needles?: boolean
  /** It hangs high up in a tree: for the light from above it is not there, or each had laid a black spot on whatever is under it. Read by draw/still.ts. */
  hangs?: true
  /** Where it would go out of his way it only gets thinner, and one still sees that it is there: wire. Read by draw/still.ts. */
  thins?: true
  /** He can steer to it, as Actor.lure: it goes from before him only where it hides him or is right before the lens, and beside him it stays. Read by draw/way.ts. */
  lures?: true
  /** Copies of different props with the same number here and the same name (Many.who) are one thing: whether it goes from before him is asked once, and all of it goes: a bell and its clapper. Read by draw/still.ts and film/covers.ts. */
  one?: number
  /** It hangs inside of something larger and is as good as that: the box of that, in its own frame, for whoever asks whether it goes. */
  within?: { mid: V3; half: V3 }
}
export interface Put {
  /** Above the land (default 0); with `abs`, the height itself. */
  y?: number
  abs?: boolean
  yaw?: number
  tilt?: readonly [pitch: number, roll: number]
  size?: number
  /** Multiplies its colours. */
  tint?: RGB
  /** Another place than its own: it is a grey plan as long as that one is. */
  of?: PlaceId
}
/** Shapes that are there once, in the axes of the map. `only` solid: a shape one bumps into and does not see. `airy`: the eye looks through it, and
 * need not make way for it: something narrow one goes under. What one sees of it is a Prop without `solid`, which goes thin before him. */
export interface Still { solid?: boolean | 'only'; airy?: boolean; floor?: Floor; seen?: number
  /** It is there only while this holds, and else somebody draws it who moves it. By places/heap, read by draw/paint.ts. */
  there?: (s: State) => boolean
  /** It lies flat on the ground: nobody would miss its shadow, and it is not drawn for one. By places/plate, read by draw/still.ts. */
  flat?: boolean }

/** With this a place sets its things down. */
export interface Site {
  /** The land at this point, as it is with every place's own shape in it. */
  land(x: number, z: number): number
  /** Metres to the edge of the nearest road, below 0 on it. */
  road(x: number, z: number): number
  /** One that takes longer than some milliseconds is a generator, and yields in between. */
  draw(shape: (s: Sink) => void | Generator<void, void, void>, how?: Still): void
  put(prop: Prop, x: number, z: number, how?: Put): Frame
  loose(kind: LooseKind, x: number, z: number, how?: Put): void
  actor<S>(a: Actor<S>): void
  rail(r: Rail): void
  air(a: Air): void
  water(w: Water): void
  hat(h: HatSpot): void
  /** Somebody may want to go there: ride/lure.ts. */
  lure(l: Lure): void
  lens(l: Lens): void
  /** A point with a name: to start at, to be put back at, to photograph from. */
  spot(name: string, x: number, z: number, yaw: number, y?: number): void
  /** A line the autopilot and the ducks can follow. */
  way(w: Way): void
  /** The place's own dice: the same every time it is built. */
  dice(): number
}

/** A thing that can be knocked about: a cone, a pin, a cardboard box. Its middle is at the origin of its frame. */
export interface LooseKind {
  id: string
  draw(s: Sink): void
  /** The same from far away, in a tenth of the triangles. Written by signs/, read by draw/still.ts. */
  far?(s: Sink): void
  shape: 'ball' | 'post' | 'box'
  /** A post that ends in a point: it does not stand on that. ride/loose.ts */
  pointed?: boolean
  /** As Prop.hangs: an apple. */
  hangs?: true
  /** Half of each side; a ball reads the first. */
  half: V3
  /** The cheese with him on it weighs 1, a car 4. */
  mass: number
  bounce: number
  /** How much the air slows it, a second for each m/s. Left out, its size and its mass say. ride/loose.ts */
  drag?: number
  noise: string
  /** Seconds after which it stands where it stood, once nobody looks. 0: never. */
  back: number
  /** Metres beyond which it is not drawn, and from which on it is drawn as `far`. Left out, its size decides. */
  seen?: number
  plain?: number
}

/** A line one is led along once one is on it: a slide, a loop, a pipe, a wire, a cannon. */
export interface Rail {
  id: string
  kind: 'slide' | 'loop' | 'tube' | 'wire' | 'lift' | 'cannon'
  points: readonly V3[]
  /** Which way is up at each point, where it is not straight up. */
  ups?: readonly V3[]
  /** How near to its beginning one has to come, and how fast at least. */
  reach: number
  speed?: number
  /** The speed it carries one at. Left out, one rolls as on a slope. */
  push?: number
  /** How hard it is to keep the balance on it: 0 not at all, 1 a tightrope. */
  keen?: number
  /** A and D take him so many metres to either side of it (0: he stays in its middle). */
  wide?: number
  /** One can get on at its end too. */
  both?: boolean
  /** What he rolls on there. Left out: a wire, a tube, a lift and a cannon are metal, whatever else carries him is smooth as a road. */
  floor?: Floor
}

/** Something one may want to go to: whoever points at it roughly and holds nothing but W comes to it. Every hat, whoever waits for a lift, every gift, the beginning of every rail and both ends
 * of a narrow way (`Way.pull`) are ones by themselves; an actor says it with `lure`. */
export interface Lure {
  id: string
  /** Its foot; null while there is nothing to go to. */
  at: V3 | ((s: State, w: World) => V3 | null)
  /** The way one has to come in, where that matters. */
  way?: number
  /** From so many metres on it draws (26), and so near he has it (1.6). */
  far?: number
  hits?: number
  /** A gate: only for whoever has turned to it himself; and where a wall is in between, the road leads him on and he turns in where it opens. */
  gate?: boolean
}

/** Moving air in a box: a gust, a fan, a storm. */
export interface Air {
  id: string
  at: V3
  half: V3
  /** Metres a second at `t` seconds, at a point in the box: a front that comes is seen in the grass before it is felt. */
  blow(t: number, seed: number, p: V3): V3
}
/** A river or a pond. The sea is the map's own. */
export interface Water {
  id: string
  y: number
  /** One that goes downhill: how high it stands at each point; `y` is then only somewhere in the middle of that. By alp/stream.ts, read by ride/water.ts and land/build.ts. */
  at?(x: number, z: number): number
  /** It runs over somebody's head: whoever is lower than this is not in it. By alp/stream.ts, read by ride/water.ts. */
  above?: number
  /** It has a painter of its own (Place.runs), and ground.ts leaves it alone. */
  own?: boolean
  inside(x: number, z: number): boolean
  flow?(x: number, z: number): readonly [number, number]
  /** Where to look for it: x and z from, x and z to. Left out: its place's rectangle. */
  box?: readonly [x0: number, z0: number, x1: number, z1: number]
}
/** Water that runs downhill, as it is painted: made once, by alp/places/brook/water.ts, read by draw/alp/brook.ts. */
export interface Stream {
  /** From above, a point every `cell` metres, `wide` by `high` of them, the first at (x, z). `runs`: which way it goes in x and z (128 is not at all, 16 a metre a second), how much foam there is, how restless it is.
   * `lies`: how its skin slopes for the stones and steps under it (128 level, 106 one for one), how deep it is (42 a metre), how near its edge (255 is the edge). */
  map: { x: number; z: number; cell: number; wide: number; high: number; runs: Uint8Array; lies: Uint8Array }
  /** The same rectangle more coarsely, and wider than the water: how high that stands beside each point, how far up it wets what stands there in metres, how lively it is, and one that says nothing. */
  wets: { wide: number; high: number; data: Float32Array }
  /** Its skin in pieces, for each corner x, y, z, how the net slopes there in x and z, and how white it is for the step it goes down; and a plainer list of the same corners for far away. */
  nets: readonly { low: V3; high: V3; points: Float32Array; near: Uint16Array; far: Uint16Array }[]
  /** Water in a channel, that no picture from above knows: for each corner x, y, z, its slope and how restless it is as in a net, which way it goes in x and z, how much foam. */
  races: { points: Float32Array; order: Uint16Array }
  leaps: readonly Leap[]
  /** Drops that fly, each on its own way over and over again: from where, how long; how fast, where in its time it is; how large, how much one time differs from the next, and two that say nothing. */
  drops: Float32Array
  /** Spray that hangs in the air and rises, softly: the same twelve numbers, the last but one how thick, the last how much of a rainbow is in it. */
  mists: Float32Array
}
/** What the painter of the wood wants of it (alp/places/wood, draw/alp/grove/). */
export interface Grove { floor: WoodFloor; standing: Standing; web: Threads; /** Four numbers for each ant, and the ground under their hill as a plane. */ ants: Float32Array; hill: readonly [number, number, number] }
/** A sheet of water in the air: the edge it leaves from left to right, how fast it goes there, how far it falls; how torn it is, how far the wind takes it, 0 to 1. */
export interface Leap { edge: readonly V3[]; v: V3; falls: number; torn: number; sways: number; thick: number }
/** `pull`: so many metres wide, and whoever does not steer is led along it, as on a road (ride/pull.ts). */
export interface Way { id: string; points: readonly V3[]; speed?: number; loop?: boolean; pull?: number }

/** What a hat can know of him: metres a second, how he leans, how far the wheel has turned, and 1 to 0 after a thunk or a squeak. */
export interface HatMove { speed?: number; lean?: number; turn?: number; thunk?: number; squeak?: number; /** The uppermost at work, 0 to 1 (State.top). */ works?: number; /** How far whoever lives in it looks to his left, in radians (places/flips/balcony.ts). */ look?: number;
  /** How the next one leans against it, ahead and to the right, in radians: whatever is soft bends with it. Written by hero/hats.ts, read by hats/millinery.ts. */ bend?: readonly [ahead: number, right: number];
  /** Which way is up, as the hat sees it: for water. Written by hero/hats.ts. */ up?: V3
  /** Its paints so many times as bright: what is more than white is a light of its own (draw/toys.ts). Written by isle/finds.ts. */ blaze?: number
  /** What has become of it, whatever that is: how bald the clock is, how far the cone is open. And how hard he has just come down, how wet he is, and how dark it is, each 0 to 1. By alp/hats/live.ts */
  own?: number; lands?: number; wet?: number; dark?: number
  /** Another one sits on it: a stalk bends aside. Written by hero/hats.ts. */ under?: boolean }
export interface Hat {
  id: string
  /** In its own frame: the origin sits on the head, y up, facing +x. `t` in seconds; a number for `move` is his speed. */
  draw(s: Sink, t?: number, move?: number | HatMove): void
  /** How much higher the next one sits, and what it weighs (1 is a cone). */
  tall: number
  weight: number
  /** How much it gives when he lands: 0 iron, 1 wool. */
  soft?: number
  /** What it knows of him besides (HatMove `own`): the hats of the alp remember what has become of them. By alp/hats/, asked by hero/hats.ts. */
  knows?(s: State): HatMove
  /** How far it is open from below, and what its top is like: so many metres up from its rim, or down from its top, it is so wide. What is hollow comes down over what fits into it (hero/hats.ts `sinks`). By alp/hats/ */
  hollow?: Profile
  crown?: Profile
  /** It is a ring: whoever sits in it sits on what lies under it. By alp/hats/, asked by hero/hats.ts. */
  ring?: true
  /** The next one on it is turned by so many degrees to his left: the feather of the felt lay across the face of whoever looks out of the snail's house. By alp/hats/, asked by hero/hats.ts. */
  turns?: number
  /** It sits askew on his helmet, by so many degrees: below 0 over his left ear. By alp/hats/, asked by hero/hats.ts. */
  cocks?: number
}
/** Metres up or down, and half the width there; from the rim or the top on. */
export type Profile = readonly (readonly [far: number, r: number])[]
/** `on`: it sits on that actor and goes where it goes, `at` measured in the frame of its first body. */
export interface HatSpot {
  hat: string
  at: V3
  on?: string
  /** It is a prize: it lies nowhere, and nobody can pick it up. Written by isle/finds.ts, read by ride/hats.ts. */
  given?: boolean
  /** It lies on top of something he has to climb: only standing up there does he get it, not from below and not in flight. Written by
   * isle/finds.ts, read by ride/hats.ts. */
  climb?: boolean
  /** One more of a kind that has its own place somewhere else: whichever of the two he takes, he has it. */
  also?: boolean
  /** Whose it is: the place that set it down. The builder writes it. */
  place?: string
}

/** A box in which a place lends its own eye: at once, or after `idle` seconds without a key. ride/lent.ts goes over and back in `blend`
 * seconds. Null: not now. `shape`: how much wider than high the picture is. `clear`: only while nothing stands between it and him;
 * where something does, his own eye is there at once. `own`: what he sees without it, for a place that only turns his head. */
export interface Lens { id: string; at: V3; half: V3; eye(s: State, shape: number, own: Eye): Eye | null; idle?: number; blend: number; clear?: boolean }

/** Somebody or something with a will of its own: a duck in a car, an ox, a lift. It sleeps while he is far away. */
export interface Actor<S = unknown> {
  id: string
  at: V3
  /** It wakes within so many metres (default 120), and is drawn within so many (default the same). */
  wakes?: number
  seen?: number
  /** What it draws comes all at once, and just when it is heard: near him it is drawn anew at least every second tick (land/kept.ts). */
  sudden?: boolean
  /** It is never left out of the picture, however large it is and whatever it covers: it is what one looks at just then. By alp/bells.ts, read by land/stage.ts */
  stays?: boolean
  /** From one picture to the next it is somewhere else, and nobody can foresee where: it is drawn anew in every one (land/stage.ts). By isle/cursor. */
  roams?: boolean
  /** How it begins: plain JSON. */
  begin(dice: () => number): S
  step(me: S, s: State, w: World): void
  /** One sees it up to 60 m farther than `seen`, and there it may be asleep while the clock goes on: whatever grows or flies by the clock has to come to an end here too. */
  draw(me: S, sink: Sink, s: State, shot: Shot, w: World): void
  /** What one can bump into and stand on, now. */
  body?(me: S): readonly Body[]
  /** What the eye cannot look through and never drives into, although it moves: a wagon with a tower on it. Nobody bumps into these. Written by
   * places/exit, read by ride/sight.ts. */
  hides?(me: S): readonly Body[]
  /** He ran into body number `i` this tick, at `hard` metres a second. */
  hit?(me: S, i: number, hard: number, s: State, w: World): void
  /** The light that falls on it from above now, in a cone (draw/cones.ts): over what can be picked up, and under the masts of the stunt lot. By isle/finds.ts, read by draw/light.ts and draw/puffs.ts. */
  lights?(me: S, s: State): readonly Cone[]
  /** Flames that light whatever is round them, now: only on the alp (draw/alp/lamps.ts). By alp/lanterns.ts. */
  lamps?(me: S, s: State): readonly Lamp[]
  /** The light it throws over the ground now, as headlights do. By places/exit, read by draw/light.ts. */
  shines?(me: S, s: State): readonly Beam[]
  /** Very many of one thing that move, for each 12 numbers of a frame, sized: the painter draws them as copies. */
  copies?(me: S): readonly Many[]
  /** Very many of one figure of the workshop (cast/craft) that move: the painter takes their bones as they are, and no corner of them goes through the sink. By places/coast, read by draw/troupe.ts. */
  herds?(me: S): readonly Herd[]
  /** He squeaked or honked within `hears` metres (default 25) of where it is now: of `where`, or else of the nearest of its bodies, or else of `at`. */
  heard?(me: S, s: State, w: World): void
  hears?: number
  /** Where whoever falls on it would sit, now: in its arms, on its lap. Null: not now. By isle/lift.ts, read by isle/meets/. */
  lap?(me: S): V3 | null
  /** It drives on a road: a red light stops it. */
  traffic?: true
  /** One wants to get at it: whoever runs against it with W held stands before it and looks, and does not go round it (ride/onward.ts). */
  stops?: true
  /** Somebody may want to come to it, there: ride/lure.ts turns the wheel. Null: not now. */
  lure?(me: S, s: State, w: World): V3 | null
  /** What it thinks of now, in a bubble: of all of them one at a time has one (isle/word.ts). Null: nothing. By isle/lift.ts, places/plate/green.ts and places/trail/tower.ts. */
  thinks?(me: S, s: State, shot: Shot, w: World): Thought | null
  /** Where it is now, for whoever goes about without a body. By places/exit, read by ride/cast.ts. */
  where?(me: S, w: World): V3
}
/** `at`: the point over his head to which his bubble leads; `much` how far it has popped up, 0 to 1; `first`: he has just got on, and that is what one wants to know now. */
export interface Thought { who: string; at: V3; much: number; first?: boolean }
export interface Body {
  shape: 'box' | 'post' | 'ball'
  /** Its middle and axes, and half of each side along them. */
  f: Frame
  half: V3
  floor: Floor
  /** How it moves, and how fast it turns to the left (radians a second): whoever stands on it is carried along. */
  v?: V3
  turn?: number
  /** What it weighs, if it gives way to a car as a car does (ride/cars.ts `mass`): left out, it is as heavy as he is or does not give at all. */
  mass?: number
  /** How much of a fall it gives back: 0 a wall, 1 all of it, more is a canvas in Flip Lot. */
  bounce?: number
  /** A rope: whoever runs into it, however fast, is thrown back and stays on. By places/trail/low.ts, read by ride/walls.ts. */
  gives?: boolean
}

// ---- the map, built

/** Still triangles that lie in one square of the map. Of its `n` corners there is only what the card is given (draw/gpu.ts `pack`): as a Sink writes them they had been in memory twice over. Where they lie says `cornersOf`
 * (land/blocks.ts). `says`: what is written on them. */
export interface Block { place: number; low: V3; high: V3; n: number; packed: Uint8Array; says: readonly Writing[]; seen: number; there?: Still['there']; flat?: boolean }
/** One prop and every copy of it: for each 12 numbers of a frame (o, x, y, z, already sized) and 3 of its tint. */
export interface Copies { prop: Prop; place: Uint8Array; at: Float32Array; n: number }
/**
 * The land as a grid of heights: `side` by `side` points, `cell` metres apart, the first at (-half, -half), row by row along x.
 * A square is cut from its corner (i, j) to (i + 1, j + 1). A height that is NaN is a hole. `floor` counts as solid/floors.ts does.
 */
export interface Land {
  half: number
  side: number
  cell: number
  y: Float32Array
  floor: Uint8Array
  tint: Float32Array
  /** Its number in MapDef.places, 255 for none. */
  place: Uint8Array
  /** Metres to the edge of the nearest road, below 0 on it, at most 24: taken between the points it gives a clean edge. By land/build.ts. */
  road?: Float32Array
  /** Where a later road joins earlier ones: metres to the edge of those, below 0 on them, 24 where nothing joins. Between two floors of roads the edge runs where it is 0. By land/roads.ts. */
  seam?: Float32Array
  /** 1 where a road lies that has its colour before the rest (Road.kept). By land/roads.ts. */
  kept?: Uint8Array
}

export interface World {
  map: MapDef
  land: Land
  solid: Solid
  blocks: readonly Block[]
  copies: readonly Copies[]
  loose: readonly { kind: LooseKind; at: V3; q: Quat }[]
  /** Another one as soon as anything loose stands in another order: a run knows what he has knocked over by its number (`State.of`, saved.ts). */
  mark?: number
  actors: readonly Actor[]
  rails: readonly Rail[]
  airs: readonly Air[]
  waters: readonly Water[]
  hats: readonly HatSpot[]
  lures?: readonly Lure[]
  lenses: readonly Lens[]
  spots: Readonly<Record<string, Spot>>
  ways: Readonly<Record<string, Way>>
}

/** `stuff`: what it is made of (STUFF, alp/stuff.ts), where it is something that was built; the land has none. For noise/. */
export interface Ground { y: number; n: V3; floor: Floor; stuff?: number }
export interface Contact {
  at: V3
  n: V3
  deep: number
  floor: Floor
  /** Of something steeper than 53 degrees, seen from above: the level way out of it, how far it is, and from where to where it goes up there. `back`: from behind, so whoever
   * touches it is inside of what it belongs to. solid/near.ts */
  wall?: { n: readonly [number, number]; far: number; low: number; high: number; back: boolean }
}
/** What one can stand on and bump into, land and shapes alike. */
export interface Solid {
  /** The highest ground at (x, z) that is not above `from`; null over nothing. */
  under(x: number, from: number, z: number): Ground | null
  /** Where a ball sinks into something, and how deep. */
  touch(at: V3, r: number): readonly Contact[]
  /** The first thing between two points. `into`: only what one goes into from outside, by its painted side; whoever is in something gets out.
   * `eye`: not what is airy. */
  ray(a: V3, b: V3, into?: boolean, eye?: boolean): Contact | null
  /** What a wheel rolls over: the ground, cut by the upright plane through `at` along [fx, 0, fz]. Job `ride` writes it. */
  cut(at: V3, fx: number, fz: number, reach: number, high: number): readonly Piece[]
  /** What of it is not there now, or somewhere else: State.cuts. The engine says it once a tick (solid/cuts.ts). */
  heed?(cuts: readonly Cut[] | undefined): void
}
/** A straight piece of ground on such a cut: from `d0` to `d1` metres along, and how high it lies at both. */
export interface Piece { d0: number; y0: number; d1: number; y1: number; floor: Floor }

// ---- the state

export interface Input { drive?: number; lean?: number; jump?: boolean; squeak?: boolean }

export interface Wheel {
  kind: 'wheel'
  /** Its lowest point. */
  at: V3
  yaw: number
  /** Along the way it faces, sideways to the right, and up. */
  v: number
  side: number
  vy: number
  /** How far it has turned, in radians: the missing wedge is at the bottom at every whole turn. */
  turn: number
  /** To the right, and how fast. */
  lean: number
  leanV: number
  /** The way up of the ground it is on. */
  up: V3
  floor: Floor
  /** Ticks in the air, 0 on the ground. */
  air: number
  /** 0 upright, 1 flat down and ready to jump. */
  crouch: number
  radius: number
  /** How much snow sticks to it, 0 to 1: it is no larger for it. By alp/places/rocks/roll.ts; where it lies says hero/snowed.ts. */
  snow?: number
  /** From 0 to 1: how near he is to going over. */
  danger: number
  // From here on written by ride/wheel.ts, and there to be read.
  /** Where his weight is: -1 all the way to the left, 1 to the right. It follows the keys a moment later. */
  shift: number
  /** How far it is in the water: 1 is afloat. */
  wet: number
  /** Which side of it has nothing under it, on a narrow way: from -1, the left one, to 1, the right one; 0 none. */
  lip: number
  /** Space is let go and waits for the thunk: seconds left, and how far he had crouched. */
  wait: { left: number; crouch: number } | null
  /** Ticks in which nobody goes over: just landed, just bumped, just back up. */
  help: number
  /** The tick at which he got into trouble, 0 for not in any. */
  trouble: number
  /** Ticks he has pushed and not come away from `rub`: to have rolled up and back down again does not count. `won`: metres since then, the way he pushes. */
  stuck: number
  rub?: readonly [x: number, z: number]
  /** Since when he has got nowhere with W held, and round which point: also if he does something by himself in between (ride/wheel.ts, inVain). */
  vain?: { at: V3; since: number }
  /** Since when he has been within a few paces, and how often he has run into something meanwhile; when last (ride/wheel.ts, pent). */
  pent?: { at: V3; since: number; bumps: number; last: number }
  /** When he last gave up standing before something that does not open (ride/onward.ts). */
  gaveUp?: number
  won?: number
  /** In a corner with nothing but W: where, for how many ticks, when he bumped into something last, and which way he turns out of it. ride/pen.ts */
  pen?: { at: readonly [x: number, z: number]; ticks: number; bump: number; to?: number }
  /** What he does by himself so that W always leads on, and never back; the tick at which he last ran into something that is in his way; for how many ticks he has pushed and hardly moved; when he looked down from the edge last; and how much too fast he comes to it, 0 to 1. ride/onward.ts */
  gets?: Gets
  met?: number
  /** And that was something he wants to get at, and does not go round (Actor.stops). */
  stop?: number
  pushed?: number
  /** Where he has been, step by step; and the last corner he was in, how often in a row it was that one, which way he was going then, and which ways he has tried in vain to leap down from there. */
  trail?: V3[]
  cornered?: { at: V3; n: number; way?: number; not?: number[] }
  peered?: number
  /** The last tick at which a hand has steered him. */
  steered?: number
  hurries?: number
  /** W or S as it was a tick ago: whoever goes back and forth by himself is not stuck. */
  drove?: number
  /** The wall that moved it last, and when: another one opposite, right after, and it is between the two. */
  shove?: { n: readonly [number, number]; tick: number }
  /** A wall turns it along itself: radians a second to the right, soon gone. */
  nudge: number
  /** In his swimming ring at the foot of a cliff: how long he has pushed; and then, thrown up, over which height he goes inland, and how fast. */
  cliff?: { pushed: number; over: number | null; fast?: number; /** Ticks since he was last in the water. */ dry?: number
    /** Into a boat: how fast along x and z, and which way he will face there. */
    onto?: { by: readonly [number, number]; yaw: number } }
  /** How far the log is rolling under him, in deep water and without a ring: 0 to 1. ride/wheel.ts */
  log?: number
  /** Hands off in the water: the way to the nearest beach, east and south. */
  home?: readonly [number, number] | null
  /** How fast he was steered in this tick, radians a second to the right: by the hand and by what it was pointed at. ride/steer.ts */
  steers?: number
  /** The tick at which he was last steered on purpose; and the same until a road has him again: so long he goes the way he was given. ride/lure.ts */
  meant?: number
  own?: number
  /** How far off the road's way he looked as the hand came down, in radians. */
  asked?: number
  /** What he is pointed at, when that was looked at last, and whether one gets there; and where he comes back to the road he was drawn off. */
  to?: { id: string; tick: number; open: boolean; /** What it costs him, in metres. */ cost?: number; /** The hand has turned him to it, from that side; and since when he looks in. */ by?: -1 | 0 | 1; in?: number }
  /** The gate he has turned to and cannot reach in a straight line; `open` once he can. */
  wish?: { id: string; at: V3; way: number; tick: number; open?: boolean }
  back?: V3
  /** Where the road he is on leads, a little farther on, as long as he does not steer: back to there if something throws him off it. ride/lure.ts */
  onward?: V3
  /** Nobody has bitten the wedge out of it yet: it does not thunk, unless it has a tab. */
  whole?: boolean
  /** It is whole and in wax, and the tab of its strip stands off and slaps the ground once a turn: that counts as the thunk does (MapDef.round; ride/leap.ts `beats`). */
  tab?: boolean
  /** In the air: how the thing he left was driving, along x and z. He goes on with it until he lands. ride/wheel.ts */
  carried?: [number, number] | null
  /** Space came up in the air: when, and how far he had crouched. Just before he touches the ground it still counts. */
  late?: { tick: number; crouch: number } | null
  /** Wherever he comes down now it is soft: shot out of a cannon, thrown by somebody. */
  soft?: boolean
  /** The swimming ring round it, 0 to 1 blown up. ride/water.ts */
  ring?: number
  /** What his body does on top of it, for whoever draws him; left out in a run from before 2026-12-30. ride/body.ts */
  body?: Poise
  /** It wants to be kicked round (games/bigCheese/whirl.ts): turned so far about its own height, only for the eye. */
  itch?: number
  /** A blink: for so many more ticks time passes this much slower for him and his cheese, and for nobody else. ride/body.ts */
  blink?: { left: number; rate: number } | null
  /** How deep in trouble he has been this time, 0 to 1 as `danger`; and below 0, once he is on his way back up from there. */
  brink?: number
  /** The deepest he has leant in this bend, as a part of the edge: standing up out of it pushes him on. */
  deep?: number
  /** He pulled himself up out of it with the other key, and did not only let go. */
  stood?: boolean
  /** Ticks in which W pushes harder: he has just fallen, and wants to be on his way. */
  eager?: number
  /** It slips over the ground, 0 to 1: he brakes, or a bend is too much for it. For fx/ and noise/. */
  skid?: number
  /** One good move after another, 1 to 4: how many, and the tick of the last; left out, none. The more of them, the better it rolls. ride/flow.ts */
  flow?: { n: number; tick: number }
  /** In the air he kicks the cheese round under him: how far round it is, 0 to 1; and how often he has done it in this jump. ride/twirl.ts */
  /** Ticks for which he still rolls faster than he can: a new wheel. Written by places/rally/pit.ts, counted by ride/wheel.ts. */
  hot?: number
  /** Which toy draws him in: `was` won the last tick, `id` offers him the shortest way so far in this one. `into`: the one he has just got into, and until when no other may have him. Written by isle/mouth.ts. */
  drawn?: { tick: number; id: string; cost: number; was: string; into?: string; till?: number; /** The hand has turned him to it, from that side; and since when he looks in. */ brought?: { id: string; hand: -1 | 0 | 1; in?: number } }
  twirl?: number | null
  twirls?: number
  /** The tick at which he went over an edge and could have held on by his paws, whether he did or not. ride/hang.ts */
  passed?: number
  /** The tick at which he fell last: soon after that a fall is over sooner. */
  fell?: number
  /** His own jump: quicker down than up, and light at the top. Whatever else throws him flies as it always did. ride/leap.ts */
  leapt?: boolean
}

/** What he does with himself on top of the cheese: springs that answer a key in the very next tick, long before the cheese does. All of it is 0 when he
 * just stands there. Written by ride/body.ts, drawn by hero/. */
export interface Poise {
  /** His weight thrown to the right, -1 to the left: hips and chest go there; head, arms and tail go against it. Up to 1.3 at the moment he throws himself. */
  over: number
  overV: number
  /** Thrown forward, below 0 sat back: getting going, braking, a bump. */
  fore: number
  foreV: number
  /** Pressed together by a landing or before a jump, 1 all the way; below 0 drawn out long. */
  squash: number
  squashV: number
  /** The cheese itself: as flat as it gets from a hard landing at 1, and below 0 it springs back past round. */
  dent: number
  dentV: number
  /** Ticks it still stays as flat as `deep` says, before it comes back up. */
  flat?: number
  deep?: number
  /** Just saved, it snaps upright and past it: what that adds to its lean for whoever looks (`leanOf`), how fast, and for how many more ticks. */
  back?: number
  backV?: number
  snaps?: number
  /** 1 and slowly down to 0: something has just gone wonderfully well. */
  glee: number
  /** He looks at you, 0 to 1. Seconds for which he still does, before that how many until his head follows his eyes; and how many until the next time, and which one that is. By ride/regard.ts. */
  look: number
  looks: number
  soon?: number
  next: number
  nth?: number
  /** Seconds this look has lasted, and whether nothing but the time had made him look. */
  since?: number
  idle?: boolean
  /** Ticks he has stood there with nobody at the keys. */
  still?: number
  /** Which idea comes to him first where he stands now: each stop it goes on by one to three, so it is never the one from the last time. By ride/regard.ts, read by hero/bored.ts. */
  idea?: number
  /** What goes on in his head while he rides; only on the alp. By ride/mind.ts, drawn by hero/mind.ts. */
  mind?: Mind
  /** Metres the ground has thrown him up, cheese and all, for whoever looks: the ride goes on below him as if nothing had been. By places/flips/quake.ts, drawn by land/stage.ts, and only in the tick it is from. */
  hop?: { up: number; tick: number }
}

/** The road before him; that he has just about saved it, and the breath he lets out when that happens all the time; the great laugh, and the small one of whoever is down again; and the small things in between: how it runs, somebody he sees, the peaks, the sun on his nose, a tune, the wind, the hill, whoever sits on him, you. */
export type Muse = 'road' | 'grins' | 'sighs' | 'laughs' | 'glad' | 'whee' | 'sees' | 'far' | 'basks' | 'hums' | 'wind' | 'huffs' | 'rider' | 'you'
export interface Mind {
  is: Muse
  /** Ticks it has lasted, and how many it does. */
  at: number
  lasts: number
  /** The how manieth thought that is, and what the last three were that were not the road, the latest first: no two are quite the same. */
  nth: number
  was: Muse[]
  /** Whom he looks after: the name in `State.cast`. */
  who?: string
  /** How far over he is, 1 where it goes over by itself, to the right or below 0 to the left, and the key counts before the cheese has moved: his eyes have it at once. `head` has it an eighth of a second later, by way of `mid`. */
  over: number
  mid: number
  head: number
  /** The farthest he has been over since he was last upright; ticks he has been off the ground, and below 0, in the one tick in which he is asked about his landing, how many it were; and ticks since he grinned last. */
  most: number
  air: number
  since: number
}

export type CarModel = 'wagon' | 'card' | 'racer' | 'stunt' | 'family'
export interface Car {
  kind: 'car'
  model: CarModel
  /** The middle of its four wheels, on the ground. */
  at: V3
  yaw: number
  /** The body on its springs: nose up, and over to the right. */
  pitch: number
  roll: number
  v: number
  side: number
  vy: number
  /** Turning in the air: about its x, y and z. */
  spin: V3
  /** Front left, front right, back left, back right: how far each spring is pressed, 0 to 1, and how far it has turned. */
  wheels: { press: number; turn: number }[]
  steer: number
  floor: Floor
  air: number
  crouch: number
  // From here on written by ride/car.ts, for whoever draws it and makes its noise.
  /** Seconds it has been sliding round this bend, below 0 to the left; and the seconds of push it has got from one. */
  drift: number
  push: number
  /** Its wheels spin and it does not get on, 0 to 1: on ice, or against something that does not give. */
  slip?: number
  /** Ticks it has lain on its roof or its side, or hung on an edge. */
  over: number
  /** How long W or S, A or D have been down, in ticks, below 0 for S and A. One that was down when it left the ground steers on, and does not flip it. */
  held: [drive: number, lean: number]
  /** How far it has flipped and spun since it left the ground, in radians: back over and to the left count up. */
  trick: [flip: number, twirl: number]
  /** The ox's: at 0 he stands still and looks at you. */
  breath: number
  /** The ox in front of the wagon: how far the pole has turned to the left, how much higher than the wagon he stands on it, and his nose up. Null: a game has its own. ride/ox.ts */
  ox?: { turn: number; high: number; nod: number } | null
  /** How bent it is from the last knock, 0 to 1, and it springs back. Cardboard bends most. */
  dent: number
  /** 0 whole, 1 all over the place (the bug landingExplodes). */
  burst: number
  /** Where each wheel rolls that has come off (the bug wheelsOff). Empty: they are on. */
  lost: Tumbler[]
  /** What its bugs remember. */
  bug: Record<string, number>
  /** Somebody else draws it (the arrow of MOUSE GAME deletes it piece by piece): only he is drawn, so much higher and tilted, and his steering wheel if there is one. Without `motor` it makes no sound any more. */
  bare?: { y: number; pitch: number; roll: number; rim: boolean; motor: boolean } | null
  /** So much longer, higher and wider it is just now: a game squeezes it. land/stage.ts does it to the car and to him. */
  squash?: V3
  /** What stands on its roof: how many things, how high their middle is, how it all leans, and how near it is to coming down. ride/load.ts */
  load?: { n: number; high: number; lean: number; leanV: number; danger: number } | null
  /** What a game does to it, for as long as it likes: pulls it to one side (-1 to 1 of its steering, the right above 0), and makes it so much faster. */
  pulled?: { aside: number; fast: number } | null
  /** What the sliders of the car park have set (ride/cars.ts CarFeel). */
  feel?: { speed: number; pull: number; bend: number; grip: number; slide: number; soft: number; wobble: number; bounce: number; hop: number; flip: number; weight: number }
}

/** The last moment before a fall: the cheese lies across an edge, and he hangs from it by his paws. Any key pulls him up; without one he slips. All of what one
 * sees is worked out from these few numbers and the tick. `ride/hang.ts` writes it, `hero/hang.ts` draws it, `ride/show.ts` looks at it. */
export interface Hang {
  tick: number
  /** `over`: the cheese tips and he flies after it. `hangs`: until a key comes, or his fingers go. `pulls`: up again. */
  phase: 'over' | 'hangs' | 'pulls'
  since: number
  /** The edge under the cheese, the level way out over it, and how far down it goes. */
  edge: V3
  out: readonly [x: number, z: number]
  deep: number
  /** The edge is that of a body of somebody's, a plank that tips: whose, which, and where on it. */
  on?: { who: string; i: number; at: V3 }
  /** Where the cheese stands when he is up: how far inside the edge; how he faces there, and how fast he goes on. */
  in: number
  yaw: number
  v: number
  /** From where one sees him best: there the eye goes, and that way he turns his belly. */
  seen: V3
  /** The tick from which on a key that has come counts: too soon, and nobody has seen him hang. */
  key?: number
  /** How the two of them were when it began. */
  from: { him: V3; thing: V3; q: Quat }
}

/** He and what he rides have parted. `ride` writes it, `hero` draws it. */
export interface Fall {
  kind: 'tip' | 'bonk' | 'drop' | 'splash' | 'squash' | 'thrown'
  tick: number
  him: Tumbler
  thing: Tumbler
  /** When he is up again: he runs for it from `up`, and is on it at `on`. LATER (ride/fall.ts) as long as nobody knows. */
  up: number
  on: number
  // From here on written by ride/fall.ts.
  /** The tick at which he lies still (then he sits up), and at which he has the cheese in his arms. */
  still: number
  heave: number
  /** The cheese rolls on alone: how it faces, leans and has turned, how fast; and the tick at which it begins to spin like a coin. */
  alone: { yaw: number; lean: number; turn: number; v: number; coin: number
    /** He could not get to it: it is on its way down to him out of the sky. */
    comes?: boolean
    /** Where it spins to, so that he can stand on it there. ride/fall.ts */
    to?: V3 | null }
  /** The way he faced when it happened, and how high he was. */
  from: Spot
  /** They float. */
  wet: boolean
  /** Out of a cannon (ride/fling.ts `shoot`): where to, how long it takes, and how far the keys have carried him aside. */
  shot?: { from: V3; to: V3; time: number; aside: [number, number] }
  /** He could not get to it, and it came to him. */
  came?: boolean
  /** He fell only just now: this time it is over quickly. */
  again?: boolean
  /** Nobody has held a key for a moment since he came to sit: the next one has him up at once. */
  eased?: boolean
  /** Where one looks at him from while he sits there: the car that fetches him goes round it, and not through it. Written by a game with an eye of its own, read by ride/thrown.ts. */
  eye?: V3
  /** The way his car takes to him: from, past a point beside him, to; how it stood and shall stand; its hops, and the arc of one over all of it. ride/thrown.ts */
  trip?: { from: V3; by: readonly [x: number, z: number]; to: V3; yaw: number; hops: number; arc: number; pitch: number; roll: number }
  /** He sets it on its edge (ride/heave.ts): how it lay and he stood, the ground, the heading and turn it comes up with, and the one it has when he is on it. */
  lift?: { thing: V3; q: Quat; him: V3; way: readonly [x: number, z: number]; y: number; yaw: number; turn: number; to: number }
  /** His hats hop back on in another order: for each as it is now, which one it was from the bottom, for there it lies. hats/works/ */
  lay?: number[]
  /** He had hung there and slipped: the look is still on his face, and at this tick the cheese comes after him, so many m/s out over the edge. ride/hang.ts */
  slipped?: { goes: number; by: number; out: readonly [x: number, z: number] }
  /** He has come down for the first time: when, from how high, and what became of it. `puff`: he bounces on; `flat`: as flat as paper; `shape`: he leaves one of himself
   * in something soft; `hole`: he is through it, hats and all. `n` is the way out of the ground there. ride/splat.ts */
  hit?: { tick: number; high: number; how: 'puff' | 'flat' | 'shape' | 'hole'; at: V3; n: V3 }
  /** For so many ticks he has stood in the air, his face to whoever looks (ride/level.ts, FACE): whatever he does in the fall waits for as long. */
  face?: number
  /** Something soft has him (ride/fling.ts `catchHim`): from where, and to where. */
  caught?: { from: V3; at: V3; tick: number }
  /** The cheese as one sees it, which weighs something: it skids, rocks like a coin, lies there like a stone, and is where `thing` is before he has it. Only for the eye: no rule reads it. Its
   * middle and how it is turned; how fast it slides and is slowed, and falls; `out` how far its middle comes over as it goes down; `home` where it has to get to; `foot` the ground under
   * its middle; `scrapes` 0 to 1 how hard it drags over it, `clacks` more than 0 in the tick in which its edge strikes, 1 as it slams down, `rings` the tick at which it caught and began to run round; `left` what was between the two when he took it; `now` the
   * tick it is from, and `lay` where the other one was then. Ask `skidOf(s)`, ride/skid.ts */
  show?: { tick: number; at: V3; q: Quat; v: V3; brakes: number; vy: number; yaw: number; lean: number; turn: number; side: number; scrapes: number; clacks: number; rings: number
    out: readonly [x: number, z: number]; home: V3; foot: V3; left?: { by: V3; q: Quat }; now: number; lay: V3 }
}
export interface Tumbler { at: V3; q: Quat; v: V3; w: V3 }
export interface Loose {
  i: number
  at: V3
  q: Quat
  v: V3
  w: V3
  quiet: number
  /** Somebody carries it, or it flies by his hand: nothing touches it, and it stays where he puts it. By places/plate. */
  held?: boolean
  /** Times as large as its kind, to look at, left out 1; and what multiplies its colours. */
  size?: number
  tint?: RGB
}
/** Something happened: `weight` 1 is only heard, 5 is a clip. `what` names the thing, the hat, the place. */
export interface Moment { tick: number; kind: string; weight: number; at: V3; power: number; what?: string }

export interface Act { kind: string; tick: number; what?: string; at?: V3 }
export interface Gear {
  /** Defaults to his car's kit or the crash helmet. The game sets coneTick on impact. */
  head?: 'helmet' | 'box' | 'cowboy' | 'glasses' | 'goggles' | 'cone' | 'golden' | /** Nothing on it, just once: launch/island. */ 'bare'
  coneTick?: number
  /** How often it has come down on his helmet, 0 to 3. The climb: places/heap/inside.ts. */
  dents?: number
  goldPaws?: boolean
  /** CAR GAME (1) sets these from his voice, 0 to 1. */
  mouth?: number
  motor?: number
  /** Coast arcade machine. */
  flamingo?: boolean
}

/** What may stick in the gap of his cheese. isle/pocket/ */
export type GiftKind = 'spring' | 'firework' | 'balloon' | 'pen' | 'duck' | 'brick'
/** One of them: which, and from where on the map it is. `n` is its own count (turns, pushes left, metres written). */
export interface Gift { kind: GiftKind; home: string; n: number; tick: number }
/** Lying about, or flying: written by isle/pocket/rules.ts. */
export interface Strewn extends Gift { at: V3; q: Quat; v: V3; w: V3 }
/** All that isle/pocket/ remembers: plain JSON. */
export interface Gifts {
  /** What sticks in the gap; and before that, what he shoves along until the gap comes round. */
  in: Gift | null
  shoved: Strewn | null
  /** What has come out of it, and lies there for a while. */
  out: Strewn[]
  /** How dark the lamp has made it, 0 to 1 (isle/story/hour.ts, darkOf). */
  dark?: number
  /** Whole turns of the wheel so far, and ticks he has squeaked without a stop. */
  turns?: number
  squeaks?: number
  /** The tick at which each is back where it belongs: 1e9 while it is about. */
  away: Record<string, number>
  /** Those he has had in there once: the window called Trash shows them. */
  known?: string[]
  /** The balloon: where it is, and how fast. */
  float?: { at: V3; v: V3 } | null
  /** The line of the marker, stretch after stretch: the tick at which each was done (below 0: he is at it), and then x, y, z of its points. */
  ink?: number[][]
  /** The ducklings that have come along, and the oxen; and the way he has gone, a point every so often. */
  flock?: Flock | null
  herd?: Flock | null
  /** Until this tick a duckling goes along that nobody has called. By isle/first. */
  lone?: number
  /** What goes off in the sky; and with a `way`, what one rocket leaves behind him. */
  bangs?: { at: V3; tick: number; seed: number; way?: V3; from?: V3 }[]
  /** Who is slipping on his ice; and how many have, the last of them when (hats/works/slip.ts). */
  slip?: Slip | null
  slipped?: { n: number; tick: number }
}
export interface Flock { /** Who says something next, at which tick, and how many answer him; and who has spoken last. */ says?: { tick: number; who: number; answers: number; last: number; since: number }; path: number[][]; all: { at: V3; yaw: number; /** Metres a second. */ v: number; hop: number; vy: number; tick: number; leaves: number; /** Ticks he has been in the air; the tick at which he came down flat. */ up?: number; flat?: number; /** An ox and water (isle/pocket/shore.ts): since when he has stood before it, the sign there, when he last jumped in, whether he has been in it since he set out, and whether he is now. */ shy?: number; sign?: V3; leapt?: number; swam?: boolean; wet?: boolean }[] }
/** Somebody in a hurry behind him: he comes, slides past him, lies there. `yaw`: how he stands; `way`: where he goes; `spin` in radians a second; `seen`: he has looked; `hit`: it has run into something. */
export interface Slip { who: 'ox' | 'car' | 'ducks'; does: 'comes' | 'slides' | 'lies'; side: 1 | -1; at: V3; yaw: number; way: number; v: number; spin: number; hop: number; tick: number; since: number; seen?: boolean; hit?: boolean }
/** What he carries asks of the ride: in the gap of his cheese, and uppermost on his head. isle/pocket/ writes it anew every tick, ride/ reads it. */
export interface Carry {
  /** It leans him over, to the right, in radians a second a second: a held key is 4. */
  tug: number
  /** How much heavier he is: 1 is thirteen hats. */
  heavy: number
  /** What is left of his weight in the air, 0 to 1; and the fastest he comes down, in metres a second. */
  light: number
  falls: number
  /** So many times of the wind he feels. */
  wind: number
  /** So many times as high as ever he jumps on the thunk, and as fast as ever he may get. */
  thunk: number
  fast: number
  /** Whatever would throw him flies aside. */
  through: boolean
  /** He rolls on the bottom of the sea. */
  deep: boolean
  /** What is said in place of the thunk. */
  says: string | null
  /** Whoever drives into him flies off him, and he does not notice. */
  firm: boolean
  /** In the water he swims as fast as this, upright, without a ring; 0 as ever. */
  swims: number
  /** Whatever wind there is blows from behind him. */
  tail: boolean
  /** It takes a fall for him: he is upright again at once. Who set it hears of it by `saved`. */
  saves: boolean
  saved?: boolean
}
/** What the uppermost of his hats does now: hats/works/. */
export interface Top {
  id: string
  /** The tick at which it got up there, or he chose it; for a while after that a fall leaves it there. */
  since: number
  /** How hard it is at work, 0 to 1, for whoever draws it and whoever listens. */
  on: number
  /** Its own count, a tick of its own, and points on the ground that it lights. */
  n: number
  tick: number
  at?: V3[]
  /** He has found it just now; and he squeaks by himself, once, to see what it does. */
  fresh?: boolean
  tries?: boolean
  /** The traffic light: whoever has to stop for it. */
  stops?: Stop[]
}
/** Somebody at a red light: the ground under his middle, the way he looks, half his size; where he has been since he began to brake, and how fast he was. */
export interface Stop { id: string; at: V3; x: V3; half: V3; marks: V3[]; v: number }

/** Where he stands, where he was hit last, and the tick of that. */
export interface Unasked { at: V3; from: V3; since: number }

/** One aim, worked out in one place, so that nobody says something else than the others. */
export interface Aim {
  /** Who has the word. */
  id: string
  goal: V3
  /** The point to look at next on the way there: a little ahead along the road, or the goal itself once one can roll straight at it. */
  to: V3
  straight: boolean
  /** Metres still to go, and the same as it is said: that one never leaps, and grows only while he really goes wrong; for so many ticks he has. */
  far: number
  left: number
  off: number
  /** The point of the net of roads at which that way begins (isle/route.ts). */
  from?: number
}
export interface State {
  map: string
  /** Who turns the wheel while he holds no key to the side: 'road' alone in a film that was directed before 2026-12-31; left out, what he is pointed at and his own will too (ride/lure.ts). */
  led?: 'road'
  seed: number
  dice: number
  tick: number
  bugs: string[]
  ride: Wheel | Car
  fall: Fall | null
  /** He hangs by his paws (`held` is 'hang' as long as that lasts), and the tick at which he last began to. ride/hang.ts */
  hang?: Hang | null
  hung?: number
  /** `since` is the tick he got on, `off` how far beside the line he still is, `aside` how far to the right he has steered. */
  rail: { id: string; along: number; v: number; back: boolean; since: number; off: V3; aside?: number } | null
  /** How often he has saved himself so far: until he can do it he is helped a little. ride/flow.ts */
  saves?: number
  /** The last keys, for whoever draws him. */
  input: Required<Input>
  /** Where he is, and where he goes on when he is lost. */
  place: string | null
  /** `sure`: a game has chosen it (it writes it anew each tick), and it is good however often he is lost. Read by ride/safe.ts. */
  safe: Spot & { sure?: boolean; /** Where he stood well after that: the next one, once he is three metres on. ride/safe.ts */ next?: Spot }
  /** The tick at which he was last put back there. */
  lost?: number
  /** What the arrow has marked, cut out and carried off, at most MOST_CUTS; and where it has clicked the ground: a ring runs from there (draw/cuts.ts `ringAt`). By isle/cursor. */
  cuts?: Cut[]
  rings?: { at: V3; tick: number }[]
  /** What has been moved. What still stands where it stood is not in here. */
  loose: Loose[]
  /** By which island `loose` is numbered (`World.mark`). */
  of?: number
  /** Spots with less grip than they should have, 0 to 1, until a tick: foam, puddles. Whoever spills them writes them, ride/car.ts reads them. */
  slick?: { at: V3; r: number; grip: number; till: number; /** It is ice, and drawn as that: since when. hats/works/ */ ice?: number }[]
  /** Everybody who is awake or has been, by their id. */
  cast: Record<string, unknown>
  /** On his head, from the bottom up; how the tower sways, one [x, z] a hat; and all that were ever found. */
  hats: string[]
  sway: [number, number][]
  /** How fast the tower sways. ride/hats.ts */
  swayV: [number, number][]
  found: string[]
  /** What lies now where he has found a hat, by the name of that one: the one he has laid down for it. `near`: he has not been away from it since. By ride/hats.ts, drawn by alp/hats.ts */
  laid?: Record<string, { hat: string; tick: number; near: boolean }>
  /** Who sits on top of it all. */
  rider: string | null
  /** Whoever is home comes there, by the ids of the lifts, and stays as long as this stands. By games/alp, read by isle/lift.ts */
  called?: Readonly<Record<string, Spot>> | null
  /** Where whoever has the word up there wants to go from here: for the tag, for who points, and for whatever would turn him. isle/pile.ts, ten times a second */
  aim?: Aim | null
  /** How much higher the tower is for him, and what he weighs (1 is a cone; an ox 6). isle/lift.ts. `tall` is what the eye makes room for; `bulk` what the wheel feels, where that is more: as high as they are on the ground (Lift.small, Lift.clear). */
  load?: { tall: number; weight: number; bulk?: number } | null
  /** Under something low all of it ducks: how much of its height is left, and over 1 as it springs up again; none: all of it. It is only how he is drawn. Written by places/ring/wash.ts, read by isle/stoop.ts */
  stoop?: number
  /** A place or game sets the kind from hero/act.ts and the tick when it began.
   * `what` is the text on his sign, `at` what he points at. */
  act?: Act | null
  /** The engine keeps the last gesture during the return, nine ticks or eighteen to get up from sitting. */
  acting?: { seen: Act | null; from: Act | null; tick: number }
  /** A place or game can stage him alone here (soles, facing +x), or dress him independently of his ride. */
  foot?: Frame | null
  gear?: Gear
  /** Who moves what he rides, if not the engine: it leaves `ride` alone then and goes on with everything else. */
  held?: string | null
  /** He plays in an arcade machine: the keys are that game's, and so is Esc. Its clock is this one's `tick`. isle/Arcade.tsx */
  inside?: boolean
  /** Ticks for which everything but him stands still. */
  frozen?: number
  /** Nobody plays: the autopilot rolls. It finds no hats and reaches no goal. isle/tour.ts */
  auto?: boolean
  /** Viewers of the stream, at most 8 names. Written by builds/. */
  names?: string[]
  /** Claude has put so many of himself into the game: `n` is written by builds/, where they stand by unasked.ts. */
  unasked?: { n: number; stand?: Unasked[] }
  /** 0 is day, 1 night, for the whole map. */
  night?: number
  /** How much larger he is drawn, for one picture and never saved: places/heap/inside.ts, for the climb. */
  tall?: number
  /** So much of another pose he still has, 0 to 1, for one picture and never saved: places/heap/inside.ts, where the climb hands him over. */
  lead?: { pose: Pose; much: number } | null
  /** Who rides along has stayed behind, and sits there and waves until he is back. By places/heap/gate.ts, read by isle/pile.ts and isle/lift.ts. */
  stays?: Frame | null
  /** Another style for everything, now: 1985, while he is behind the bank's door. places/trail/bank.ts */
  style?: Style | null
  /** Rules a bug or a game changes for the wheel, for as long as it likes: ride/wheel.ts reads them. `g` 0.3 is the moon; `sure` he cannot fall. */
  odd?: { g?: number; sure?: boolean; noJump?: boolean; speed?: number }
  /** What sticks in the gap of his cheese, and what comes of it; and what that and the uppermost of his hats do to the ride now. isle/pocket/ */
  gifts?: Gifts
  carry?: Carry
  /** The uppermost of his hats works. hats/works/ */
  top?: Top | null
  /** Until this tick everything that drives stands still (Actor.traffic): the traffic light on his head is red. hats/works/, read by ride/cast.ts */
  halt?: number
  /** Until this tick words stand over the picture (the card with the name of a place), or he himself thinks of something: nobody else has a bubble. By isle/arrive.tsx and games/bigCheese, read by isle/word.ts */
  words?: number
  /** What the sliders of the feel have been moved to; left out, as it is meant. ride/tuning.ts */
  feel?: { speed: number; weight: number; wobble: number; turn: number; jump: number; camera: number }
  /** The latest 60. */
  moments: Moment[]
  /** The rules of the game that is played on this map: their own JSON. */
  game: unknown
  /** What the receipt says that is the slide down from the Heap: a word a line, in the order in which he rolls over them. Written by
   * builds/; left out, places/heap/receipt.ts makes one up. */
  receipt?: readonly string[]
  /** Everything else is tested: whoever reaches the goal now can publish, and the button on the top is lit. Written by builds/. */
  lit?: boolean
  /** How far each place is finished by now, 0 a grey plan, 1 all of it. Written by builds/; what grows since the last tick is painted while one looks (games/bigCheese/paint.ts). */
  finish?: Readonly<Record<string, number>>
}

// ---- the picture

/** `trash` is Big Cheese. The others are the early games, each as finished as it was. */
/** `alp`: the finished game's. It has all of `trash` in it and goes on from there (draw/surface.ts, `styled`). */
export type Style = 'trash' | '1985' | 'card' | 'toy' | 'sunset' | 'storm' | 'grey' | 'alp'
export interface Look {
  style?: Style
  /** For each place 0, a grey plan of itself, to 1, all of it. Left out: 1. */
  finish?: Readonly<Record<string, number>>
  /** All of the map is a grey plan but for what lies within so many metres of a point: the colours run back from there. By isle/finale, read by draw/light.ts. */
  tide?: { x: number; z: number; r: number } | null
  /** What lies over a corner of the picture, in CSS pixels. */
  face?: { x: number; y: number; w: number; h: number } | null
  /** Where he belongs while others share the picture with him, in CSS pixels: his middle, the ground under him, and how high the highest
   * of his hats may come (land/beside.ts). Written by builds/: on top of Publish, beside the title of the ending's card. */
  spot?: { x: number; foot: number; top: number } | null
  /** Nobody sees it run: a picture may take as long as it needs (draw/paint.ts). */
  waits?: boolean
  /** A cut: gather the meadow and discard unfinished shadow and cover maps from the previous view; and the clouds over the peaks are there at once, where the machine is not one of the weakest (they come slowly otherwise). */
  cut?: boolean
  /** No sweeps and no shaking. */
  calm?: boolean
  /** Something over the picture was pressed: the key that does the same. Written by roll/view.tsx, for the climb's title and pause. */
  press?: (key: string) => void
  /** Another light than the map's, now; and how far it has come over, 0 to 1. Whoever says that says where his sun stands: no style lets it sink, and no hour of the island counts. */
  /** As good as it can, however long it takes: a film, a photograph. Written by film/, read by draw/paint.ts. */
  fine?: boolean
  /** Another light than the map's, now. */
  weather?: Partial<Weather>
  turned?: number
  /** The hour of the day: the map's own light is noon. */
  hour?: Hour | null
  /** How much there is of each place's own light, 0 to 1: left out, as near as the eye is to it. Written by film/, where the eye is now here and now there. */
  lit?: Readonly<Record<string, number>>
  /** A second, small picture in CSS pixels: a mirror. */
  inset?: { eye: Eye; x: number; y: number; w: number; h: number } | null
  /** The line in x behind which the world has been eaten: first a grey plan, then nothing. `way` 1: what lies below x is gone. */
  front?: { x: number; way: 1 | -1; /** Metres it stays a grey plan (default 45), and over how many its squares drop out (20). */ grey?: number; drops?: number } | null
  /** Headlights: from where, along which level way, how many metres far. Written by games/lastExit, read by draw/. */
  beam?: Beam | null
  /** Everybody else's, five at most; where two meet it is no brighter. Written by games/coneRally, read by draw/. */
  beams?: readonly Beam[]
  /** Very many of one thing, as `Actor.copies` has them, that belong to nobody on the map. Written by launch/steam/slop. */
  many?: readonly Many[]
  /** The greatest moment there is, 0 to 1: more light on the film, its colours full, a glow round all that is bright. Written by launch/island. */
  blaze?: number
  /** One lamp that is lit: where, in which colour (as light, 1 is bright), and how many metres it reaches. Written by places/heap, read by draw/. */
  lamp?: { at: V3; hue: RGB; reach: number } | null
  /** He is in a basket round the middle of the map: so wide; below `dark` hardly any sky gets to him, above `light` all of it; the sun falls through it in shafts, and dust hangs in them.
   * `much` 0 to 1. Written by places/heap, read by draw/. */
  well?: { wide: number; dark: number; light: number; much: number }
  /** He is in the cellar of the alp: where the free edge of its door is (x, z), and how much of the sun that comes in past it is to be seen, 0 to 1. Written by games/alp, read by draw/alp/shaft.ts. */
  gap?: V3
  /** Lines of light in a black room. Written by places/under, read by draw/wire.ts. */
  wires?: Wires | null
  /** What hangs over the picture, before all of the world and only behind him: drawn into a Sink as it stands in the world, for whoever looks. It is laid over the finished picture as sharp
   * as the screen is, at every quality (draw/over.ts). Of STUFF it knows `screen`, `pane` and `shade`. By isle/story. */
  over?: (sink: Sink, shot: Shot) => void
}
/** What is drawn as lines of light and nothing else, and what lights it: a line is dark until something has touched it, or a sound runs over it. By places/under, read by draw/wire.ts. */
export interface Wires {
  /** The same numbers are sent to the graphics card once (draw/wire.ts, `LINE_NUMBERS`); they stand in the world, in a frame of their own (16 numbers), or upright at a point and turned to the eye. */
  lines: readonly { data: Float32Array; frame?: Float32Array; at?: V3 }[]
  /** Black, with lines round them; three rows of four numbers for each bone. `eye` is one that shines: where it looks on its own face, how wide its pupil is, how far it is open; how brightly, and on which side of the nose. */
  bodies: readonly { mesh: { data: Float32Array; ix: Uint32Array }; bones: Float32Array; eye?: { gaze: readonly [x: number, y: number, pupil: number, open: number]; shines: number; side: 1 | -1 }; /** It has no lines: it only hides what is behind it. */ blind?: boolean; /** Seconds a sound shows it (draw/wire.ts `LIT`). */ lasts?: number }[]
  /** Where something was touched, how far that lights, seconds ago, and how brightly. */
  touches: readonly { at: V3; far: number; age: number; much?: number }[]
  /** Sounds that run out from a point, seconds ago; the last three. */
  waves: readonly { at: V3; age: number }[]
}
/** Light that falls from straight above: the middle of its pool on the ground and how wide that is, how high over it the lamp hangs, how bright it is (light, not paint: 1 is white paper, and
 * the sun is 2 to 3), and how much of it one sees in the air, 0 to 1. `flash`: a ray of sun runs through it, so far, 0 to 1 (isle/finds.ts).
 * `rises`: no lamp hangs over it; in the air it rises from what lies there and is gone further up. */
export interface Cone { at: V3; r: number; high: number; hue: RGB; air: number; flash?: number; rises?: boolean; /** It is the sun's: one sees it before what is dark, and nothing of it before the sky. */ sunny?: boolean }
/** A flame on the alp: where it is, and how bright: 8.5 for a lantern that is set down beside a way. `tin`: it burns in a lantern, whose four wires stand so far round it (radians), and whose cap and foot let the light go so far up
 * and down, as slopes. `door`: it burns in a house, and one sees it from the south through a gap: the middle of that in x, half of its width, and its z. `small`: no flame but a crack, whose light is gone so much sooner (a lantern: 0.05). */
export interface Lamp { at: V3; much: number; /** Whose it is and the how manieth of his: written by the painter. */ who?: string; small?: number; tin?: { turn: number; over: number; under: number; /** How far it has gone from before him, 0 to 1 (draw/way.ts): its haze goes with it. */ gone?: number }; door?: readonly [mid: number, half: number, z: number] }
export interface Beam { at: V3; way: readonly [x: number, z: number]; reach: number }
/** Copies of one thing, for each 12 numbers of a frame, sized. `same`: they stand as they stood when he was last asked, and nobody has to look at them again. */
export interface Many { prop: Prop; at: Float32Array; n: number; same?: boolean; /** Which one each of them is, where not always the same ones come in the same order: what is out of his way is known by it (draw/way.ts). By places/ring/meadow.ts, read by draw/crowd.ts */ who?: Int32Array }
/** `n` of one figure. `at`: for each of them, bone after bone, the 12 numbers of a frame, sized. `own`: for each its seed, where its eyes go to its left and up, and how far they are shut; `mien` is what all their faces do. */
export interface Herd { it: Figure; at: Float32Array; own: Float32Array; n: number; mien?: Mien }
/** Where one looks from, at what, and how wide: the vertical field of view in radians. */
export interface Eye {
  at: V3
  aim: V3
  up: V3
  wide: number
  /** How much wider than high the picture is: Game.eye gets to know it, for half a window on the desk is narrow. */
  shape?: number
  /** What has to stay in sight: the painter lets things that are not solid (a tree's crown) go thin in front of it. ride/eye.ts */
  on?: V3
  /** 1: whatever has a foot of its own, a flower, a tree, a post, is gone while it stands so near to the eye, nearer than he does, that it would fill the picture. ride/eye.ts */
  near?: number
  /** The wires of the basket (STUFF.wire) between it and the eye: 0 all there, 1 gone. places/heap/inside.ts. And in the style `alp` all that is built and stands right before the lens: with a roof over it that stays. ride/level.ts */
  open?: number
  /** Time stands still, and one looks at him alone: nothing needs a tree now, and what is before him goes also when it is as large as a house (draw/way.ts). isle/eyes.ts */
  still?: boolean
  /** It is about somebody else as well, and he may be small in it for as long as it lasts: nothing closes on him (ride/lent.ts), and what lies far behind him stays sharp (draw/lens.ts). isle/eyes.ts, isle/story/view.ts, places/exit/film.ts */
  both?: boolean
  /** Whoever else has to be seen in such a picture: nobody who only comes along stands before that one (isle/pocket/flock.ts), and what he thinks of is large (isle/lift.ts). isle/pair.ts */
  also?: V3
  /** How wide the lens is open, where it is not for the painter to say: 3 is soft behind him, and before him too. places/heap/inside.ts */
  soft?: number
  /** And so much wider than that, or than the painter has it: something with an edge is right behind his head, and nowhere round him is a place from which there is none. ride/eye.ts */
  softer?: number
  /** A film (film/) has a frame, and nobody speaks from outside of it: from so many metres off one reads what somebody says, if he is in the picture. 0: nobody says
   * anything, it is a title. Left out, all that is said within 75 m is moved into the picture. Read by places/exit/speak.ts, isle/bubble.ts and isle/story/view.ts. */
  talk?: number
  /** Which take it is of a film: from one to another, and back to none, it is a cut, however near the two stand (ride/level.ts `steady`). games/alp/shots.ts */
  take?: number
  /** Other places for the same picture, the one before them the dearest: where the lens stands level it takes the one from which one sees him, and stays there as long as one does. ride/lent.ts */
  or?: readonly (Pick<Eye, 'at' | 'aim'> & Partial<Pick<Eye, 'wide'>>)[]
  /** A portrait: part of him is out of it on purpose, and nothing opens or turns for that (ride/compose.ts, `keepsAll`). */
  part?: boolean
  /** A game's own (Game.eye): so many seconds one takes to get there, and from there; left out: as many as always (ride/lent.ts). games/alp/struck.ts */
  takes?: number
}
export interface Shot extends Eye {
  w: number
  h: number
  vp: Float32Array
  /** Where a point is in the picture, in CSS pixels, and how far away; null behind one's back. */
  see(p: V3): { x: number; y: number; far: number } | null
}
/** `live` is all that moves, written anew each frame; from corner number `hero` on it is he, with a line round him. */
export interface Painter {
  draw(w: World, s: State, eye: Eye, live: Sink, hero: number, look: Look): Shot | null
  dispose(): void
}

// ---- a game on a map

/** Trail West, Cone Rally, Big Cheese: a map, what one rides, and rules of its own on top of the engine's. */
export interface Game<R = unknown> {
  id: string
  title: string
  map: MapDef
  /** Another map for another round. Left out: always `map`. */
  maps?(level: number): MapDef
  ride: 'wheel' | CarModel
  style: Style
  /** `level`: how often its goal has been reached before. What it returns is the state's `game`. */
  begin(s: State, w: World, level: number, kept?: unknown): R
  /** Its ending still runs, however long it is: `linger` begins after it. */
  ends?(r: R, s: State): boolean
  /** How often he has got somewhere in this playtest, for a game in which each time tests something: a place, a part of the climb. */
  marks?(r: R, s: State): number
  /** What it wants to have again in the next playtest (a best time): plain JSON, at most 1 kB. */
  keep?(r: R, s: State): unknown
  /** Before the engine's tick: the keys as it shall get them. */
  input?(r: R, s: State, w: World, input: Input): Input
  /** After the engine's tick. */
  step(r: R, s: State, w: World, input: Input): void
  draw?(r: R, sink: Sink, s: State, w: World, shot: Shot): void
  /** Draws him and what he rides, in place of hero/: a game in which the roof is full of oxen. */
  hero?(r: R, sink: Sink, s: State, w: World, shot: Shot): void
  bot(r: R, s: State, w: World): Input
  /** It is that autopilot who rides now, for whoever only looks on. */
  alone?(s: State): boolean
  /** `unit` is what is counted, in a word a sentence can take: "2 of 5 cones". Left out, builds/ladder.ts says it. */
  goal(r: R, s: State): { have: number; need: number; done: boolean; unit?: string }
  /** Seconds it goes on after its goal, for its ending (default 3). Then the stamps fall on its last picture. */
  linger?: number
  /** The eye, borrowed: null gives it back. ride/eye.ts goes over and back softly. `shape`: how much wider than high the picture is. */
  eye?(r: R, s: State, w: World, eye: Eye, shape?: number): Eye | null
  /** What it wants of the ears now. noise/ */
  hear?(r: R, s: State, w: World): Sounds | null
  /** Its light and its style now, over the map's. `wide`: how many CSS pixels wide the picture is. */
  look?(r: R, s: State, w: World, wide?: number): Look | null
  /** The world stands still: a title, a pause. `step` still runs, the engine's tick does not. If `eye` is another one then, `step` calls `standsStill`
   * (ride/lent.ts), or it never gets there. */
  holds?(r: R, s: State): boolean
  /** He begins where one sees nothing of what is outside: the first picture need not wait for that (WorldView `indoors`). */
  indoors?(r: R): boolean
  /** A key went down, by its name (KeyboardEvent.key): P, Enter, any key on a title. `press` of Over comes here too. */
  key?(r: R, key: string, s: State, w: World): void
  /** Something of its own is open that Esc shuts: then `key` gets it. Else Esc ends the playtest. */
  esc?(r: R, s: State): boolean
  /** What he is on his way to, once it is near: the streamer's face goes thin where it stands before that. */
  aims?(r: R, s: State): V3 | null
  /** The bugs one can see in the picture now. */
  showing(r: R, s: State, w: World): readonly string[]
  /** What lies over the picture, in HTML: the words, the numbers, the title. Along the foot the window has its own buttons, Report a bug and
   * Stop, and the streamer's face stands in a corner, the lower left one where two things share the stream. Whatever is to be read or pressed
   * there stands above the buttons and beside the face: `bottom: max(4%, var(--floor, 0px))`, and `left: var(--mid, 50%)` for the middle of
   * what is free or `left: calc(var(--face-l, 0px) + 2%)`. (builds/BuildView.css, layout.check.mjs) `look`: how the picture under it was drawn. */
  Over?: FC<{ r: R; s: State; w: World; shot: Shot; look?: Look; press(key: string): void }>
}
