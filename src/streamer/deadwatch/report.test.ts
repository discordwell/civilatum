// Deadwatch's report measures the hands' play on the seconds the keys were on the match, once they play it again after
// a trip; hands that come back and play nothing are measured on its every second. Regression (verify-busy-w3l-r3): back
// from a 12 s prompt, the 8 s window was the trip's seconds (someone to shoot, no shot, the aim still), so the
// reports read autopilot for 3 to 4 s while the hand played, and no kills: "Deadwatch looks like autopilot" under the
// needle, a call-out saying nothing, chat saying "wake up", and the stream worth less than an empty frame.
import { describe, expect, it } from 'vitest'
import { DOWN_SEC, DT, IDLE_SEC, STILL, step } from './engine'
import type { DeadwatchState } from './engine'
import { GLANCE_SEC, JUDGE_UP_SEC, LULL_SEC, REACT_SEC, SHOT_OWED_SEC, makeReport, reportNow, statusOf, windowOf } from './report'
import type { DeadwatchReport, DeadwatchWindow } from './report'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import type { HandsAt } from '../sim/systems/deadwatch/play'

const reportsOf = (actions: ReturnType<typeof playDeadwatch>): DeadwatchReport[] =>
  actions.flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))

/** The mouse waved a little either way, and nothing else. */
const waving = (i: number) => ({ ...STILL, turn: { yaw: i % 2 ? 0.02 : -0.02, pitch: 0 } })

/** The practised hand's match: `plan` says where the hands are for each stretch of seconds. */
function match(seed: number, plan: [HandsAt, number][]): { at: HandsAt; report: DeadwatchReport }[] {
  const h = deadwatchHands('practised', seed)
  const out: { at: HandsAt; report: DeadwatchReport }[] = []
  for (const [at, sec] of plan) for (const report of reportsOf(playDeadwatch(h, sec, at))) out.push({ at, report })
  return out
}

/** Sixteen times off the match for a second and back on it for three, the mouse waved and nothing fired; what it reads. */
function flick(h: ReturnType<typeof deadwatchHands>, read: string[]): void {
  for (let i = 0; i < 16; i++) {
    reportsOf(playDeadwatch(h, 1, 'away'))
    for (h.acc += 3; h.acc >= DT - 1e-9; h.acc -= DT) {
      const m = h.match
      step(m, waving(Math.round(m.t / DT)))
      if (m.t < h.nextReportAt && !reportNow(m, h.prev, true)) continue
      const due = m.t >= h.nextReportAt
      h.prev = makeReport(m, h.prev, true)
      if (due) h.nextReportAt += 1
      if (m.phase === 'play' && i >= 8) read.push(h.prev.status.kind)
    }
  }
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
    let read = 0
    for (let seed = 1; seed <= 6; seed++) {
      const reports = match(seed, [['play', 30], ['away', 12], ['still', 3]])
      const back = reports.filter((r) => r.at === 'still').map((r) => r.report)
      const wait = back.filter((r) => r.at - r.returnAt < REACT_SEC - 0.05 && r.phase === 'play')
      const after = back.filter((r) => r.at - r.returnAt > REACT_SEC + 0.05 && r.phase === 'play')
      read += wait.length + after.length
      for (const r of wait) {
        expect(r.lent, `seed ${seed} at ${(r.at - r.returnAt).toFixed(2)} s back`).toBe(true)
        expect(r.status.kind, `seed ${seed} at ${(r.at - r.returnAt).toFixed(2)} s back`).not.toBe('idle')
      }
      for (const r of after) {
        expect(r.lent, `seed ${seed}`).toBe(false)
        expect(r.status, `seed ${seed}`).toEqual({ kind: 'idle', why: 'no-input' })
      }
    }
    expect(read).toBeGreaterThan(8)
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

  // Regression (verify-back-w3p-r1, item 3): a hand that had been shooting was lent three seconds of the match for waving
  // the mouse after a typed prompt, paid as play (+4 to +7 interest over cf53a015). A wave is no move: the lend ends
  // after UP_BACK_SEC of someone to shoot, and the reading is the match's every second, as cf53a015 read it.
  it('lends a hand that only waves the mouse after a trip no more than UP_BACK_SEC of someone to shoot', () => {
    let lapsed = 0
    let named = 0
    for (let seed = 1; seed <= 8; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 40)
      playDeadwatch(h, 12, 'away')
      const out: DeadwatchReport[] = []
      const m = h.match
      for (h.acc += 24; h.acc >= DT - 1e-9; h.acc -= DT) {
        step(m, waving(Math.round(m.t / DT)))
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
      // Once lapsed, a wave never lends it again; and once a shot has been owed for SHOT_OWED_SEC it is not shooting.
      expect(out.slice(off).some((r) => r.lent), `seed ${seed}`).toBe(false)
      if (out.slice(off).some((r) => r.status.kind === 'autopilot')) named++
    }
    expect(lapsed).toBeGreaterThanOrEqual(6)
    expect(named, 'read not shooting before 24 s are out').toBeGreaterThan(lapsed / 2)
  })

  // A trip's first second counts as seconds on the match with nothing pressed, so a hand that steps off the match for a
  // moment every few seconds and waves the mouse in between, never firing, is judged on the waving, as it always was.
  it('still judges a hand that flicks away and back and never fires', () => {
    const read: string[] = []
    for (const seed of [1, 2, 3, 4]) {
      const h = deadwatchHands('practised', seed)
      reportsOf(playDeadwatch(h, 40)) // a while of honest play
      flick(h, read)
    }
    expect(read.filter((k) => k === 'autopilot').length).toBeGreaterThan(read.length / 2)
  })
})

/** Steps `m` with the hands waving the mouse and never firing, reporting each second (and `now`). */
function wave(m: DeadwatchState, prev: DeadwatchReport | null, sec: number, out: DeadwatchReport[], now = false): DeadwatchReport | null {
  let next = Math.ceil(m.t + 1e-9)
  for (let i = 0; i < Math.round(sec / DT); i++) {
    step(m, waving(i))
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
  it('never asks a player who stopped shooting a few seconds before he went down for a shot', () => {
    let down = 0
    for (let seed = 1; seed <= 12; seed++) {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 25)
      h.match.player.hp = 1 // the next blow puts him down
      const reports: DeadwatchReport[] = []
      const { deaths } = h.match.totals
      let prev = h.prev
      while (h.match.totals.deaths === deaths && h.match.t < 60) prev = wave(h.match, prev, 0.5, reports, true)
      if (h.match.player.owedSec >= SHOT_OWED_SEC) continue
      wave(h.match, prev, DOWN_SEC - 0.5, reports)
      for (const r of reports.filter((x) => x.phase === 'down')) {
        down++
        expect(r.status, `seed ${seed} at ${r.at.toFixed(1)}`).toEqual({ kind: 'active' })
      }
    }
    expect(down).toBeGreaterThan(8)
  })

  // Found by how long a stream of each way of not playing lasts (build-fps-w3s): read as playing on the floor, a player
  // who spun on the spot and never fired, down a third of the time, held chat to midnight.
  it('still reads one who had not fired for long before he fell as not shooting, on the floor too', () => {
    const h = deadwatchHands('spin', 5)
    const late = reportsOf(playDeadwatch(h, 90)).filter((r) => r.at > 30 && r.phase === 'down')
    expect(late.length).toBeGreaterThan(5)
    for (const r of late) expect(r.status).toEqual({ kind: 'autopilot', why: 'not-shooting' })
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

// Found playing on the desk with the keyboard alone (build-fps-w3s): the arrows aim, so a player looks round by holding one
// down, more than two turns in 8 s, and read "spraying" hitting 84% of his shots; and down an aisle, the dead walking
// straight into the crosshair, he turned next to nothing and read "frozen aim".
describe('a player on the keyboard', () => {
  const window: DeadwatchWindow = { sec: 8, kills: 2, shots: 12, aimedShots: 12, hits: 10, accuracy: 10 / 12, aimTravel: 3, spin: 0.2, enemyUpSec: 8, inputSec: 4 }
  const read = (w: Partial<DeadwatchWindow>): string => {
    const st = statusOf({ ...window, ...w }, true, 0, 0)
    return st.kind === 'active' ? 'active' : st.why
  }

  it('is playing while he hits what he shoots at, however much or little he turns', () => {
    expect(read({ spin: 2.6, aimTravel: 12 })).toBe('active')
    expect(read({ spin: 2.6, aimTravel: 12, hits: 4, shots: 20 })).toBe('spraying')
    // Turning round to find someone, he hit two of eight down the aisle.
    expect(read({ spin: 2.6, aimTravel: 12, hits: 2, shots: 8 })).toBe('active')
    expect(read({ aimTravel: 0.02, inputSec: 0.3 })).toBe('active')
    expect(read({ aimTravel: 0.02, inputSec: 0.3, hits: 0, kills: 0 })).toBe('frozen-aim')
  })

  it('may aim by side-stepping: a view that does not turn is not parked while the feet move', () => {
    expect(read({ aimTravel: 0, inputSec: 6, hits: 3, kills: 1 })).toBe('active')
  })
})
