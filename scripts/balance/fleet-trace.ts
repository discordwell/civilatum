// Where does a profile's fleet time and money go? One bot game, one line per day: agent statuses (agent-seconds
// per second), output by target, issue drag, slop keep, mods, usage per account, then the day's money ledger.
//   npx tsx scripts/balance/fleet-trace.ts <profile> [seed] [days] [realism]
import { createGame, dispatch, step } from '../../src/sim/core'
import { TICK_SEC } from '../../src/sim/types'
import type { Realism } from '../../src/sim/types'
import { Player } from '../../src/bot/player'
import { PriorityPolicy, PROFILES } from '../../src/bot/policies'
import { botSeed } from '../../src/bot/run'
import { issueDrag } from '../../src/sim/systems/feed'
import { slopKeep } from '../../src/sim/systems/project'

const name = (process.argv[2] ?? 'expert') as keyof typeof PROFILES
const seed = Number(process.argv[3] ?? 1)
const days = Number(process.argv[4] ?? 10)
const realism = (process.argv[5] ?? 'standard') as Realism
const prof = PROFILES[name]
const s = createGame(seed, realism)
const pol = new PriorityPolicy(prof)
const p = new Player(s, prof, botSeed(seed, prof.name), pol)
let st: Record<string, number> = {}
let ticks = 0
let out = 0
let toGame = 0
let toRes = 0
let toRef = 0
let drag = 0
let keep = 0
const settle = () => {
  p.observe(s.outbox)
  s.outbox.splice(0)
}
for (;;) {
  const ph = s.clock.phase
  if (ph === 'day') {
    p.update(TICK_SEC)
    step(s, TICK_SEC)
    settle()
    ticks++
    for (const a of s.agents.list) {
      st[a.status] = (st[a.status] ?? 0) + 1
      out += a.rate * TICK_SEC
      if (a.rate > 0) {
        if (a.target.kind === 'game') toGame += a.rate * TICK_SEC
        else if (a.target.kind === 'upgrade') toRes += a.rate * TICK_SEC
        else toRef += a.rate * TICK_SEC
      }
    }
    drag += issueDrag(s)
    keep += slopKeep(s)
  } else if (ph === 'brief') {
    p.startDay()
    dispatch(s, { type: 'clock/startDay' })
    settle()
  } else if (ph === 'summary') {
    const sec = ticks * TICK_SEC
    const stat = Object.entries(st).map(([k, v]) => `${k} ${((v * TICK_SEC) / sec).toFixed(2)}`).join(' ')
    console.log(
      `d${s.clock.day} T${s.project.tier} ${sec.toFixed(0)}s agents ${s.agents.list.length} slots ${s.mods.localSlots}+${s.compute.cloudBoxes} | status-agents: ${stat} | out ${(out / sec).toFixed(2)}/s game ${(toGame / sec).toFixed(2)} res ${(toRes / sec).toFixed(2)} ref ${(toRef / sec).toFixed(2)} | drag ${(drag / ticks).toFixed(2)} keep ${(keep / ticks).toFixed(2)} slop ${s.project.slop.toFixed(0)} | falloff ${s.mods.multiAgentFalloff.toFixed(2)} model ${s.mods.modelMult} run ${s.mods.runLengthSec.toFixed(0)} | prog ${s.project.outputToday.toFixed(0)} upg ${s.upgrades.owned.length} $${s.economy.money.toFixed(0)} sec ${s.job.security.toFixed(0)} heat ${s.job.heat.toFixed(0)} usage ${s.compute.accounts.map((a) => `${a.used.toFixed(0)}/${a.cap}`).join(',')}`,
    )
    const led = new Map<string, number>()
    for (const l of s.economy.ledger) {
      const k = l.label.startsWith('Research') ? 'research' : l.label
      led.set(k, (led.get(k) ?? 0) + l.amount)
    }
    console.log('   ledger: ' + [...led.entries()].map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') + ` | owned: ${s.upgrades.owned.slice(-4).join(',')}`)
    st = {}
    ticks = 0
    out = 0
    toGame = 0
    toRes = 0
    toRef = 0
    drag = 0
    keep = 0
    if (s.clock.day >= days) break
    pol.onSummary(p)
    dispatch(s, { type: 'clock/nextDay' })
    settle()
  } else {
    console.log('ended', s.ending?.kind, s.clock.day)
    break
  }
}
