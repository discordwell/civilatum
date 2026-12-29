import { box, hex, turned, type Frame } from '../../deadwatch/ending/mesh'
import type { MapDef, Place, Site } from '../types'
import { KNOWN } from './glyphs'
import { write } from './hand'

// Where everything that can be written stands about, to be looked at and rolled through: `?game=streamer&only=world-signs`.

const south = (x: number, y: number, z: number): Frame => turned([x, y, z], 0)

function* build(site: Site): Generator<void, void, void> {
  // Every character there is, on one white wall, and the same from far away.
  site.draw((s) => {
    box(s, south(0, 7.5, -30.2), [16, 7, 0.2], hex(0xf3f0ea), 27)
    const all = KNOWN.join('')
    const rows = [all.slice(10, 36), all.slice(36, 62), all.slice(0, 10) + all.slice(62, 78), all.slice(78)]
    rows.forEach((row, i) => write(s, south(0, 12.4 - i * 2, -30), row, { high: 1, seed: i + 1 }))
    write(s, south(0, 4.4, -30), 'The quick brown mouse jumps over the lazy flamingo!', { high: 0.62, seed: 5 })
    write(s, south(0, 3, -30), 'The quick brown mouse jumps over the lazy flamingo!', { high: 0.62, seed: 6, far: 1 })
    write(s, south(0, 1.6, -30), 'The quick brown mouse jumps over the lazy flamingo!', { high: 0.62, seed: 7, far: 2 })
  }, { solid: true, floor: 'paper' })
  yield
  site.spot('hand', 0, -14, Math.PI / 2)
}

const yard: Place = { id: 'yard', file: 'everything i wrote', x: 0, z: 0, rx: 90, rz: 90, build }

export const signs: MapDef = {
  id: 'signs', half: 120, sea: null, places: [yard],
  land: () => 0,
  paint: () => ({ floor: 'plate', tint: [0.71, 0.77, 0.82] }),
  weather: { top: [0.3, 0.68, 0.95], low: [0.88, 0.95, 0.98], sun: [-0.45, 0.75, 0.5], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [120, 520], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, 40], yaw: Math.PI / 2 },
}
