// How often the work laptop's lock bites (user, 2026-11-27): per day, the mean number of sign-ins and of turns to
// the work laptop over 30 games, and the share of turns that met the lock screen.
//   npx tsx scripts/balance/sign-ins.ts [realism] [profiles, comma-separated]
import { runGame } from '../../src/bot/run'
import { PROFILES, isProfileName } from '../../src/bot/policies'
import type { Realism } from '../../src/sim/types'

const realism = (process.argv[2] ?? 'standard') as Realism
const names = (process.argv[3] ?? 'expert,average,novice').split(',').filter(isProfileName)
for (const name of names) {
  const days = new Map<number, { games: number; signIns: number; returns: number }>()
  for (let seed = 1; seed <= 30; seed++) {
    for (const d of runGame({ seed, profile: PROFILES[name], realism, maxDays: 25 }).days) {
      const row = days.get(d.day) ?? { games: 0, signIns: 0, returns: 0 }
      row.games++
      row.signIns += d.signIns
      row.returns += d.workReturns
      days.set(d.day, row)
    }
  }
  const cells = [...days].map(([day, r]) => `d${day} ${(r.signIns / r.games).toFixed(1)}/${(r.returns / r.games).toFixed(0)} (${Math.round((100 * r.signIns) / Math.max(1, r.returns))}%)`)
  console.log(`${name} ${realism}: ${cells.join('  ')}`)
}
