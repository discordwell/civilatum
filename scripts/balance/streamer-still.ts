// How long chat gives a stream on which nothing happens: interest second by second from 40, on day 6, on keys and without a word
// said, for everything he can put on and leave. Somebody who stops to think has to have time to see it fall, read why, and do something.
//   npx tsx scripts/balance/streamer-still.ts
import { dispatch, step } from '../../src/streamer/sim/core'
import { fixtureState } from '../../src/streamer/sim/fixtures'
import { deadwatchHands, playDeadwatch } from '../../src/streamer/sim/systems/deadwatch/play'
import type { PaneId } from '../../src/streamer/sim/systems/desk/types'
import { TICK_SEC } from '../../src/streamer/sim/types'
import type { GameState } from '../../src/streamer/sim/types'

const AT = [5, 10, 15, 20, 30, 45, 60]
const every = (sec: number, last = Infinity) => (s: GameState, t: number): void => {
  if (t < last && Math.round(t / TICK_SEC) % Math.round(sec / TICK_SEC) === 0) dispatch(s, { type: 'gacha/spin', count: 1 })
}
const hands = deadwatchHands('ordinary', 1)

const CASES: [name: string, air: PaneId[] | null, focus: PaneId | null, does?: (s: GameState, t: number) => void][] = [
  ['nothing at all: code and his own game', null, null],
  ['the machine, no ball', ['gacha'], 'gacha'],
  ['the machine, and a letter open', ['gacha'], 'inbox'],
  ['the machine, four balls and then none', ['gacha'], 'gacha', every(1, 4)],
  ['the machine, a ball every 8 s', ['gacha'], 'gacha', every(8)],
  ['the machine, a ball every 4 s', ['gacha'], 'gacha', every(4)],
  ['the machine, a ball a second', ['gacha'], 'gacha', every(1)],
  ['half machine half code, a ball every 8 s', ['gacha', 'term:1'], 'gacha', every(8)],
  ['Deadwatch, nobody at it', ['deadwatch'], 'chat', (s) => playDeadwatch(hands, TICK_SEC, 'away').forEach((r) => dispatch(s, r))],
  ['his own game, driving itself', ['roblox'], 'roblox'],
  ['nothing on the stream', [], 'chat'],
]

console.log(`| on the stream | ${AT.map((t) => `${t} s`).join(' | ')} | 0 after |\n|${' --- |'.repeat(AT.length + 2)}`)
for (const [name, air, focus, does] of CASES) {
  const s = fixtureState('midRun')
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  if (air) Object.assign(s.desk, { air, faceFills: false })
  if (focus) s.desk.focus = focus
  s.audience.interest = 40
  const seen: string[] = []
  let zero = ''
  for (let i = 0; i < 1200 && !zero; i++) {
    does?.(s, i * TICK_SEC)
    step(s, TICK_SEC)
    if (AT.includes((i + 1) * TICK_SEC)) seen.push(s.audience.interest.toFixed(0))
    if (s.audience.interest < 1) zero = `${Math.round((i + 1) * TICK_SEC)} s`
  }
  console.log(`| ${name} | ${AT.map((_, i) => seen[i] ?? '').join(' | ')} | ${zero || 'never'} |`)
}
