// node node_modules/tsx/dist/cli.mjs src/streamer/world/film/film.check.ts [seconds] : what remembering costs, and whether it is told again exactly.
import { registerHooks } from 'node:module'
import { isDeepStrictEqual } from 'node:util'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { diceOf } from '../ride/dice'
import { create, step } from '../ride/engine'
import { pilot } from '../land/pilot'
import type { Input } from '../types'
import { forget, remember, tape } from './memory'
import { replay } from './replay'

// Some games bring a stylesheet: here nobody sees it. They are fetched further down, after this.
registerHooks({ load: (url, context, next) => (/\.css(\?|$)/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, context)) })

const seconds = Number(process.argv[2] ?? 120)
for (const id of (process.argv[3] ?? 'bigCheese,coneRally,lastExit').split(',')) {
  const game = await GAMES[id]!()
  const w = buildNow(game.maps?.(0) ?? game.map)
  for (const [who, spot] of [['pilot', 'start'], ['mash', 'flips.gate'], ['mash', 'trail.gate'], ['pilot', 'heap.gate'], ['mash', 'coast.gate'], ['pilot', 'heap.top'], ['mash', 'plate.view'], ['mash', 'runner.gate'], ['pilot', 'runner.gate'], ['mash', 'ring.table'], ['mash', 'heap.home']] as const) {
    if (spot !== 'start' && !w.spots[spot]) continue
    const s = create(w, { ride: game.ride, seed: 5, at: w.spots[spot], found: ['box', 'party'] })
    s.game = game.begin(s, w, 0)
    game.key?.(s.game, 'w', s, w)
    const dice = diceOf(3, who)
    const auto = pilot()
    let [left, keys]: [number, Input] = [0, {}]
    forget()
    let [cost, most, plain] = [0, 0, 0]
    for (let i = 0; i < seconds * 60; i++) {
      if (who === 'pilot' && game.ride === 'wheel') keys = auto(w, s)
      else if (who === 'pilot') keys = game.bot(s.game, s, w)
      else if (left-- <= 0) (left = 6 + Math.floor(dice() * 50)), (keys = { drive: dice() < 0.8 ? 1 : -0.4, lean: Math.round(dice() * 2 - 1) * (dice() < 0.5 ? 1 : 0.4), jump: dice() < 0.4, squeak: dice() < 0.2 })
      keys = { drive: 0, lean: 0, jump: false, squeak: false, ...keys }
      const a = performance.now()
      const input = game.input?.(s.game, s, w, keys) ?? keys
      if (!game.holds?.(s.game, s)) step(w, s, input)
      game.step(s.game, s, w, input)
      const b = performance.now()
      remember(w, game, s, keys)
      const c = performance.now()
      plain += b - a
      cost += c - b
      most = Math.max(most, c - b)
    }
    const t = tape()!
    const from = performance.now()
    let wrong = 0
    const r = replay({ ...t, taken: t.taken.filter((x, i) => !i || x.must) }, t.from)
    const first = r.s.tick
    while (r.next());
    if (r.s.tick !== t.to || !r.true) wrong = r.s.tick
    const took = performance.now() - from
    const same = isDeepStrictEqual(JSON.parse(JSON.stringify(r.s)), JSON.parse(JSON.stringify(s)))
    const other = same || t.old ? [] : differs(JSON.parse(JSON.stringify(r.s)), JSON.parse(JSON.stringify(s)), '')
    console.log(`${id} ${who} from ${spot}: a tick ${(plain / seconds / 60).toFixed(3)} ms, remembering ${(cost / seconds / 60).toFixed(4)} ms, the longest ${most.toFixed(2)}; copies ${t.taken.length} of ${Math.round(JSON.stringify(s).length / 1000)} kB; told again from ${first} to ${r.s.tick} in ${took.toFixed(0)} ms, ${wrong ? `WRONG at ${wrong}` : t.old ? 'the same way, up to a place of which nothing can be told' : same ? 'exactly' : 'the same way, but not all of it'} ${other.slice(0, 6).join(', ')}`)
  }
}

function differs(a: unknown, b: unknown, path: string): string[] {
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return a === b ? [] : [`${path} ${String(a).slice(0, 30)} / ${String(b).slice(0, 30)}`]
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => differs((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`))
}
