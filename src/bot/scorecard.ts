// The balance scorecard: one block per profile with the numbers the balance targets in docs/BALANCE.md talk
// about (pace, the first day, the economy, escalation), condensed from a batch of games.
import { FINAL_TIER } from '../content/tiers'
import { type DayRecord, OUTCOMES, median, type GameResult } from './run'

const f1 = (x: number): string => (Number.isFinite(x) ? (Math.round(x * 10) / 10).toString() : '-')
const f0 = (x: number): string => (Number.isFinite(x) ? Math.round(x).toString() : '-')
const med = (xs: number[]): number => (xs.length > 0 ? median(xs) : NaN)
/** "median (n/games)" for a number some games never reach. */
const some = (xs: number[], games: number, fmt = f1): string => (xs.length > 0 ? `${fmt(med(xs))} (${xs.length}/${games})` : `- (0/${games})`)

export function scorecard(name: string, results: readonly GameResult[]): string {
  const n = results.length
  const out: string[] = []
  const count = (k: (typeof OUTCOMES)[number]) => results.filter((r) => r.outcome === k).length
  const wins = results.filter((r) => r.outcome === 'won').map((r) => r.endDay)
  const losses = results.filter((r) => r.outcome === 'fired' || r.outcome === 'breach' || r.outcome === 'broke').map((r) => r.endDay)
  out.push(
    `${name.padEnd(16)} ${OUTCOMES.map((k) => `${k} ${count(k)}`).join('  ')}` +
      `  | win day ${wins.length ? `${f1(med(wins))} (${Math.min(...wins)}-${Math.max(...wins)})` : '-'}` +
      `  | lost on day ${losses.length ? `${f1(med(losses))} (${Math.min(...losses)}-${Math.max(...losses)})` : '-'}`,
  )

  // Pace: when each tier lands, and how long each tier took.
  const reach: string[] = []
  const stay: string[] = []
  const stayDays: string[] = []
  for (let t = 1; t <= FINAL_TIER; t++) {
    const at = results.flatMap((r) => r.milestones.tiers.filter((x) => x.tier === t))
    reach.push(`T${t} ${at.length ? `d${f1(med(at.map((x) => x.day)))}/${f1(med(at.map((x) => x.sec / 60)))}m` : '-'}${at.length < n ? `(${at.length})` : ''}`)
    const spans = results.flatMap((r) => {
      const from = t === 1 ? { day: 1, sec: 0 } : r.milestones.tiers.find((x) => x.tier === t - 1)
      const to = r.milestones.tiers.find((x) => x.tier === t)
      return from && to ? [{ min: (to.sec - from.sec) / 60, days: to.day - from.day }] : []
    })
    stay.push(spans.length ? f1(med(spans.map((x) => x.min))) : '-')
    stayDays.push(spans.length ? `${f0(med(spans.map((x) => x.days)))}/${Math.max(...spans.map((x) => x.days))}` : '-')
  }
  out.push(`  reached (median day/real min): ${reach.join('  ')}`)
  out.push(`  real min in tier 0..5: ${stay.join(' ')}   days in tier (median/max): ${stayDays.join(' ')}`)

  // The first day.
  const t1 = results.flatMap((r) => r.milestones.tiers.filter((x) => x.tier === 1 && x.day === 1).map((x) => x.sec))
  const d1 = results.map((r) => r.days[0]).filter((d) => d !== undefined)
  const firstBuy = results.flatMap((r) => (r.milestones.firstBuy && r.milestones.firstBuy.day === 1 ? [r.milestones.firstBuy.sec] : []))
  const d1Breach = results.filter((r) => r.milestones.incidentDay === 1).length
  const d1Phish = results.filter((r) => r.milestones.phishClicks.some((p) => p.day === 1)).length
  out.push(
    `  day 1: T1 at ${some(t1, n, f0)}s  tier at bedtime ${f1(med(d1.map((d) => d.tier)))} (min ${Math.min(...d1.map((d) => d.tier))})` +
      `  first buy ${some(firstBuy, n, f0)}s  security ${f0(med(d1.map((d) => d.security)))} (min ${f0(Math.min(...d1.map((d) => d.security)))})` +
      `  breach started d1 ${d1Breach}/${n} (phish clicked d1 ${d1Phish}/${n})`,
  )

  // Money and compute, by day.
  const byDay = (k: (d: GameResult['days'][number]) => number, days = 8): string =>
    Array.from({ length: days }, (_, i) => {
      const xs = results.flatMap((r) => (r.days[i] ? [k(r.days[i]!)] : []))
      return xs.length ? f0(med(xs)) : '-'
    }).join(' ')
  out.push(`  money d1..8: ${byDay((d) => d.money)}   lowest money (median of runs) ${f0(med(results.map((r) => Math.min(...r.days.map((d) => d.money)))))}`)
  out.push(`  pay+bonus d1..8: ${byDay((d) => d.salary)}   revenue d1..8: ${byDay((d) => d.revenue)}`)
  out.push(`  usage/cap d1..8: ${Array.from({ length: 8 }, (_, i) => {
    const xs = results.flatMap((r) => (r.days[i] ? [r.days[i]!] : []))
    return xs.length ? `${f0(med(xs.map((d) => d.usageSpent)))}/${f0(med(xs.map((d) => d.usageCap)))}` : '-'
  }).join(' ')}   agents d1..8: ${byDay((d) => d.agentsRunning * 10).split(' ').map((x) => (x === '-' ? x : f1(Number(x) / 10))).join(' ')}`)
  // (user, 2026-11-30) "there should be an 'agent efficiency' metric": the fleet's output per usage unit, and the wrong
  // turns behind it, a game: steered by you, caught by the orchestrator, missed.
  const turnsAGame = (k: (d: GameResult['days'][number]) => number) => f1(med(results.map((r) => r.days.reduce((n, d) => n + k(d), 0))))
  out.push(
    `  efficiency d1..8: ${byDay((d) => d.efficiency)}%   wrong turns a game: steered ${turnsAGame((d) => d.steered)}` +
      `  caught ${turnsAGame((d) => d.caught)}  missed ${turnsAGame((d) => d.landed)}   slams a game ${turnsAGame((d) => d.slams)}`,
  )
  const recruit = results.flatMap((r) => (r.milestones.recruitDays.length ? [r.milestones.recruitDays[0]!] : []))
  const recruitTier = results.flatMap((r) => {
    const d = r.milestones.recruitDays[0]
    return d === undefined ? [] : [r.days[d - 1]?.tier ?? NaN]
  })
  const cloud = results.flatMap((r) => (r.milestones.firstCloudDay !== null ? [r.milestones.firstCloudDay] : []))
  out.push(`  first recruit day ${some(recruit, n)} at tier ${f1(med(recruitTier))}   first cloud box day ${some(cloud, n)}`)
  // The neighbours: the reveal, how you stood with the building then, and how many accounts they lent you at once.
  const reveals = results.flatMap((r) => (r.milestones.reveal ? [r.milestones.reveal] : []))
  const spread = (xs: number[]): string => (xs.length ? `${f1(med(xs))} (${Math.min(...xs)}-${Math.max(...xs)})` : '-')
  out.push(
    `  reveal ${reveals.length}/${n} on day ${spread(reveals.map((x) => x.day))}  at it: agree at once ${spread(reveals.map((x) => x.agreeAtOnce))}` +
      `  shut ${spread(reveals.map((x) => x.shut))}   most neighbour accounts held ${spread(results.map((r) => r.milestones.mostRecruits))}`,
  )

  // Escalation.
  const congress = results.flatMap((r) => (r.milestones.congressDays.length ? [r.milestones.congressDays[0]!] : []))
  const incident = results.flatMap((r) => (r.milestones.incidentDay !== null ? [r.milestones.incidentDay] : []))
  out.push(
    `  heat d1..8: ${byDay((d) => d.heat)}   breach d1..8: ${byDay((d) => d.breach)}   security d1..8: ${byDay((d) => d.security)}`,
  )
  out.push(
    `  work share d1..8: ${byDay((d) => d.share.work * 100)}%   missed d1..8: ${byDay((d) => d.missed)}   handled d1..8: ${byDay((d) => d.handled)}` +
      `   breach start day ${some(incident, n)}   first congress letter day ${some(congress, n)}`,
  )
  // (user, 2026-12-22) "A better question might be how much time is the sample player spending in office vs. on claude."
  const later = (get: (d: DayRecord) => number): string => {
    const xs = results.flatMap((r) => r.days.filter((d) => d.day > 8).map(get))
    return xs.length ? `, later ${Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)}` : ''
  }
  const [office, claude] = [(d: DayRecord) => d.workday.office * 100, (d: DayRecord) => d.workday.claude * 100]
  out.push(`  nine to five d1..8: in the office ${byDay(office)}${later(office)}%   on Claude ${byDay(claude)}${later(claude)}%`)
  // (user, 2026-11-29) Your boss's texts: how many a game, in how many games, the first one's day, and how many put
  // you on a performance improvement plan.
  const texts = results.map((r) => r.milestones.bossTexts)
  const perGame = (k?: string): string => f1(texts.reduce((a, ts) => a + ts.filter((t) => !k || t.kind === k).length, 0) / Math.max(1, n))
  const firstText = texts.flatMap((ts) => (ts.length ? [ts[0]!.day] : []))
  const pipped = texts.filter((ts) => ts.some((t) => t.kind === 'pip')).length
  out.push(
    `  boss texts a game ${perGame()} (any in ${firstText.length}/${n}, first on day ${firstText.length ? f1(med(firstText)) : '-'})` +
      `   by kind noticed ${perGame('noticed')} concerned ${perGame('concerned')} talk ${perGame('talk')} pip ${perGame('pip')} offPip ${perGame('offPip')}` +
      `   put on a PIP in ${pipped}/${n}`,
  )
  return out.join('\n')
}
