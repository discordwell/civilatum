// How each scripted player does over a 90 s round, and how the audience model would read them: the lever for tuning
// Overlock's numbers. Run: npx tsx src/streamer/overlock/balance.ts [seeds]
import { createOverlock, rankOf, step } from './engine'
import { BOT_KINDS, createBot } from './bot'
import { makeReport } from './report'
import type { OverlockReport } from './report'

const seeds = Number(process.argv[2] ?? 3)
console.log('player   seed   score rank kills heads  hits%  dmg downs  shot-at  reads as')
for (const kind of BOT_KINDS) {
  for (let seed = 1; seed <= seeds; seed++) {
    const s = createOverlock({ seed, matchSec: 90 })
    const bot = createBot(kind, seed)
    let prev: OverlockReport | null = null
    let next = 1
    let fired = 0
    const reads: Record<string, number> = {}
    while (s.phase !== 'over') {
      for (const e of step(s, bot.input(s))) if (e.type === 'enemyFire') fired++
      if (s.t >= next) {
        next += 1
        prev = makeReport(s, prev, true)
        const k = prev.status.kind === 'active' ? 'active' : `${prev.status.kind}:${prev.status.why}`
        reads[k] = (reads[k] ?? 0) + 1
      }
    }
    const t = s.roundTotals
    const row = [
      kind.padEnd(8),
      String(seed).padStart(4),
      String(s.score).padStart(8),
      rankOf(s.score).padStart(4),
      String(t.kills).padStart(5),
      String(t.headshots).padStart(5),
      `${Math.round((100 * t.hits) / Math.max(1, t.shots))}%`.padStart(6),
      String(t.damageTaken).padStart(5),
      String(t.deaths).padStart(5),
      String(fired).padStart(8),
      ' ' + Object.entries(reads).map(([k, n]) => `${k} ${n}`).join(', '),
    ]
    console.log(row.join(' '))
  }
}
