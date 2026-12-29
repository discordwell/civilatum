// What "Yes, and don't ask again" does to a run: every profile over N seeds, once without the button and once with it. The day it
// publishes, Claude's questions and wrong turns a minute from day 3 on, crashes, what he allowed himself, bugs found, money earned.
//   npx tsx scripts/balance/streamer-allow.ts [profiles] [seeds] [AGENTS.goOnPower=0.7 ...]
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame } from '../../src/streamer/sim/core'
import { AGENTS } from '../../src/streamer/sim/systems/agents'
const [names = 'person', seeds = '8', ...turned] = process.argv.slice(2)
for (const t of turned) {
  const [key, value] = t.replace('AGENTS.', '').split('=') as [string, string]
  if (typeof (AGENTS as Record<string, unknown>)[key] !== 'number') throw new Error(`no number AGENTS.${key}`)
  Object.assign(AGENTS, { [key]: Number(value) })
}
for (const name of names.split(',')) {
  for (const on of [false, true]) {
    const days: number[] = []
    let [asks, turns, booms, own, min, bugs, money, playMin] = [0, 0, 0, 0, 0, 0, 0, 0]
    for (let seed = 1; seed <= Number(seeds); seed++) {
      const s = createGame(seed)
      const was = (PROFILES as Record<string, BotProfile>)[name]!
      const prof: BotProfile = was.code ? { ...was, code: { ...was.code, trusts: on } } : was
      const bot = makeBot(prof, seed)
      let last = new Set<string>()
      const watch = (): void => {
        const now = new Set<string>()
        if (s.clock.day >= 3) min += 0.1 / 60
        if (s.build.playtest) playMin += 0.1 / 60
        for (const t of s.agents.terminals) {
          const { ask, turn, from } = t.job?.pass ?? {}
          if (ask?.state === 'asking') now.add(`a${t.id}:${t.job!.id}:${from}`)
          if (turn?.state === 'showing') now.add(`t${t.id}:${t.job!.id}:${from}`)
          if (t.scene?.kind === 'crash') now.add(`c${t.id}`)
        }
        for (const k of now) {
          if (last.has(k) || s.clock.day < 3) continue
          if (k[0] === 'a') asks++
          else if (k[0] === 't') turns++
          else booms++
        }
        last = now
      }
      while (s.clock.phase !== 'won' && s.clock.day < 60) playDay(s, bot, watch)
      days.push(s.clock.day + s.clock.sec / 360)
      own += s.agents.own.length
      bugs += s.build.run.bugs
      money += s.money.earned
    }
    const n = days.length
    const mean = days.reduce((a, b) => a + b, 0) / n
    console.log(`${name.padEnd(9)} ${on ? 'with   ' : 'without'} day ${mean.toFixed(2)} [${days.map((d) => d.toFixed(1)).join(' ')}] asks/min ${(asks / min).toFixed(2)} turns/min ${(turns / min).toFixed(2)} crashes ${(booms / n).toFixed(1)} own ${(own / n).toFixed(0)} bugs ${(bugs / n).toFixed(1)} earned ${Math.round(money / n / 1000)}k playtest min ${(playMin / n).toFixed(1)}`)
  }
}
