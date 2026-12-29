// node node_modules/tsx/dist/cli.mjs src/streamer/world/games/carGame/carGame.check.ts [rounds, 3 or 4-4] [bot|hold|late] [bugs]: plays rounds without a picture and
// says how long each lane took, what he hit, and what he said. `hold` keeps W down and does
// nothing else; `late` is a beginner: W all the time, A or D all the way or not at all, a quarter of a second late.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input } from '../../types'
import { game } from '.'
import { mapOf } from './map'
import type { Rules } from './state'

const [rounds = '3', how = 'bot', bugs = ''] = process.argv.slice(2)
const [a, b] = rounds.includes('-') ? rounds.split('-').map(Number) : [1, Number(rounds)]
for (let round = a! - 1; round < b!; round++) {
  const w = buildNow(mapOf(round))
  for (const seed of (process.env.SEEDS ?? '1,2').split(',').map(Number)) {
    const s = create(w, { ride: 'card', seed, bugs: bugs.split(',').filter(Boolean) })
    s.game = game.begin(s, w, round, undefined)
    const r = s.game as Rules
    const said = new Map<string, number>()
    const greens: string[] = []
    const seen = new Set<string>()
    const wants: number[] = []
    let [cost, ticks, off, thrown] = [0, 0, 0, 0]
    for (let t = 0; t < 60 * 200 && !(r.scene === 'won' && s.tick - r.since > 420); t++) {
      const own = game.bot(r, s, w)
      if (how === 'late' && t > 60) r.steers = true
      wants.push(Math.abs(own.lean ?? 0) > 0.3 ? Math.sign(own.lean!) : 0)
      const keys: Input = how === 'hold' ? { drive: 1 } : how === 'late' ? { drive: 1, lean: wants.at(-15) ?? 0 } : own
      const from = performance.now()
      const input = game.input!(r, s, w, keys)
      if (!game.holds!(r, s)) step(w, s, input)
      game.step(r, s, w, input)
      cost += performance.now() - from
      ticks++
      if (r.greens > greens.length) greens.push((r.time / 60).toFixed(1))
      for (const m of s.moments) if (m.tick === s.tick) {
        said.set(m.kind, (said.get(m.kind) ?? 0) + 1)
        if (m.kind === 'off') off++
        if (m.kind === 'thrown') thrown++
      }
      if (r.mouth.word && !seen.has(r.mouth.kind)) seen.add(r.mouth.kind)
      if (![...s.ride.at, s.ride.v].every(Number.isFinite)) throw new Error(`round ${round}: he is nowhere at tick ${s.tick}`)
    }
    console.log(`round ${round + 1} seed ${seed}: ${r.scene} ${(r.time / 60).toFixed(1)} s, greens at ${greens.join(' ')}, boxes ${r.boxes}, bites ${r.bites}, over the edge ${off}, thrown ${thrown}, ${(cost / ticks).toFixed(3)} ms a tick, state ${JSON.stringify(s).length} B`)
    if (seed === 1) console.log('  said', [...seen].join(' '), '\n  moments', [...said].map(([k, n]) => `${k} ${n}`).join(', '))
  }
}
