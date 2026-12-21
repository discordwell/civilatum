// Overlock's report measures the hands' play on the seconds the keys were on the match, once they play it again after
// a trip; hands that come back and play nothing are measured on its every second. Regression (verify-busy-w3l-r3): back
// from a 12 s prompt, the 8 s window was the trip's seconds (the gang out of cover, no shot, the aim still), so the
// reports read autopilot for 3 to 4 s while the hand played, and no kills: "Overlock looks like autopilot" under the
// needle, a call-out saying nothing, chat saying "wake up", and the stream worth less than an empty frame.
import { describe, expect, it } from 'vitest'
import { DT, IDLE_SEC, step } from './engine'
import type { OverlockState } from './engine'
import { JUDGE_UP_SEC, makeReport, reportNow } from './report'
import type { OverlockReport } from './report'
import { overlockHands, playOverlock } from '../sim/systems/overlock/play'
import type { HandsAt } from '../sim/systems/overlock/play'

const reportsOf = (actions: ReturnType<typeof playOverlock>): OverlockReport[] =>
  actions.flatMap((a) => (a.type === 'overlock/report' ? [a.report] : []))

/** The practised hand's match: `plan` says where the hands are for each stretch of seconds. */
function match(seed: number, plan: [HandsAt, number][]): { at: HandsAt; report: OverlockReport }[] {
  const h = overlockHands('practised', seed)
  const out: { at: HandsAt; report: OverlockReport }[] = []
  for (const [at, sec] of plan) for (const report of reportsOf(playOverlock(h, sec, at))) out.push({ at, report })
  return out
}

describe("Overlock's report after the keys come back", () => {
  it("does not read a hand back from a 12 s trip as autopilot on the trip's seconds", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const reports = match(seed, [['play', 40], ['away', 12], ['play', JUDGE_UP_SEC]])
      const back = reports.filter((r) => r.at === 'play' && r.report.lent).map((r) => r.report.status.kind)
      expect(back.length, `seed ${seed}`).toBeGreaterThan(0)
      expect(back, `seed ${seed}`).not.toContain('autopilot')
    }
  })

  it('reports the moment the keys move and the moment the hands first play the match again', () => {
    const h = overlockHands('practised', 2)
    playOverlock(h, 30)
    const left = reportsOf(playOverlock(h, 0.05, 'away'))
    expect(left.map((r) => r.focused)).toEqual([false])
    playOverlock(h, 10, 'away')
    const back = reportsOf(playOverlock(h, 2))
    expect(back[0]!.focused).toBe(true)
    expect(back[0]!.lent).toBe(false)
    // The first input back is reported at once, between the reports due once a second.
    const first = back.find((r) => r.playedBack)!
    expect(Math.abs(first.at - Math.round(first.at))).toBeGreaterThan(0.02)
  })

  // A hand that comes back and presses nothing is measured on the match's every second: the trip was no play.
  it('measures a hand that comes back and plays nothing on every second of the match, idle', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const reports = match(seed, [['play', 30], ['away', 12], ['still', 3]])
      const back = reports.filter((r) => r.at === 'still').map((r) => r.report)
      expect(back.length, `seed ${seed}`).toBeGreaterThan(0)
      for (const r of back) {
        expect(r.lent, `seed ${seed}`).toBe(false)
        expect(r.status, `seed ${seed}`).toEqual({ kind: 'idle', why: 'no-input' })
      }
    }
  })

  // A trip's first second counts as seconds on the match with nothing pressed, so a hand that steps off the match for a
  // moment every few seconds and waves the mouse in between, never firing, is judged on the waving, as it always was.
  it('still judges a hand that flicks away and back and never fires', () => {
    const h = overlockHands('practised', 3)
    reportsOf(playOverlock(h, 40)) // a while of honest play, the gang out
    const read: string[] = []
    for (let i = 0; i < 10; i++) {
      reportsOf(playOverlock(h, 1, 'away'))
      for (h.acc += 3; h.acc >= DT - 1e-9; h.acc -= DT) {
        const m = h.match
        step(m, { aim: { x: m.player.aim.x + (Math.round(m.t / DT) % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
        if (m.t < h.nextReportAt && !reportNow(m, h.prev, true)) continue
        const due = m.t >= h.nextReportAt
        h.prev = makeReport(m, h.prev, true)
        if (due) h.nextReportAt += 1
        if (m.phase === 'play' && i >= 3) read.push(h.prev.status.kind)
      }
    }
    expect(read.filter((k) => k === 'autopilot').length).toBeGreaterThan(read.length / 2)
  })
})

/** Steps `m` with the hands out of cover waving the crosshair and never firing, reporting each second. */
function wave(m: OverlockState, prev: OverlockReport | null, sec: number, out: OverlockReport[]): OverlockReport | null {
  let next = Math.ceil(m.t + 1e-9)
  for (let i = 0; i < Math.round(sec / DT); i++) {
    step(m, { aim: { x: m.player.aim.x + (i % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
    if (m.t < next) continue
    next += 1
    prev = makeReport(m, prev, true)
    out.push(prev)
  }
  return prev
}

describe("Overlock's report while the match holds the player", () => {
  // Item 6 of build-back-w3p. Regression (verify-dip-w3o-r3, seeds 4831 and 4889): a hand that stopped shooting and died
  // read "not shooting" for all 3 s of the countdown, judged on the seconds before its death.
  it('never reads a player who is down, or just back in, as not shooting', () => {
    let down = 0
    for (let seed = 1; seed <= 6; seed++) {
      const h = overlockHands('practised', seed)
      playOverlock(h, 15)
      const reports: OverlockReport[] = []
      wave(h.match, h.prev, 60, reports)
      expect(reports.some((r) => r.status.kind === 'autopilot' && r.status.why === 'not-shooting'), `seed ${seed}`).toBe(true)
      for (const r of reports.filter((x) => x.phase === 'down')) {
        down++
        expect(r.status, `seed ${seed} at ${r.at.toFixed(1)}`).not.toEqual({ kind: 'autopilot', why: 'not-shooting' })
      }
    }
    expect(down).toBeGreaterThan(5)
  })

  it('still reads a hand that does nothing as idle, down or not', () => {
    const h = overlockHands('practised', 4)
    playOverlock(h, 10)
    const reports = reportsOf(playOverlock(h, IDLE_SEC + 3, 'still'))
    expect(reports.at(-1)!.status).toEqual({ kind: 'idle', why: 'no-input' })
  })
})
