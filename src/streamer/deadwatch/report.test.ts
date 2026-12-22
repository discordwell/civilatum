// Deadwatch's report measures the hands' play on the seconds the keys were on the match, once they play it again after
// a trip; hands that come back and play nothing are measured on its every second. Regression (verify-busy-w3l-r3): back
// from a 12 s prompt, the 8 s window was the trip's seconds (the gang out of cover, no shot, the aim still), so the
// reports read autopilot for 3 to 4 s while the hand played, and no kills: "Deadwatch looks like autopilot" under the
// needle, a call-out saying nothing, chat saying "wake up", and the stream worth less than an empty frame.
import { describe, expect, it } from 'vitest'
import { DT, IDLE_SEC, step } from './engine'
import type { DeadwatchState } from './engine'
import { GLANCE_SEC, JUDGE_UP_SEC, LULL_SEC, REACT_SEC, makeReport, reportNow, windowOf } from './report'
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
      const back = reports.filter((r) => r.at === 'play' && r.report.lent).map((r) => r.report.status.kind)
      expect(back.length, `seed ${seed}`).toBeGreaterThan(0)
      expect(back, `seed ${seed}`).not.toContain('autopilot')
    }
  })

  it('reports the moment the keys move, the moment a glance becomes a trip, and the hands\' first input back', () => {
    const h = deadwatchHands('practised', 2)
    playDeadwatch(h, 30)
    const left = reportsOf(playDeadwatch(h, 0.05, 'away'))
    expect(left.map((r) => [r.focused, r.trip])).toEqual([[false, false]])
    // A glance is read as the match with nothing pressed; a trip begins at GLANCE_SEC, between the reports due.
    const tripped = reportsOf(playDeadwatch(h, GLANCE_SEC, 'away')).find((r) => r.trip)!
    expect(tripped.status).toEqual({ kind: 'idle', why: 'unfocused' })
    expect(Math.abs(tripped.at - tripped.awayAt! - GLANCE_SEC)).toBeLessThan(0.05)
    playDeadwatch(h, 10, 'away')
    const back = reportsOf(playDeadwatch(h, 2))
    expect(back[0]!.focused).toBe(true)
    // The moment back reads what the hands left (verify-back-w3p-r1: it read the trip, idle, and chat said AFK).
    expect(back[0]!.lent).toBe(true)
    // The first input back is reported at once, between the reports due once a second.
    const first = back.find((r) => r.playedBack)!
    expect(Math.abs(first.at - Math.round(first.at))).toBeGreaterThan(0.02)
  })

  // Regression (verify-back-w3p-r1, defect 1 and 3): the report made the moment the keys came back judged the trip's
  // stillness, so a hand that took a moment to find the mouse read idle (-0.50) and chat said "he's AFK" (seed 4903:
  // 37.5 -> 32.2 in a second). Now it reads what the hands left for REACT_SEC, and the match's every second after.
  it('reads a hand that comes back and plays nothing as what it left for REACT_SEC, then on every second, idle', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const reports = match(seed, [['play', 30], ['away', 12], ['still', 3]])
      const back = reports.filter((r) => r.at === 'still').map((r) => r.report)
      const wait = back.filter((r) => r.at - r.returnAt < REACT_SEC - 0.05 && r.phase === 'play')
      const after = back.filter((r) => r.at - r.returnAt > REACT_SEC + 0.05 && r.phase === 'play')
      expect(wait.length + after.length, `seed ${seed}`).toBeGreaterThan(1)
      for (const r of wait) {
        expect(r.lent, `seed ${seed} at ${(r.at - r.returnAt).toFixed(2)} s back`).toBe(true)
        expect(r.status.kind, `seed ${seed} at ${(r.at - r.returnAt).toFixed(2)} s back`).not.toBe('idle')
      }
      for (const r of after) {
        expect(r.lent, `seed ${seed}`).toBe(false)
        expect(r.status, `seed ${seed}`).toEqual({ kind: 'idle', why: 'no-input' })
      }
    }
  })

  it('reads a hand a second late to the mouse as what it left, never idle, and lends it the window once it plays', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const reports = match(seed, [['play', 40], ['away', 12], ['still', 1], ['play', 3]])
      const back = reports.filter((r) => r.at !== 'away').map((r) => r.report)
      expect(back.length, `seed ${seed}`).toBeGreaterThan(2)
      for (const r of back) expect(r.status.kind, `seed ${seed} at ${(r.at - r.returnAt).toFixed(2)} s back`).not.toBe('idle')
      expect(back.some((r) => r.playedBack && r.lent), `seed ${seed}`).toBe(true)
    }
  })

  // A glance is a second on the match with nothing pressed: flicking away and back reads as sitting still did.
  // Regression (verify-back-w3p-r1, item 3): reported the moment the keys left, every half second in chat was a trip.
  it('reads a glance away as the same seconds spent still on the match', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const flick = match(seed, [['play', 30], ['away', 0.5], ['still', 0.5], ['away', 0.5], ['still', 2.5]])
      const still = match(seed, [['play', 30], ['still', 4]])
      const due = (rs: typeof flick) => new Map(rs.filter((r) => Math.abs(r.report.at - Math.round(r.report.at)) < 0.02).map((r) => [Math.round(r.report.at), r.report]))
      const [a, b] = [due(flick), due(still)]
      for (const t of [31, 32, 33]) {
        expect(a.get(t)!.status, `seed ${seed} at ${t}`).toEqual(b.get(t)!.status)
        expect(a.get(t)!.window.kills, `seed ${seed} at ${t}`).toBe(b.get(t)!.window.kills)
        expect(a.get(t)!.window.enemyUpSec, `seed ${seed} at ${t}`).toBeCloseTo(b.get(t)!.window.enemyUpSec, 6)
      }
      expect(flick.some((r) => r.report.trip || r.report.status.kind === 'idle'), `seed ${seed}`).toBe(false)
    }
  })

  // Regression (verify-back-w3p-r1, item 3): a hand that had been shooting got JUDGE_UP_SEC of the gang out for waving
  // the mouse after a typed prompt, paid as play (+4 to +7 interest over cf53a015). A wave is no move: the lend ends
  // after UP_BACK_SEC of the gang out, and the reading is the match's every second, as cf53a015 read it.
  it('lends a hand that only waves the mouse after a trip no more than UP_BACK_SEC of the gang out', () => {
    let lapsed = 0
    for (let seed = 1; seed <= 8; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 40)
      playDeadwatch(h, 12, 'away')
      const out: DeadwatchReport[] = []
      const m = h.match
      for (h.acc += 6; h.acc >= DT - 1e-9; h.acc -= DT) {
        step(m, { aim: { x: m.player.aim.x + (Math.round(m.t / DT) % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
        const due = m.t >= h.nextReportAt
        if (!due && !reportNow(m, h.prev, true)) continue
        h.prev = makeReport(m, h.prev, true)
        if (due) h.nextReportAt += 1
        out.push(h.prev)
      }
      for (const r of out.filter((x) => x.lent && x.playedBack && !x.held)) {
        expect(r.actedBack, `seed ${seed}`).toBe(false)
        expect(r.at - Math.max(r.playedAt!, r.freeAt), `seed ${seed}`).toBeLessThan(LULL_SEC)
      }
      const off = out.findIndex((r) => r.playedBack && !r.lent && r.phase === 'play')
      if (off < 0) continue
      lapsed++
      // Once lapsed, a wave never lends it again, and the match reads it as cf53a015 did: not shooting.
      expect(out.slice(off).some((r) => r.lent), `seed ${seed}`).toBe(false)
      expect(out.slice(off).some((r) => r.status.kind === 'autopilot'), `seed ${seed}`).toBe(true)
    }
    expect(lapsed).toBeGreaterThanOrEqual(6)
  })

  // A trip's first second counts as seconds on the match with nothing pressed, so a hand that steps off the match for a
  // moment every few seconds and waves the mouse in between, never firing, is judged on the waving, as it always was.
  it('still judges a hand that flicks away and back and never fires', () => {
    const h = deadwatchHands('practised', 3)
    reportsOf(playDeadwatch(h, 40)) // a while of honest play, the gang out
    const read: string[] = []
    for (let i = 0; i < 10; i++) {
      reportsOf(playDeadwatch(h, 1, 'away'))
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

/** Steps `m` with the hands out of cover waving the crosshair and never firing, reporting each second (and `now`). */
function wave(m: DeadwatchState, prev: DeadwatchReport | null, sec: number, out: DeadwatchReport[], now = false): DeadwatchReport | null {
  let next = Math.ceil(m.t + 1e-9)
  for (let i = 0; i < Math.round(sec / DT); i++) {
    step(m, { aim: { x: m.player.aim.x + (i % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
    const due = m.t >= next
    if (!due && !(now && reportNow(m, prev, true))) continue
    if (due) next += 1
    prev = makeReport(m, prev, true)
    out.push(prev)
  }
  return prev
}

describe("Deadwatch's report while the match holds the player", () => {
  // Item 6 of build-back-w3p. Regression (verify-dip-w3o-r3, seeds 4831 and 4889): a hand that stopped shooting and died
  // read "not shooting" for all 3 s of the countdown, judged on the seconds before its death.
  it('never reads a player who is down, or just back in, as not shooting', () => {
    let down = 0
    for (let seed = 1; seed <= 6; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 15)
      const reports: DeadwatchReport[] = []
      wave(h.match, h.prev, 60, reports)
      expect(reports.some((r) => r.status.kind === 'autopilot' && r.status.why === 'not-shooting'), `seed ${seed}`).toBe(true)
      for (const r of reports.filter((x) => x.phase === 'down')) {
        down++
        expect(r.status, `seed ${seed} at ${r.at.toFixed(1)}`).not.toEqual({ kind: 'autopilot', why: 'not-shooting' })
      }
    }
    expect(down).toBeGreaterThan(5)
  })

  // Nit (verify-back-w3p-r1): no report was made at a death, so the audience read a report made alive for up to a
  // second while down (7 to 16 ticks per 40 seeds read autopilot then; seed 4920's low).
  it('reports the moment a player read on autopilot goes down', () => {
    let deaths = 0
    for (let seed = 1; seed <= 6; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 15)
      const reports: DeadwatchReport[] = []
      wave(h.match, h.prev, 40, reports, true)
      for (let i = 1; i < reports.length; i++) {
        const [a, b] = [reports[i - 1]!, reports[i]!]
        if (a.phase !== 'down' && b.phase === 'down' && a.status.kind === 'autopilot') {
          deaths++
          expect(b.span, `seed ${seed}: reported at the death, not up to a second later`).toBeLessThan(1 - 1e-6)
          expect(b.status.kind, `seed ${seed}`).not.toBe('autopilot')
        }
      }
    }
    expect(deaths).toBeGreaterThan(2)
  })

  // Regression (verify-back-w3p-r1, defect 3): hands back from a trip that wait out the countdown of a death in it kept
  // the trip's stillness and read idle (-0.50) for the whole countdown (68 to 255 ticks per 40 seeds; seed 4915: 30.7
  // -> 27.1). Down is the match's doing: never idle for it, and read on the match's every second.
  it('never reads a player down at the return idle, and reads the death on the match', () => {
    let down = 0
    for (let seed = 1; seed <= 40 && down < 4; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 40)
      playDeadwatch(h, 12, 'away')
      if (h.match.phase !== 'down') continue
      down++
      const back = reportsOf(playDeadwatch(h, 2, 'still')).filter((r) => r.phase === 'down')
      expect(back.length, `seed ${seed}`).toBeGreaterThan(0)
      for (const r of back) {
        expect(r.status.kind, `seed ${seed}`).toBe('active')
        expect(r.window.kills, `seed ${seed}: the match's every second, the trip's in it`).toBe(windowOf(h.match).kills)
      }
    }
    expect(down).toBeGreaterThanOrEqual(2)
  })

  it('still reads a hand that does nothing as idle, down or not', () => {
    const h = deadwatchHands('practised', 4)
    playDeadwatch(h, 10)
    const reports = reportsOf(playDeadwatch(h, IDLE_SEC + 3, 'still'))
    expect(reports.at(-1)!.status).toEqual({ kind: 'idle', why: 'no-input' })
  })
})
