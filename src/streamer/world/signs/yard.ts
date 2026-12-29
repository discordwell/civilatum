import { add, box, hex, turned, type Frame } from '../../deadwatch/ending/mesh'
import { dog, grandma, kid, mom } from '../cast'
import type { Actor, MapDef, Place, Site, V3 } from '../types'
import { board, sign, type BoardLook } from './boards'
import { KNOWN } from './glyphs'
import { write } from './hand'
import type { BoardKind } from './kinds'
import { TEXTS } from './texts'
import { title, type TitleKind } from './title'

// One long street with everything on it that can be written: `?game=streamer&only=world-signs`. He starts in the south and goes
// north through one title after another; beside the street stand the texts of the place each game became.

/** What somebody has typed: it stands across the street before all the others. */
export interface Typed { text: string; kind: TitleKind | BoardKind; /** `card` is both, a title of boxes and a sheet on a stick. */ board?: boolean }
export const TITLES: readonly TitleKind[] = ['cheese', 'card', 'dots', 'cones', 'hop', 'cases']

const LONG = 52, SOUTH = 244
const north = Math.PI / 2, south = -Math.PI / 2
type Stop = readonly [id: string, file: string, words: string | readonly string[], kind: TitleKind, update?: string]
const STOPS: readonly Stop[] = [
  ['plate', 'CAR GAME (1)', ['CAR', 'GAME (1)'], 'card'],
  ['trail', 'trail_west_OLD', 'TRAIL WEST', 'dots'],
  ['rally', 'cone rally', 'CONE RALLY', 'cones', 'UPDATE 2: OTHER WAY'],
  ['flips', 'fliplot final FINAL 2', 'FLIP LOT', 'hop'],
  ['exit', 'last exit DO NOT DELETE', 'LAST EXIT', 'cases'],
  ['coast', 'flamingos (made by ai)', ['MOUSE', 'GAME (1)'], 'card', 'FINAL 2'],
  ['heap', 'misc', ['BIG', 'CHEESE'], 'cheese', 'UPDATE 2: NOW WITH SNOW'],
]
const START = SOUTH - LONG, NORTH = START - LONG * STOPS.length

/** On both sides of the street, in three rows each, turned a little towards whoever comes along. */
function* beside(site: Site, rows: readonly (readonly [string, BoardKind, BoardLook?])[], z: number) {
  const next = [[8, 9.5, 11], [8, 9.5, 11]]
  for (const [i, [text, kind, look]] of rows.entries()) {
    const b = board(text, kind, look)
    const side = i % 2, k = side ? 1 : -1, back = Math.floor(i / 2) % 3
    const x = next[side][back] + b.w / 2
    next[side][back] += b.w + 1.4
    sign(site, text, kind, k * x, z - 5 - back * 9, { ...look, yaw: south + k * -0.22, y: kind === 'label' ? 3.6 : kind === 'tape' || kind === 'note' ? 1.9 : kind === 'paper' ? 1.2 : 0 })
    yield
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

const place = (id: string, file: string, i: number, build: Place['build']): Place => ({ id, file, x: 0, z: SOUTH + 26 - LONG * i - LONG / 2, rx: 90, rz: LONG / 2, build })

export function street({ text, kind, board: small }: Typed): MapDef {
  const rows = text.split('\n')
  return {
    id: 'signs', half: 280, sea: null,
    places: [
      place('typed', 'everything i wrote', 0, (site) => {
        if (!small && (TITLES as readonly string[]).includes(kind)) return void title(site, rows, kind as TitleKind, { x: 0, z: START + 30, yaw: south, seed: 4 })
        const b = board(text, kind as BoardKind)
        sign(site, text, kind as BoardKind, kind === 'banner' ? 0 : 3.4, START + 41, { yaw: south - 0.2, y: kind === 'label' ? b.h + 1.6 : ['tape', 'note'].includes(kind) ? 2.6 : kind === 'paper' ? 1.4 : 0 })
      }),
      ...STOPS.map(([id, file, words, kind, update], i) => place(id, file, i + 1, function* (site) {
        const z = START - LONG * i
        site.spot(id, 0, z + 17, north)
        title(site, words, kind, { x: 0, z, yaw: south, update, seed: i + 3 })
        yield
        yield* beside(site, TEXTS[id], z - 6)
      })),
      place('island', 'New Folder', STOPS.length + 1, function* (site) {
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
      }),
    ],
    land: () => 0,
    paint: (x) => (Math.abs(x) < 5 ? { floor: 'road', tint: [0.5, 0.52, 0.62] } : { floor: 'plate', tint: [0.71, 0.77, 0.82] }),
    weather: { top: [0.3, 0.68, 0.95], low: [0.88, 0.95, 0.98], sun: [-0.45, 0.75, 0.5], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [120, 520], clouds: 0.4, rain: 0 },
    start: { at: [0, 0, SOUTH], yaw: north },
  }
}
/** For the page of the world: `?game=streamer&only=world&map=signs`. */
export const signs = street({ text: 'TYPE\nHERE', kind: 'cheese' })
