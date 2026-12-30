import type { Thing } from '../kit'
import * as can from './can'
import * as desk from './desk'
import * as ears from './ears'
import * as fasteners from './fasteners'
import * as matches from './matches'
import * as metal from './metal'
import * as mouse from './mouse'
import * as sewing from './sewing'
import * as stationery from './stationery'
import * as wood from './wood'

// Things everybody has held in a hand, at their true size: he is eight centimetres high, so a metre of ours is six centimetres. Each rests on y = 0, x along it.
// Whoever lays them out looks at world/small/lay.ts, and at ?game=streamer&only=world-small.

const isThing = (x: unknown): x is Thing => typeof x === 'object' && x !== null && 'far' in x && 'id' in x
/** All of them by name. */
export const smalls: Readonly<Record<string, Thing>> = Object.fromEntries([can, desk, ears, fasteners, matches, metal, mouse, sewing, stationery, wood].flatMap((m) => Object.values(m).flat()).filter(isThing).map((t) => [t.id.split('.').pop()!, t]))
export * from './can'
export * from './desk'
export * from './ears'
export * from './fasteners'
export * from './matches'
export * from './metal'
export * from './mouse'
export * from './sewing'
export * from './stationery'
export * from './wood'
