import { add, ball, box, hex, tube, turned, type Frame, type RGB } from '../../deadwatch/ending/mesh'
import type { Actor, MapDef, Place, Site, V3 } from '../types'
import { board, sign, type BoardKind, type BoardLook } from './boards'
import { KNOWN } from './glyphs'
import { INK, write } from './hand'
import { TEXTS } from './texts'
import { title, type TitleKind } from './title'

// One long street with everything on it that can be written: `?game=streamer&only=world-signs`. He starts in the south and goes
// north through one title after another; beside the street stand the texts of the place each game became.

/** What somebody has typed: it stands across the street before all the others. */
export interface Typed { text: string; kind: TitleKind | BoardKind; /** `card` is both, a title of boxes and a sheet on a stick. */ board?: boolean }
export const TITLES: readonly TitleKind[] = ['cheese', 'card', 'dots', 'cones', 'hop', 'cases']

const LONG = 52, SOUTH = 226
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
  const next = [8, 8]
  for (const [i, [text, kind, look]] of rows.entries()) {
    const b = board(text, kind, look)
    const side = i % 2, k = side ? 1 : -1, back = Math.floor(i / 2) % 3
    const x = next[side] + b.w / 2 + back * 1.5
    next[side] = back === 2 ? 8 : next[side] + (kind === 'banner' ? 1 : 0)
    sign(site, text, kind, k * x, z - 6 - back * 9 - (i > 11 ? 4 : 0), { ...look, yaw: south + k * -0.22, y: kind === 'label' ? 3.6 : kind === 'tape' || kind === 'note' ? 1.9 : kind === 'paper' ? 1.2 : 0 })
    yield
  }
}

const COLOURS: readonly RGB[] = [hex(0xe0523f), hex(0x3f8fd8), hex(0xf0b32c), hex(0x4aa35a)]
/** Four wooden pegs who read the wall aloud. What they say is the page's. */
export const PEGS: readonly V3[] = [[-7.4, 0, NORTH - 27], [-5.2, 0, NORTH - 28.6], [5.6, 0, NORTH - 28.4], [8, 0, NORTH - 27]]
const pegs: Actor<{ hop: number }> = {
  id: 'pegs', at: [0, 0, NORTH - 28], wakes: 90,
  begin: () => ({ hop: 0 }),
  step(me, s) { me.hop = s.tick },
  heard(me, s) { me.hop = s.tick },
  body: () => PEGS.map((o) => ({ shape: 'post', f: turned(add(o, [0, 0.8, 0]), 0), half: [0.4, 0.8, 0.4], floor: 'wood' as const, bounce: 0.4 })),
  draw(me, sink, s) {
    PEGS.forEach((o, i) => {
      const t = (me.hop / 60 + i * 0.37) % 1.5, up = t < 0.35 ? 1.4 * t * (0.35 - t) * 5 : 0
      const yaw = Math.atan2(-(s.ride.at[2] - o[2]), s.ride.at[0] - o[0])
      const f = turned(add(o, [0, up, 0]), yaw), c = COLOURS[i], high = [1.7, 1.25, 1.55, 1.9][i]
      const ring = (y: number, r: number, paint?: RGB) => ({ o: add(f.o, f.y, y * high), x: f.x, z: f.z, rx: r, rz: r, c: paint })
      tube(sink, [ring(0, 0.4), ring(0.5, 0.33), ring(0.6, 0.2), ring(0.62, 0.3), ring(0.8, 0.36), ring(0.95, 0.26), ring(1, 0.05)], { c, segs: 14 })
      for (const k of [-1, 1]) ball(sink, { ...f, o: add(add(f.o, f.y, high * 0.82), add([f.x[0] * 0.33, f.x[1] * 0.33, f.x[2] * 0.33], f.z, k * 0.13)) }, [0.045, 0.07, 0.05], INK, 0, 6)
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
        if (!small && (TITLES as readonly string[]).includes(kind)) return void title(site, rows, kind as TitleKind, { x: 0, z: START + 26, yaw: south, seed: 4 })
        const b = board(text, kind as BoardKind)
        sign(site, text, kind as BoardKind, 3, START + 32, { yaw: south - 0.1, y: kind === 'label' ? b.h + 1.6 : ['tape', 'note'].includes(kind) ? 2.6 : kind === 'paper' ? 1.4 : 0 })
      }),
      ...STOPS.map(([id, file, words, kind, update], i) => place(id, file, i + 1, function* (site) {
        const z = START - LONG * i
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
        site.actor(pegs)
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
