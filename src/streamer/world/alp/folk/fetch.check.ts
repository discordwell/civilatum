// tsx src/streamer/world/alp/folk/fetch.check.ts: twelve times over the edge, from all round the alp, with somebody on top; he jumps, for by himself he stops there (ride/onward.ts): does she bring him back to a path each time, how long is he away, and
// is everybody still there who was with him?
import { MAPS } from '../../maps'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { game } from '../../games/alp'
import { liftsOf, meOf } from '../../isle/lift'
import { edge } from '../height'
import type { State } from '../../types'
import type { DawMe } from './fetch'

void MAPS
const w = buildNow(game.map)
let wrong = 0
const turns = Array.from({ length: 12 }, (_, i) => -20 + (i * 215) / 11)
for (const [i, deg] of turns.entries()) {
  const a = (deg * Math.PI) / 180
  let far = 0
  while (edge(Math.cos(a) * (far + 4), Math.sin(a) * (far + 4)) > 14) far += 4
  const x = Math.cos(a) * far, z = Math.sin(a) * far, s: State = create(w, { ride: 'wheel', seed: i + 1, bugs: [], at: { at: [x, w.solid.under(x, 200, z)?.y ?? 0, z], yaw: -a }, found: ['cowboy'] })
  s.game = game.begin(s, w, 0, undefined)
  s.safe = { at: s.ride.at, yaw: 0 }
  const id = ['snail', 'frog', 'hedgehog', 'dormouse', 'marmot'][i % 5]!
  for (let t = 0; t < 3; t++) step(w, s, { drive: 0, lean: 0, jump: false, squeak: false })
  Object.assign(meOf(s, id)!, { does: 'rides', nth: 0, since: s.tick, rode: s.tick, at: s.ride.at })
  let over = 0, home = 0
  for (let t = 0; t < 60 * 24 && !home; t++) {
    step(w, s, { drive: s.cast.jackdaw && (s.cast.jackdaw as DawMe).times ? 0 : 1, lean: 0, jump: (i % 3 === 1 || edge(s.ride.at[0], s.ride.at[2]) < 9) && t % 40 < 20, squeak: false })
    const me = s.cast.jackdaw as DawMe
    if (!over && edge(s.ride.at[0], s.ride.at[2]) < 0) over = s.tick
    if (me.times && me.does === 'looks') home = s.tick
  }
  for (let t = 0; t < 240; t++) step(w, s, { drive: 0, lean: 0, jump: false, squeak: false })
  const p = s.ride.at, stands = home > 0 && !s.held && edge(p[0], p[2]) > 8 && p[1] > 5, him = meOf(s, id)!, there = edge(him.at[0], him.at[2]) > 0 && him.at[1] > 5
  if (!stands || !there) wrong++
  console.log(`${deg.toFixed(0).padStart(4)} degrees, ${id.padEnd(9)} ${stands ? 'is back' : 'IS NOT BACK'} ${over && home ? ((home - over) / 60).toFixed(1) : '-'} s after the edge, ${edge(p[0], p[2]).toFixed(0)} m from it; ${id} ${there ? him.does : `IS GONE (${him.does} ${him.at.map((v) => v.toFixed(0))})`}`)
}
void liftsOf
console.log(wrong ? `${wrong} OF ${turns.length} WRONG` : 'all of them are back')
process.exit(wrong ? 1 : 0)
