// What each way of running the agents buys: points a second of stream and dollars a point, one terminal kept busy for
// a whole stream by a player, every harness in Regular and in fast mode (sim/options.ts), counted over the jobs the
// stream finished (the one midnight cuts off finishes the next day, so it is left out). The rule: no option is
// beaten on both price and speed by another the player owns at the same time (w3e-open economy: a raw prompt in fast
// mode was both slower and dearer than SWARM IT in Regular, $20.60 a point at 1.29 points a second against $17.00 at
// 1.32). A harness with other cards in it (LOCK IN and COOK IT have a Planner) is a choice of cards, which trade on
// bugs too, not a step up in spend; it is printed for comparison.
//   npx tsx scripts/balance/streamer-options.ts [seeds] [players] [cap]
//   npx tsx scripts/balance/streamer-options.ts 41,42,43,44,45,46 average,keys,best 8
// players: sim/bot.ts PROFILES that code, each with its own stream and hands (a keys player shares one keyboard
// between the Say box and the prompts). cap: the worker cap the player owns (4, 8, 16 or 32).
// FAST=2x2.5 tries fast mode's speed and spend a second without editing the tuning.
import { PROFILES } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { beaten, measureOption } from '../../src/streamer/sim/options'
import type { OptionMeasure, OptionSpell } from '../../src/streamer/sim/options'
import { AGENTS } from '../../src/streamer/sim/systems/agents'

const arg = (i: number, d: string): string => process.argv[i] ?? d
const seeds = arg(2, '41,42,43,44,45,46').split(',').map(Number)
const players = arg(3, 'average,keys,best').split(',')
const cap = Number(arg(4, '8'))
if (process.env.FAST) [AGENTS.fastSpeed, AGENTS.fastCost] = process.env.FAST.split('x').map(Number) as [number, number]

/** The spend steps: the bare prompt and the swarms, each in Regular and fast. */
const STEPS: OptionSpell[] = ['raw', 'SWARM IT', 'CRANK IT']
/** Harnesses with a Planner, for comparison. */
const CARDS: OptionSpell[] = ['LOCK IN', 'COOK IT']

const ALL = PROFILES as Record<string, BotProfile>
const show = (rows: OptionMeasure[]): void => {
  for (const r of [...rows].sort((a, b) => a.perPoint - b.perPoint))
    console.log(`${r.option.padEnd(18)} ${r.perPoint.toFixed(2).padStart(8)} ${r.perSec.toFixed(2).padStart(9)}`)
}

for (const name of players) {
  const player = ALL[name]
  if (!player) throw new Error(`no profile ${name}`)
  const measure = (spells: OptionSpell[]): OptionMeasure[] =>
    spells.flatMap((spell) => [false, true].map((fast) => measureOption(player, { spell, fast }, cap, seeds)))
  const steps = measure(STEPS)
  console.log(`\n${name}, cap ${cap}, seeds ${seeds.join(',')}, fast ${AGENTS.fastSpeed}x speed ${AGENTS.fastCost}x spend`)
  console.log('option              $/point   points/s')
  show(steps)
  const lost = beaten(steps)
  console.log(lost.length === 0 ? 'every step up in price buys speed' : lost.map((x) => `${x.option} is beaten by ${x.by}`).join('\n'))
  console.log('with a Planner:')
  show(measure(CARDS))
}
