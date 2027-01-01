// tsx src/streamer/world/games/alp/eyes.check.ts [rides] [seconds] [first] [spot]     Eight at once: for k in 0 1 2 3 4 5 6 7; do tsx ... 50 40 $((k*50)) & done; wait
// Rides from many places of the alp with W held and somebody who leans at random, so that he falls off whatever there is to fall off. Says where the eye he is seen with is no number, or looks along its own "up": there the picture is
// black, and everything on the alp is drawn for it. Found with it: one fall in twenty, off the roof of the hut (2027-01-01).
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import type { State, V3 } from '../../types'
import { game, type Rules } from '.'

const [rides = '30', seconds = '30', first = '0', only] = process.argv.slice(2), SHAPE = Number(process.env.SHAPE ?? 1.6), w = buildNow(game.map)
const ids = Object.keys(w.spots).filter((id) => (only ? id === only : /\.(view|ridge|again)$/.test(id)))
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], f = (p: V3): string => p.map((v) => v.toFixed(1)).join(' ')
let [looks, falls, bad] = [0, 0, 0]
for (let n = Number(first); n < Number(first) + Number(rides); n++) {
  const spot = w.spots[ids[n % ids.length]!]!, s: State = create(w, { seed: n + 1, ride: 'wheel', at: spot }), r = (s.game = game.begin(s, w, 0, { bells: ['yard'], at: [...spot.at, spot.yaw] })) as Rules
  s.ride.yaw = spot.yaw
  let x = (n * 7919 + 13) % 2147483647, lean = 0, told = false
  const dice = (): number => (x = (x * 48271) % 2147483647) / 2147483647
  for (let t = 1; t <= Number(seconds) * 60; t++) {
    if (t % 50 === 0) lean = n % 3 ? Math.round(dice() * 2 - 1) : 0
    const keys = game.input!(r, s, w, { drive: 1, lean })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (s.fall?.tick === s.tick) falls++
    if (t % 2) continue
    looks++
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), way = sub(e.aim, e.at), long = Math.hypot(...way)
    if ([...e.at, ...e.aim, ...e.up, e.wide].every(Number.isFinite) && long > 0.05 && Math.hypot(...cross(way, e.up)) / long / Math.hypot(...e.up) > 0.02) { told = false; continue }
    bad++
    if (!told) console.log(`${ids[n % ids.length]} ride ${n} tick ${t}: eye ${f(e.at)}, aim ${f(e.aim)}, up ${f(e.up)}, wide ${e.wide.toFixed(2)}; he ${f(s.ride.at)}${s.fall ? `, ${s.fall.kind} ${s.tick - s.fall.tick} ticks ago, ${f(s.fall.him.at)}` : ''}`)
    told = true
  }
}
console.log(`rides ${first} on: ${looks} looks, ${falls} falls, ${bad} without an eye`)
