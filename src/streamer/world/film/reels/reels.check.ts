// node node_modules/tsx/dist/cli.mjs src/streamer/world/film/reels/reels.check.ts [film ...] : is each still told as it was played, how long is it, and where is its eye in a wall, under the
// ground, or he behind something.
import { GAMES } from '../../games'
import { buildNow } from '../../land/build'
import { towerHigh } from '../../ride/hats'
import { heightAt } from '../../solid'
import { Sink } from '../../../deadwatch/ending/mesh'
import type { Eye, Game, State, V3, World } from '../../types'
import { moves, seen, stands, type Chunk } from '../coarse'
import { FPS } from '../cut'
import { reel } from '../reel'
import { REELS } from './index'
import { directed } from './told'

/** Ten times a second: how much of him one sees, and how much of the picture something right before the lens takes, as the cameraman of C asks it (coarse.ts). */
const EVERY = 6, HID = 0.6, NEAR = 0.4, sink = new Sink(), still = new Map<World, Map<string, Chunk>>()
function before(w: World, game: Game, s: State, e: Eye, shape: number): string {
  if (!still.has(w)) still.set(w, new Map())
  const { ride, fall } = s, up = !fall && ride.kind === 'wheel' ? ride.up : [0, 1, 0], foot = fall ? fall.him.at : ride.at, high = fall ? 1.2 : 3.4 + Math.min(2, towerHigh(s))
  const { hid, near } = seen(e, [...stands(w, foot, 45, still.get(w)!), ...moves(w, game, s, e, sink, new Set())], { foot: [foot[0], foot[1] - (fall ? 0.6 : 0), foot[2]], top: up.map((u, k) => foot[k]! + u * high) as unknown as V3, half: 0.7, under: fall ? 0 : 1.9 }, shape)
  return hid > HID ? `${Math.round(hid * 100)} % of him hidden` : near > NEAR ? `${Math.round(near * 100)} % of it right before the lens` : ''
}
const worlds = new Map<unknown, World>(), islands = new Map<string, { w: World; game: Game }>()
const names = process.argv.slice(2).filter((n) => REELS[n])
for (const name of names.length ? names : Object.keys(REELS)) {
  const d = REELS[name]!
  for (const r of Object.values(d.runs)) if (!islands.has(r.play ?? 'bigCheese')) {
    const game = await GAMES[r.play ?? 'bigCheese']!(), map = game.maps?.(0) ?? game.map
    if (!worlds.has(map)) worlds.set(map, buildNow(map))
    islands.set(r.play ?? 'bigCheese', { game, w: worlds.get(map)! })
  }
  const from = performance.now(), work = directed(d, (id) => islands.get(id)!)
  let x = work.next()
  while (!x.done) x = work.next()
  const f = x.value, told = reel(f), bad: string[] = []
  for (const shape of [16 / 9, 0.8]) {
    const line: string[] = []
    for (let n = 0; n < f.ticks.length; n += EVERY) {
      const what = before(f.tape.w, f.tape.game!, told.to(n), f.eye(n, shape), shape)
      if (what) line.push(`${(n / FPS).toFixed(1)} s ${what}`)
    }
    if (line.length) bad.push(`${shape < 1 ? 'upright: ' : ''}${line.slice(0, 14).join('; ')}${line.length > 14 ? ` and ${line.length - 14} more` : ''}`)
    let [was, since] = ['', 0]
    for (let n = 0; n <= f.ticks.length; n++) {
      let now = ''
      if (n < f.ticks.length) {
        const s = told.to(n), { at } = f.eye(n, shape), w = f.tape.w
        // What the arrow has cut out is not there.
        w.solid.heed?.(s.cuts)
        const land = heightAt(w.land, at[0], at[2]), him = s.fall?.him.at ?? s.ride.at, head = [him[0], him[1] + (s.fall ? 0.3 : 2.8), him[2]] as const
        now = land === land && at[1] < land + 0.25 && at[1] > land - 3 ? 'under the ground' : w.solid.touch(at, 0.3).length ? 'in something' : w.solid.ray(at, head, false, true) ? 'he is hidden' : ''
      }
      if (now === was) continue
      if (was && n - since > (was === 'he is hidden' ? 12 : 0)) bad.push(`${shape < 1 ? 'upright ' : ''}${(since / FPS).toFixed(2)} to ${(n / FPS).toFixed(2)} s ${was}`)
      ;[was, since] = [now, n]
    }
  }
  console.log(`${name.padEnd(10)} ${(f.length / FPS).toFixed(1)} s, ${f.cuts.length} takes, looked through in ${((performance.now() - from) / 1000).toFixed(1)} s${bad.length ? `\n   ${bad.join('\n   ')}` : ': all free'}`)
}
