import { box, hex, turned, type Frame } from '../../deadwatch/ending/mesh'
import type { MapDef, Place, Site } from '../types'
import { board, sign, type BoardKind, type BoardLook } from './boards'
import { KNOWN } from './glyphs'
import { write } from './hand'
import { TEXTS } from './texts'
import { title, type TitleKind } from './title'

// One long street with everything on it that can be written: `?game=streamer&only=world-signs`. He starts in the south and
// goes north through one title after another; beside the street stand the texts of the place each game became.

const LONG = 52, SOUTH = 200
const STOPS: readonly [place: string, words: string | readonly string[], kind: TitleKind, update?: string][] = [
  ['plate', ['CAR', 'GAME (1)'], 'card'],
  ['trail', 'TRAIL WEST', 'dots'],
  ['rally', 'CONE RALLY', 'cones', 'UPDATE 2: OTHER WAY'],
  ['flips', 'FLIP LOT', 'hop'],
  ['exit', 'LAST EXIT', 'cases'],
  ['coast', ['MOUSE', 'GAME (1)'], 'card', 'FINAL 2'],
  ['heap', ['BIG', 'CHEESE'], 'cheese', 'UPDATE 2: NOW WITH SNOW'],
]
const NORTH = SOUTH - 26 - LONG * STOPS.length
const north = Math.PI / 2, south = -Math.PI / 2

/** Sets them down on both sides of the street, in two rows each, turned a little towards whoever comes along. */
function* beside(site: Site, rows: readonly (readonly [string, BoardKind, BoardLook?])[], z: number) {
  const next = [[8, 8], [8, 8]]
  for (const [i, [text, kind, look]] of rows.entries()) {
    const b = board(text, kind, look)
    const side = i % 2, k = side ? 1 : -1, back = Math.floor(i / 2) % 3
    const x = next[side][0] + b.w / 2 + (kind === 'banner' ? 4 : 0)
    const at: [number, number] = [k * (x + back * 1.5), z - 6 - back * 9]
    sign(site, text, kind, ...at, { ...look, yaw: south + k * -0.22, y: kind === 'label' ? 3.6 : kind === 'tape' || kind === 'note' ? 1.9 : kind === 'paper' ? 1.2 : 0 })
    if (back === 2) next[side][0] = 8
    yield
  }
}

function* build(site: Site): Generator<void, void, void> {
  for (const [i, [place, words, kind, update]] of STOPS.entries()) {
    const z = SOUTH - 26 - LONG * i
    title(site, words, kind, { x: 0, z, yaw: south, update, seed: i + 3 })
    site.spot(place, 0, z + 24, north)
    yield
    yield* beside(site, TEXTS[place], z - 6)
  }
  yield* beside(site, TEXTS.island, NORTH + 12)
  // Every character there is, on one white wall, and the same from farther and farther away.
  site.draw((s) => {
    const south = (x: number, y: number, z: number): Frame => turned([x, y, z], 0)
    box(s, south(0, 7.5, NORTH - 40.2), [16, 7, 0.2], hex(0xf3f0ea), 27)
    const all = KNOWN.join('')
    const rows = [all.slice(10, 36), all.slice(36, 62), all.slice(0, 10) + all.slice(62, 78), all.slice(78)]
    rows.forEach((row, i) => write(s, south(0, 12.4 - i * 2, NORTH - 40), row, { high: 1, seed: i + 1 }))
    for (const far of [0, 1, 2] as const) write(s, south(0, 4.4 - far * 1.4, NORTH - 40), 'The quick brown mouse jumps over the lazy flamingo!', { high: 0.62, seed: 5 + far, far })
  }, { solid: true, floor: 'paper' })
  site.spot('hand', 0, NORTH - 20, north)
}

const yard: Place = { id: 'yard', file: 'everything i wrote', x: 0, z: 0, rx: 100, rz: 230, build }

export const signs: MapDef = {
  id: 'signs', half: 240, sea: null, places: [yard],
  land: () => 0,
  paint: (x) => (Math.abs(x) < 5 ? { floor: 'road', tint: [0.5, 0.52, 0.62] } : { floor: 'plate', tint: [0.71, 0.77, 0.82] }),
  weather: { top: [0.3, 0.68, 0.95], low: [0.88, 0.95, 0.98], sun: [-0.45, 0.75, 0.5], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [120, 520], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, SOUTH], yaw: north },
}
