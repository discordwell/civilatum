import { ALP } from '../../alp/stuff'
import type { State, World } from '../../types'
import type { Under } from '../floors'
import type { AlpFloor } from './floors'
import { gravelAt } from './where'

// What is under him on the alp, for his ears: what one sees there is what one hears. Whoever builds something says what it is made of (`ALP.shingle`), and it clatters by itself. Only where nothing is known of the stuff the ride's own word for the floor counts, and where he is.

const OF: Partial<Record<number, AlpFloor>> = {
  [ALP.beam]: 'board', [ALP.board]: 'board', [ALP.cut]: 'board', [ALP.bark]: 'board', [ALP.horn]: 'board', [ALP.shingle]: 'shingle', [ALP.rock]: 'rock', [ALP.wall]: 'rock', [ALP.clay]: 'flag', [ALP.flag]: 'flag', [ALP.soil]: 'earth',
  [ALP.moss]: 'moss', [ALP.leaf]: 'turf', [ALP.petal]: 'moss', [ALP.stalk]: 'turf', [ALP.skin]: 'hide', [ALP.straw]: 'hay', [ALP.rope]: 'hay', [ALP.wool]: 'moss', [ALP.feather]: 'moss', [ALP.fur]: 'hide', [ALP.hide]: 'hide',
  [ALP.tin]: 'tin', [ALP.brass]: 'tin', [ALP.iron]: 'tin', [ALP.snow]: 'snow',
}
export function groundUnder(s: State, w: World): Under {
  const { floor, at: [x, y, z] } = s.ride, there = s.rail || s.ride.air ? null : w.solid.under(x, y + 0.6, z)
  const own = there?.stuff !== undefined && Math.abs(there.y - y) < 0.8 ? OF[there.stuff] : undefined
  if (own) return own
  switch (floor) {
    case 'grass': return s.place === 'wood' ? 'moss' : 'turf'
    case 'dirt': return 'earth'
    case 'stone': return gravelAt(x, z) ?? (s.place === 'yard' ? 'flag' : 'rock')
    case 'wood': return 'board'
    case 'metal': return 'tin'
    // Whoever lives and lets him ride on his back.
    case 'cloth': return 'hide'
    case 'sand': return s.place === 'rocks' ? 'snow' : 'gravel'
    case 'cloud': return 'moss'
    default: return floor
  }
}
