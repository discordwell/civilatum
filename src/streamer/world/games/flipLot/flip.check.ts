// vite-node src/streamer/world/games/flipLot/flip.check.ts: what the numbers of the lot come to, printed.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Car, Input, State } from '../../types'
import { game, type Evening } from '.'

const w = buildNow(game.map)
function fresh(): State {
  const s = create(w, { ride: 'stunt', seed: 1 })
  s.game = game.begin(s, w, 0)
  return s
}
function tick(s: State, key: Input) {
  const r = s.game as Evening
  step(w, s, game.input!(r, s, w, key))
  game.step(r, s, w, key)
}
const f = (n: number) => n.toFixed(1).padStart(6)

for (const [name, key] of [['W held', { drive: 1 }], ['nothing held', {}]] as const) {
  console.log(`\n-- down the deck, ${name}`)
  const s = fresh()
  let air = false, on = 0
  for (let i = 0; i < 60 * 16; i++) {
    const r = s.game as Evening, c = s.ride as Car
    const p = r.press
    tick(s, i < 40 ? { drive: 1 } : key)
    if (!p && r.press) console.log(`${f(s.tick / 60)} s  touches the ${r.press.on} on its ${r.press.down} at x ${f(c.at[0])} z ${f(c.at[2])}, down ${f(r.press.hard)} up ${f(r.press.up)}, on at ${f(Math.hypot(r.press.v[0], r.press.v[2]))}`)
    if (!air && c.air > 4 && !r.press) { on = s.tick; console.log(`${f(s.tick / 60)} s  off the ground at x ${f(c.at[0])} y ${f(c.at[1])}, ${f(c.v)} m/s, up ${f(c.vy)}`) }
    air = c.air > 4
    if (s.fall) { console.log(`${f(s.tick / 60)} s  thrown out at x ${f(c.at[0])}`); break }
  }
  void on
}
