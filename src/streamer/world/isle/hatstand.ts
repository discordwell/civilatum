import { hex } from '../../deadwatch/ending/mesh'
import { at, block, gold, lathe, pink, puff, red, teal, white } from '../../roll/props/kit'
import { cone } from '../../roll/props/road'
import type { Hat } from '../types'

// Every hat by its name. Until job `hats` has drawn his thirty these few stand in for all of them.

const box: Hat = { id: 'box', tall: 0.42, weight: 0.6, draw: (s) => block(s, at(FLAT, [0, 0.2, 0]), [0.42, 0.24, 0.42], hex(0xd79a5f), 0.03) }
const FLAT = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as const
const STAND: readonly Hat[] = [
  box,
  { id: 'party', tall: 0.3, weight: 0.3, draw: (s) => lathe(s, FLAT, [[0, 0.3, teal], [0.24, 0.18, gold], [0.5, 0.06, teal], [0.66, 0.02]], teal, 10) },
  { id: 'cone', tall: 0.34, weight: 1, draw: (s) => cone(s, FLAT, 0.55) },
  { id: 'bowler', tall: 0.26, weight: 0.5, draw(s) {
    lathe(s, FLAT, [[0, 0.48], [0.05, 0.5], [0.06, 0.32, red], [0.14, 0.32]], hex(0x3b3350), 14)
    puff(s, at(FLAT, [0, 0.14, 0]), [0.32, 0.26, 0.32], hex(0x3b3350), 12)
  } },
  { id: 'cake', tall: 0.3, weight: 0.5, draw: (s) => lathe(s, FLAT, [[0, 0.36, pink], [0.16, 0.36, white], [0.3, 0.33]], pink, 12) },
]
const byId = new Map(STAND.map((h) => [h.id, h]))
const hash = (id: string): number => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
export const hatOf = (id: string): Hat => byId.get(id) ?? STAND[hash(id) % STAND.length]
