import { add, box, hex, turned, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { dog, grandma, kid, mom } from '../cast'
import { fallIn, sky, SKY } from '../isle/sky'
import { STUFF, type Actor, type MapDef, type Place, type Site, type V3 } from '../types'
import { board, sign, type Board, type BoardLook } from './boards'
import { KNOWN } from './glyphs'
import { rect, rounded, slab } from './cut'
import { CHALK, write } from './hand'
import { USUAL, type BoardKind } from './kinds'
import { TEXTS } from './texts'
import { title, type TitleKind } from './title'

// One long street with everything on it that can be written: `?game=streamer&only=world-signs`. He starts in the south and goes
// north through one title after another; beside the street stand the texts of the place each game became. At its end the road breaks off, and
// the way back to its beginning is down.

/** What somebody has typed: it stands across the street before all the others. */
export interface Typed { text: string; kind: TitleKind | BoardKind; /** `card` is both, a title of boxes and a sheet on a stick. */ board?: boolean; /** Metres of room for a title: less in a narrow window. */ wide?: number }
export const TITLES: readonly TitleKind[] = ['cheese', 'card', 'dots', 'cones', 'hop', 'cases']

const LONG = 52, SOUTH = 252
const north = Math.PI / 2, south = -Math.PI / 2
type Stop = readonly [id: string, file: string, words: string | readonly string[], kind: TitleKind, update?: string]
const STOPS: readonly Stop[] = [
  ['plate', 'CAR GAME (1)', ['CAR', 'GAME (1)'], 'card'],
  ['trail', 'trail_west_OLD', 'TRAIL WEST', 'dots'],
  ['rally', 'cone rally', ['CONE', 'RALLY'], 'cones', 'UPDATE 2: OTHER WAY'],
  ['flips', 'fliplot final FINAL 2', 'FLIP LOT', 'hop'],
  ['exit', 'last exit DO NOT DELETE', 'LAST EXIT', 'cases'],
  ['coast', 'flamingos (made by ai)', ['MOUSE', 'GAME (1)'], 'card', 'FINAL 2'],
  ['heap', 'misc', ['BIG', 'CHEESE'], 'cheese', 'UPDATE 2: NOW WITH SNOW'],
]
/** The first is farther away: what one types should have nothing close behind it. */
const START = SOUTH - LONG - 18, NORTH = START - LONG * STOPS.length

/** What is made to be stuck on something stands on a stick here, and flies off like the others when he hits it. */
const onStick = (kind: BoardKind, look: BoardLook = {}): BoardLook => (USUAL[kind][2] ? look : { post: 1.1, ...look })
/** On both sides of the street, in three rows each, turned a little towards whoever comes along. */
function* beside(site: Site, rows: readonly (readonly [string, BoardKind, BoardLook?])[], z: number) {
  const next = [[8, 9.5, 11], [8, 9.5, 11]]
  for (const [i, [text, kind, how]] of rows.filter(([, kind]) => kind !== 'banner').entries()) {
    const look = onStick(kind, how), b = board(text, kind, look)
    const side = i % 2, k = side ? 1 : -1, back = Math.floor(i / 2) % 3
    const x = next[side][back] + b.w / 2
    next[side][back] += b.w + 1.4
    sign(site, text, kind, k * x, z - 5 - back * 9, { ...look, yaw: south + k * -0.22 })
    yield
  }
  // A banner has a name on it that stands here already: off to one side, where neither hides the other.
  for (const [text, kind, look] of rows) if (kind === 'banner') sign(site, text, kind, -26, z + 2, { ...look, yaw: south + 0.35 })
}
/** What somebody has typed, on a board: so big that all of it is in the picture. */
function typed(text: string, kind: BoardKind): { b: Board; look: BoardLook } {
  for (let k = 1; ; k *= 0.86) {
    const look = { ...onStick(kind), high: USUAL[kind][0] * k }, b = board(text, kind, look)
    if (k < 0.3 || (b.w < (kind === 'banner' ? 21 : 8.4) && b.h < 4)) return { b, look }
  }
}

/** Mom, the kid, Grandma and the dog read the wall aloud, all at once. What they say is the page's (part.tsx). */
export const READERS: readonly V3[] = [[-7.6, 0, NORTH - 26.6], [-5.4, 0, NORTH - 28.4], [5.4, 0, NORTH - 28.4], [7.8, 0, NORTH - 26.8]]
const DRAW = [mom, kid, grandma, dog]
const readers: Actor<{ since: number }> = {
  id: 'readers', at: [0, 0, NORTH - 28], wakes: 90,
  begin: () => ({ since: 0 }),
  step(me, s) { me.since = s.tick },
  body: () => READERS.map((o) => ({ shape: 'post', f: turned(add(o, [0, 0.9, 0]), 0), half: [0.5, 0.9, 0.5], floor: 'cloth' as const, bounce: 0.4 })),
  draw(me, sink, s) {
    READERS.forEach((o, i) => {
      // Half turned to the wall, half to whoever comes.
      const to = Math.atan2(-(s.ride.at[2] - o[2]), s.ride.at[0] - o[0]), yaw = i < 2 ? 0.5 : Math.PI - 0.5
      const t = me.since / 60 + i * 1.7, look = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw))
      DRAW[i](sink, turned(o, yaw), {
        talk: Math.max(0, Math.sin(t * 9) * Math.sin(t * 1.3)), point: i === 1 ? Math.max(0, Math.sin(t * 0.9)) : 0,
        look: Math.sin(t * 0.8) > -0.3 ? Math.max(-1.1, Math.min(1.1, look)) : 0,
      })
    })
  },
}

/** Behind the wall with all the letters the road breaks off. */
const EDGE = NORTH - 74, DEEP = 90
/** Whoever falls down there comes out of the sky again, just before his own words, and every letter he has run over stands again. */
const under: Actor<object> = {
  id: 'under the street', at: [0, 0, 0], wakes: 1e5, seen: 0,
  begin: () => ({}),
  step(_, s) {
    const him = s.held === SKY && s.fall?.him
    // The keys would carry him past them.
    if (him) him.at = s.ride.at = [Math.max(-3, Math.min(3, him.at[0])), him.at[1], Math.max(SOUTH - 9, Math.min(SOUTH + 2, him.at[2]))]
    if (s.held || s.ride.at[1] > -28) return
    s.ride.yaw = north
    s.loose = []
    fallIn(s, 0, SOUTH - 6, 100)
  },
  draw() {},
}

/** A key as somebody draws one with chalk, for whoever comes from the south. */
function key(s: Sink, char: string, x: number, z: number) {
  const f: Frame = { o: [x, 0.03, z], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }
  write(s, f, char, { high: 1.15, long: 1.5, colour: CHALK, fat: 0.62, seed: 3 })
  slab(s, f, rounded(rect(2.3, 3), 0.5), { thick: 0.01, front: CHALK, stuff: STUFF.matt, holes: [rounded(rect(2, 2.66), 0.42)] })
}

/** From one end of it to the other, southern end first. The card with its name has come and gone before he reaches its title. */
const place = (id: string, file: string, from: number, to: number, build: Place['build']): Place => ({ id, file, x: 0, z: (from + to) / 2, rx: 90, rz: (from - to) / 2, build })
const BEFORE = 35

function stop([id, file, words, kind, update]: Stop, i: number, wide: number): Place {
  const z = START - LONG * i
  return place(id, file, z + BEFORE, z + BEFORE - LONG, function* (site) {
    site.spot(id, 0, z + 23, north)
    title(site, words, kind, { x: 0, z, yaw: south, update, seed: i + 3, wide, tall: 9.4 })
    yield
    yield* beside(site, TEXTS[id], z - 6)
  })
}

export function street({ text, kind, board: small, wide = 24 }: Typed): MapDef {
  const rows = text.split('\n')
  return {
    id: 'signs', half: 280, sea: null,
    places: [
      place('typed', 'everything i wrote', SOUTH + 26, START + BEFORE, (site) => {
        // How one goes on, in chalk on the road before him.
        site.draw((s) => key(s, 'W', 0.6, SOUTH - 8.6))
        if (!small && (TITLES as readonly string[]).includes(kind)) return void title(site, rows, kind as TitleKind, { x: 0, z: SOUTH - 22, yaw: south, seed: 4, wide, tall: 9.4 })
        const { b, look } = typed(text, kind as BoardKind)
        sign(site, text, kind as BoardKind, kind === 'banner' ? 0 : Math.max(3.4, b.w / 2 + 0.6), SOUTH - 11, { ...look, yaw: south - (kind === 'banner' ? 0 : 0.2) })
      }),
      ...STOPS.map((s, i) => stop(s, i, wide)),
      place('island', 'New Folder', NORTH + BEFORE, EDGE - 2, function* (site) {
        yield* beside(site, TEXTS.island, NORTH + 14)
        // Every character there is, on one white wall, and the same from farther and farther away.
        site.draw((s) => {
          const south = (x: number, y: number, z: number): Frame => turned([x, y, z], 0)
          box(s, south(0, 7.5, NORTH - 32.2), [16, 7, 0.2], hex(0xf3f0ea), 27)
          const all = KNOWN.join('')
          const rows = [all.slice(10, 36), all.slice(36, 62), all.slice(0, 10) + all.slice(62, 78), all.slice(78)]
          rows.forEach((row, i) => write(s, south(0, 12.4 - i * 2, NORTH - 32), row, { high: 1, seed: i + 1 }))
          for (const far of [0, 1, 2] as const) write(s, south(0, 4.4 - far * 1.4, NORTH - 32), 'The quick brown mouse jumps over the lazy flamingo!', { high: 0.62, seed: 5 + far, far })
        }, { solid: true, floor: 'paper' })
        site.actor(readers)
        site.spot('hand', 0, NORTH - 12, north)
        sign(site, 'START ↓', 'green', 0, EDGE + 4, { high: 1.5, post: 5, yaw: south })
        site.spot('end', 0, EDGE + 34, north)
        site.actor(under)
        site.actor(sky)
      }),
    ],
    land: (_, z) => (z < EDGE ? -DEEP : 0),
    paint: (x) => (Math.abs(x) < 5 ? { floor: 'road', tint: [0.5, 0.52, 0.62] } : { floor: 'plate', tint: [0.71, 0.77, 0.82] }),
    weather: { top: [0.3, 0.68, 0.95], low: [0.88, 0.95, 0.98], sun: [-0.45, 0.75, 0.5], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [30, 190], clouds: 0.4, rain: 0 },
    start: { at: [0, 0, SOUTH], yaw: north },
  }
}
/** For the page of the world: `?game=streamer&only=world&map=signs`. */
export const signs = street({ text: 'TYPE\nHERE', kind: 'cheese' })
