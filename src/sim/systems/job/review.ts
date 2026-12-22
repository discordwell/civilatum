// The day-end performance review: a letter grade, the pay that goes with it, and the report card lines.
import { SIM_MIN_PER_SEC } from '../../types'
import type { DaySummary, GameState, JobState, SummaryLine } from '../../types'
import type { HeadlineDef } from '../../../content/types'
import { CAUSES } from '../../../content/hr'
import { clamp } from '../../util'
import { pickHeadline } from '../feed/content'
import { worstOf } from './record'
import { JOB_TUNING } from './tuning'

export interface Review {
  letter: string // 'A+'..'F'
  band: 'A' | 'B' | 'C' | 'D' | 'F'
  score: number // 0..1
}

/**
 * Grade a day from the work you handled, fumbled and missed. The breach counts here once, through the SOC's
 * items (a probe blocked or a system isolated is handled, a system that falls is missed), not again by the meter.
 */
export function reviewDay(today: JobState['today']): Review {
  const g = JOB_TUNING.grade
  const load = today.handled + today.fumbled * g.fumbleWeight + today.missed * g.missWeight
  const score = clamp(load > 0 ? today.handled / load : g.emptyDayScore, 0, 1)
  const letter = g.bands.find((b) => score >= b.min)?.letter ?? 'F'
  return { letter, band: letter[0] as Review['band'], score }
}

/** The report card's "what happened" lines for the job. */
export function jobNotes(s: GameState, review: Review): SummaryLine[] {
  const j = s.job
  const t = j.today
  const notes: SummaryLine[] = []
  const reviewTone: SummaryLine['tone'] = review.band === 'A' || review.band === 'B' ? 'good' : review.band === 'C' ? 'neutral' : 'bad'
  notes.push({ label: `Performance review: ${review.letter}`, tone: reviewTone })
  notes.push({
    label: `Work items: ${count(t.handled)} handled, ${count(t.fumbled)} fumbled, ${count(t.missed)} missed`,
    tone: t.fumbled + t.missed > t.handled ? 'bad' : 'neutral',
  })
  if (t.secAtWork + t.secAtHome > 0) {
    const neglected = t.secAtHome > JOB_TUNING.neglectRatio * t.secAtWork
    notes.push({
      label: `Work laptop ${gameDuration(t.secAtWork)}, Civilatum ${gameDuration(t.secAtHome)}`,
      tone: neglected ? 'bad' : 'neutral',
    })
  }
  if (t.visibleCommits > 0) notes.push({ label: `${Math.round(t.visibleCommits)} public commits in work hours`, tone: 'neutral' })
  // The mark reads the change as printed: a rise too small to show is no rise.
  const heatToday = Math.round(j.heat - t.start.heat)
  const securityToday = Math.round(j.security - t.start.security)
  notes.push({ label: `Heat ${Math.round(j.heat)} (${signed(heatToday)} today)`, tone: heatToday > 0 ? 'bad' : 'good' })
  notes.push({ label: `Job security ${Math.round(j.security)} (${signed(securityToday)} today)`, tone: securityToday < 0 ? 'bad' : 'good' })
  // (user, 2026-12-22) "Here are the causes," and sort of, "Here's how much they matter.": on a day that lost ground, the
  // one that cost the most. A bad review has a line of its own.
  const worst = securityToday < 0 ? worstOf(s, s.clock.day, 'review') : null
  if (worst && worst.points >= 1) notes.push({ label: `${CAUSES[worst.cause].label} cost you ${Math.round(worst.points)}`, tone: 'bad' })
  if (t.letters > 0) notes.push({ label: t.letters === 1 ? 'A congressional letter arrived' : `${t.letters} congressional letters arrived`, tone: 'bad' })
  return notes
}

/** Up to three headlines: the tier you reached, the breach, and the heat. A day with none of those is quiet. */
export function jobHeadlines(s: GameState): DaySummary['headlines'] {
  const H = JOB_TUNING.headlines
  const j = s.job
  const triggers: HeadlineDef['trigger'][] = []
  if (s.project.tierHistory.some((h) => h.day === s.clock.day)) triggers.push('tier-up')
  if (s.incident.active) {
    const delta = s.incident.breach - j.today.start.breach
    if (delta >= H.breachWorseDelta) triggers.push('breach-worse')
    else if (delta <= 0) triggers.push('breach-contained')
  }
  if (j.heatStage >= 3) triggers.push('heat-high')
  else if (j.heatStage === 2) triggers.push('heat-mid')
  else if (j.heatStage === 1 || j.heat >= H.lowHeatAt || j.today.visibleCommits >= H.commitsNoticed) triggers.push('heat-low')
  if (triggers.length === 0) triggers.push('quiet-day')
  const out: DaySummary['headlines'] = []
  for (const trigger of triggers.slice(0, H.max)) {
    const h = pickHeadline(s, trigger)
    if (h) out.push(h)
  }
  return out
}

// Items are weighted by how fast they were handled, so counts are fractional; the grade keeps the fractions.
const count = (x: number) => String(Math.round(x))
const signed = (x: number) => {
  const r = Math.round(x)
  return r > 0 ? `+${r}` : r < 0 ? `${r}` : '0'
}
/** Real seconds as in-game time: "2h 10m". */
function gameDuration(sec: number): string {
  const min = Math.round(sec * SIM_MIN_PER_SEC)
  const h = Math.floor(min / 60)
  return h > 0 ? `${h}h ${min % 60}m` : `${min}m`
}
