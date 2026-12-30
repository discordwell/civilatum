import type { Thing } from '../kit'
import * as can from './can'
import * as desk from './desk'
import * as ears from './ears'
import * as mouse from './mouse'

// Things everybody has held in a hand, at their true size: he is eight centimetres high, so a metre of ours is six centimetres. Each rests on y = 0, x along it.
// Whoever lays them out looks at world/small/lay.ts, and at ?game=streamer&only=world-small.

const { keycaps, ...rest } = desk
const isThing = (x: unknown): x is Thing => typeof x === 'object' && x !== null && 'far' in x && 'id' in x
/** All of them by name. */
export const smalls: Readonly<Record<string, Thing>> = Object.fromEntries([...[rest, can, ears, mouse].flatMap((m) => Object.values(m)).filter(isThing), ...keycaps].map((t) => [t.id.split('.').pop()!, t]))
export * from './can'
export * from './desk'
export * from './ears'
export * from './mouse'
