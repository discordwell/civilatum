import type { Thing } from '../kit'
import * as can from './can'
import * as crumbs from './crumbs'
import * as desk from './desk'
import * as drawer from './drawer'
import * as ears from './ears'
import * as fasteners from './fasteners'
import * as metal from './metal'
import * as mouse from './mouse'
import * as paper from './paper'
import * as sewing from './sewing'
import * as stationery from './stationery'
import * as wood from './wood'

// Things everybody has held in a hand, at their true size: he is eight centimetres high, so a metre of ours is six centimetres. Each rests on y = 0, x along it.
// `smalls.mug` is a Prop for site.put; loose(smalls.die, physics) makes one to knock about. How one is made: form.ts. How they look: ?game=streamer&only=world-small.
// There is only one computerMouse on the island. Put it down once.

export { frameOf, lying, offStud, onStuds, rests } from './lying'
const isThing = (x: unknown): x is Thing => typeof x === 'object' && x !== null && 'far' in x && 'id' in x
/** All of them by name. */
export const smalls: Readonly<Record<string, Thing>> = Object.fromEntries([desk, stationery, paper, drawer, metal, sewing, wood, fasteners, crumbs, can, ears, mouse]
  .flatMap((m) => Object.values(m).flat()).filter(isThing).map((t) => [t.id.split('.').pop()!, t]))
