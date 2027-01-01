// tsx src/streamer/world/alp/folk/passengers.check.ts [who]: somebody picks each of the five up and takes him home, steering along the paths as a beginner does. Does he get on, how long does it take, how often do they fall,
// is he there, and does he still live there half a minute later? And three times each: over the edge of his balance half way, does he have him again?
import { game } from '../../games/alp'
import { goalOf, liftsOf, meOf } from '../../isle/lift'
import { onTheWay } from '../../isle/route'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { beginFall } from '../../ride/fall'
import type { Input, State, V3 } from '../../types'

const only = process.argv[2], w = buildNow(game.map), turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
let wrong = 0
for (const { id, lift: l } of liftsOf(w)) {
  if (only && only !== id) continue
  for (const falls of [0, 1]) {
    const s: State = create(w, { ride: 'wheel', seed: 3 + falls, bugs: [], at: w.spots[`alp.${id}`]!, found: ['cowboy'] }) // not where the game begins: there he is asleep (games/alp/wake.ts)
    s.game = game.begin(s, w, 0, undefined)
    const go = (i: Input): void => { step(w, s, i); game.step(s.game as never, s, w, i) }
    for (let t = 0; t < 3; t++) go({ drive: 0, lean: 0, jump: false, squeak: false })
    const me = () => meOf(s, id)!, wait = me().at, a = 0.9, x = wait[0] + Math.cos(a) * 18, z = wait[2] + Math.sin(a) * 18
    Object.assign(s.ride, { at: [x, w.solid.under(x, wait[1] + 20, z)?.y ?? wait[1], z], yaw: Math.atan2(z - wait[2], wait[0] - x) })
    let on = 0, fell = 0, again = 0, stuck = 0, back = 0, was = s.ride.at
    const goal = w.spots[l.to as string]!.at
    for (let t = 0; t < 60 * 150 && me().does !== 'there'; t++) {
      if (me().does === 'rides' && !on) on = t || 1
      if (falls && on && !fell && t > on + 240) { fell = t; beginFall(w, s, 'tip') }
      if (fell && !again && t > fell + 30 && me().does === 'rides') again = t
      // To him first; then along the paths, eight metres ahead, slower in a bend; and from fifty metres on straight there, for then one sees it.
      const seeks = me().does !== 'rides', p = seeks ? me().at : flat(s.ride.at, goal) < 50 ? goal : onTheWay(w, s.ride.at, goal, 8), off = turn(Math.atan2(s.ride.at[2] - p[2], p[0] - s.ride.at[0]) - s.ride.yaw), v = s.ride.v, want = Math.abs(off) > 0.9 ? 3 : seeks ? 6 : 8.5
      if (t % 60 === 0) { stuck = flat(s.ride.at, was) < 1 && !s.fall && !s.held ? stuck + 1 : 0; was = s.ride.at; if (stuck > 2) [back, stuck] = [70, 0] }
      go(back-- > 0 ? { drive: -1, lean: 0.4, jump: false, squeak: false } : { drive: v < want ? 1 : v > want + 2 ? -1 : 0, lean: Math.max(-1, Math.min(1, -off * 2.2)), jump: false, squeak: false })
    }
    const took = s.tick, there = me().does === 'there'
    for (let t = 0; t < 1800; t++) go({ drive: t < 300 ? -1 : 0, lean: 0, jump: false, squeak: false })
    const lives = me().does === 'there' && flat(me().at, goalOf(w, l, s) ?? goal) < 14, good = !!on && there && lives && (!falls || !!again)
    if (!good) wrong++
    console.log(`${id.padEnd(9)} ${falls ? 'with a fall ' : 'without one '} ${on ? `on after ${(on / 60).toFixed(1)} s` : 'NEVER GETS ON'}, ${falls ? (again ? `up again after ${((again - fell) / 60).toFixed(1)} s, ` : 'IS LOST AFTER THE FALL, ') : ''}${there ? `home after ${(took / 60).toFixed(0)} s` : `NOT HOME, ${flat(s.ride.at, goal).toFixed(0)} m from it`}, ${lives ? 'lives there' : `IS NOT THERE (${me().does}, ${flat(me().at, goal).toFixed(0)} m)`}`)
  }
}
console.log(wrong ? `${wrong} WRONG` : 'all of them are home')
process.exit(wrong ? 1 : 0)
