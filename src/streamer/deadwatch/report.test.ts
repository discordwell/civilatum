// A report judges the play only on the seconds the keys were on the match. Regression (verify-busy-w3l-r3): back from
// a 12 s prompt, the 8 s window was the trip's seconds (the gang out of cover, no shot, the aim still), so the reports
// read autopilot for 3 to 4 s while the hand played: "Deadwatch looks like autopilot" under the needle, a call-out saying
// nothing, chat saying "wake up", and the stream worth less than an empty frame.
import { describe, expect, it } from 'vitest'
import { DT, step } from './engine'
import { JUDGE_UP_SEC, WINDOW_SEC, makeReport } from './report'
import type { DeadwatchReport } from './report'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import type { HandsAt } from '../sim/systems/deadwatch/play'

const reportsOf = (actions: ReturnType<typeof playDeadwatch>): DeadwatchReport[] =>
  actions.flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))

/** The practised hand's match: `plan` says where the hands are for each stretch of seconds. */
function match(seed: number, plan: [HandsAt, number][]): { at: HandsAt; report: DeadwatchReport }[] {
  const h = deadwatchHands('practised', seed)
  const out: { at: HandsAt; report: DeadwatchReport }[] = []
  for (const [at, sec] of plan) for (const report of reportsOf(playDeadwatch(h, sec, at))) out.push({ at, report })
  return out
}

describe("Deadwatch's report after the keys come back", () => {
  it("does not read a hand back from a 12 s trip as autopilot on the trip's seconds", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const reports = match(seed, [['play', 40], ['away', 12], ['play', JUDGE_UP_SEC]])
      const back = reports.filter((r) => r.at === 'play').slice(-JUDGE_UP_SEC)
      // Idle, a hand that has pressed nothing yet, is true: the audience gives it a moment (AUDIENCE.resumeGraceSec).
      expect(back.map((r) => r.report.status.kind), `seed ${seed}`).not.toContain('autopilot')
    }
  })

  // Only the half seconds with no input count as away: a hand that steps off the match for a moment every few seconds
  // and waves the mouse in between, never firing, is judged on the waving, as it always was.
  it('still judges a hand that flicks away and back and never fires', () => {
    const h = deadwatchHands('practised', 3)
    reportsOf(playDeadwatch(h, 40)) // a while of honest play, the gang out
    const read: string[] = []
    for (let i = 0; i < 10; i++) {
      reportsOf(playDeadwatch(h, 1, 'away'))
      for (h.acc += 3; h.acc >= DT - 1e-9; h.acc -= DT) {
        const m = h.match
        step(m, { aim: { x: m.player.aim.x + (Math.round(m.t / DT) % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
        if (m.t < h.nextReportAt) continue
        h.prev = makeReport(m, h.prev, true)
        h.nextReportAt += 1
        if (m.phase === 'play' && i >= 3) read.push(h.prev.status.kind)
      }
    }
    expect(read.filter((k) => k === 'autopilot').length).toBeGreaterThan(read.length / 2)
  })

  it('keeps only the stretches of the window', () => {
    const reports = match(5, [['play', 10], ['away', 3], ['play', 4], ['away', 2], ['play', 20]])
    const last = reports[reports.length - 1]!.report
    expect(last.away).toEqual([])
    const mid = reports.find((r) => r.report.at >= 18)!.report
    expect(mid.away.length).toBe(2)
    for (const [, to] of mid.away) expect(to).toBeGreaterThan(mid.at - WINDOW_SEC)
  })
})
