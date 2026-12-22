// One run of one agent, played a few ways: what a first prompt's length, a steer, a nudge and slamming each buy.
//   npx tsx scripts/balance/prompting.ts
// Prints the output and efficiency of a 22 s run on seed 1 (efficiency: output per usage unit over the whole run, 100%
// being a lone agent's full prompt on course).
import { createGame, dispatch, step } from '../../src/sim/core'
import { PROMPTS } from '../../src/content/chatter'
import { TICK_SEC } from '../../src/sim/types'
import { takeTurn } from '../../src/sim/systems/agents/lifecycle'
import { efficiency } from '../../src/sim/systems/agents'

type Hands = (t: number, send: (chars: number) => void, turn: () => void) => void

function play(first: number, hands: Hands = () => {}): { out: number; eff: number } {
  const s = createGame(1, 'vibes')
  // Nobody else moves: no mail, pings or meetings, no hackers, no neighbour at the door, never Away.
  Object.assign(s.mods, { workLoad: 0, probeRate: 0, dropInRate: 0, autoPresence: true })
  s.work.meetings = s.work.meetings.filter((m) => m.state !== 'scheduled')
  s.mods.permissionRate = 0
  s.mods.wrongTurnRate = 0
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'home' })
  for (let i = 0; i < 30; i++) step(s, TICK_SEC)
  s.compute.accounts[0]!.cap = 1e9
  const a = s.agents.list[0]!
  const send = (chars: number) => {
    a.draft = PROMPTS.join(' ').slice(0, chars)
    dispatch(s, { type: 'agents/send', agentId: a.id })
  }
  send(first)
  const used0 = s.agents.usedToday
  let t = 0
  while (a.status === 'working' && t < 120) {
    hands(Math.round(t * 10) / 10, send, () => takeTurn(s, a))
    step(s, TICK_SEC)
    t += TICK_SEC
  }
  return { out: a.totalOutput, eff: efficiency(a.totalOutput, s.agents.usedToday - used0) ?? 0 }
}

const turnAt6: Hands = (t, _send, turn) => t === 6 && turn()
const steerAt = (late: number): Hands => (t, send, turn) => {
  if (t === 6) turn()
  if (t === 6 + late) send(24)
}
const rows: [string, { out: number; eff: number }][] = [
  ['24 chars, no wrong turn', play(24)],
  ['45 chars, no wrong turn', play(45)],
  ['90 chars, no wrong turn', play(90)],
  ['90 chars, wrong turn at 6 s, missed', play(90, turnAt6)],
  ['45 chars, wrong turn at 6 s, steered 1.5 s later', play(45, steerAt(1.5))],
  ['45 chars, wrong turn at 6 s, steered 5 s later', play(45, steerAt(5))],
  ['90 chars, a nudge at 6 s', play(90, (t, send) => t === 6 && send(24))],
  ['90 chars, a nudge every 20 s', play(90, (t, send) => t > 0 && t % 20 === 0 && send(24))],
  ['90 chars, a message every 10 s', play(90, (t, send) => t > 0 && t % 10 === 0 && send(24))],
  ['90 chars, slammed every 2 s', play(90, (t, send) => t > 0 && t % 2 === 0 && send(24))],
]
for (const [label, r] of rows) console.log(`${label.padEnd(48)} output ${r.out.toFixed(2).padStart(6)}   efficiency ${(r.eff * 100).toFixed(0).padStart(4)}%`)
