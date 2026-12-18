import { describe, expect, it } from 'vitest'
import { BUG_IDS } from './bugs'
import { botInput, botWantsReport } from './bot'
import { REPORT_WINDOW } from './core'
import { quit, step } from './engine'
import { botPlaytest, bugsOnScreen, bugsThatCanShow, playtestReport, reportBug, reportable, startPlaytest, wordsReport } from './playtest'
import { distanceFromHome, gateText } from './hudText'
import { afterPacking, frame, hold, play } from './testkit'
import { NO_INPUT, type DriveState } from './types'

// The playtest session: which bugs can show, when one is on screen, the 3 second window, and the report.

/** CAR GAME (1) with the car parked: the floor vanishes under it, it falls into the void and respawns in the sky. */
function parkedWithFall(): DriveState {
  const s = startPlaytest({ tier: 1, seed: 3, bugs: ['fallThrough', 'hornStuck', 'steerInverted'] })
  // Run until the fall has shown and stopped showing, the car back on its wheels. (Dropped back in from the sky, it is
  // above the chase camera's picture for a moment before it comes down into view.)
  while (!(s.seen.fallThrough && s.t > s.seen.fallThrough.until && !s.glitch.fromSky)) step(s, NO_INPUT)
  return s
}

const until = (s: DriveState, t: number) => {
  while (s.t < t) step(s, NO_INPUT)
}

describe('a playtest', () => {
  it('switches on only the bugs whose feature the build has', () => {
    expect(bugsThatCanShow(1, ['wheelsOff', 'grandmaRoof', 'iceRoad'])).toEqual(['wheelsOff'])
    expect(bugsThatCanShow(4, ['wheelsOff', 'grandmaRoof', 'cargoYeet'])).toEqual(['wheelsOff', 'grandmaRoof'])
    expect(startPlaytest({ tier: 6, seed: 1, bugs: BUG_IDS }).bugs).toHaveLength(34)
  })

  it('knows a bug is on screen while it shows and not after', () => {
    const s = parkedWithFall()
    expect(bugsOnScreen(s)).toEqual(['hornStuck'])
    const fell = startPlaytest({ tier: 1, seed: 3, bugs: ['fallThrough'] })
    while (fell.car.pos[1] > -3) step(fell, NO_INPUT)
    expect(bugsOnScreen(fell)).toEqual(['fallThrough'])
  })

  it('files a bug reported within 3 seconds of it leaving the screen', () => {
    const s = parkedWithFall()
    until(s, s.seen.fallThrough!.until + REPORT_WINDOW - 0.2)
    expect(reportBug(s)).toEqual(['fallThrough', 'hornStuck'])
  })

  it('does not file a bug reported after its 3 seconds, or one that never showed', () => {
    const s = parkedWithFall()
    until(s, s.seen.fallThrough!.until + REPORT_WINDOW + 0.2)
    expect(reportBug(s)).toEqual(['hornStuck'])
    const r = playtestReport(s)
    expect(r.bugs).toEqual([
      { id: 'fallThrough', sightings: 1, found: false },
      { id: 'hornStuck', sightings: 1, found: true },
      { id: 'steerInverted', sightings: 0, found: false },
    ])
  })

  it('narrows a report to the bugs its words name', () => {
    const s = parkedWithFall()
    expect(reportBug(s, 'turn off that HONK')).toEqual(['hornStuck'])
    expect(reportBug(s, 'the steering is backwards')).toEqual([])
    expect(reportBug(s, 'the car fell through the floor')).toEqual(['fallThrough'])
  })

  it('files each bug once, and roasts a report only when nothing broken is on screen', () => {
    const s = startPlaytest({ tier: 1, seed: 3, bugs: ['hornStuck'] })
    step(s, NO_INPUT)
    expect(reportBug(s)).toEqual(['hornStuck'])
    expect(reportBug(s)).toEqual([])
    expect(s.toasts.at(-1)?.text).toBe('Already noted: The horn never stops')
    expect(s.moments.filter((m) => m.kind === 'falseReport')).toHaveLength(0)
    const clean = startPlaytest({ tier: 1, seed: 3, bugs: [] })
    step(clean, NO_INPUT)
    expect(reportBug(clean)).toEqual([])
    expect(clean.toasts.at(-1)?.text).toBe('Nothing broken there')
    expect(clean.moments.filter((m) => m.kind === 'falseReport')).toHaveLength(1)
  })

  it('reports exactly the bugs that were on screen and reported in time, over a whole messy playtest', () => {
    // An all-bugs Flip Lot with a player who reports every 2.5 s. The truth comes from the screen each tick, kept
    // apart from the playtest's own bookkeeping: when did each bug last show?
    const s = startPlaytest({ tier: 3, seed: 9, bugs: BUG_IDS })
    const lastShown: Partial<Record<string, number>> = {}
    const expected = new Set<string>()
    for (let i = 0; i < 60 * 60 && s.phase !== 'over'; i++) {
      step(s, botInput(s))
      for (const b of bugsOnScreen(s)) lastShown[b] = s.t
      if (i % 150 === 149) {
        const due = s.bugs.filter((b) => lastShown[b] !== undefined && s.t - lastShown[b]! <= REPORT_WINDOW + 1e-9 && !expected.has(b))
        due.forEach((b) => expected.add(b))
        expect(new Set(reportBug(s))).toEqual(new Set(due))
      }
    }
    const r = playtestReport(s)
    expect(new Set(r.bugs.filter((b) => b.found).map((b) => b.id))).toEqual(expected)
    expect(expected.size).toBeGreaterThan(5)
    // Every bug that showed has sightings, and nothing found that never showed.
    for (const b of r.bugs) if (b.found) expect(b.sightings).toBeGreaterThan(0)
  })

  it('stamps only the features none of whose bugs showed, and only when the goal is reached', () => {
    const clean = playtestReport(play(4, [], 120))
    expect(clean.stamped).toEqual(['car', 'track', 'blockyWorld', 'ramps', 'tricks', 'family', 'longRoad', 'supplies'])
    const cubes = playtestReport(play(4, ['familyCubes', 'hornStuck'], 120))
    expect(cubes.goalReached).toBe(true)
    expect(cubes.stamped).toEqual(['track', 'blockyWorld', 'ramps', 'tricks', 'longRoad', 'supplies'])
    const blocked = playtestReport(play(2, ['gatesShuffled'], 60))
    expect(blocked.goalReached).toBe(false)
    expect(blocked.stamped).toEqual([])
  })

  it('hands the simulation moments for the stream: gags, filed bugs, tricks, a crash and the goal', () => {
    const s = play(3, ['everythingKickflip'], 60, botInput, {
      each: (x) => {
        if (botWantsReport(x)) reportBug(x)
      },
    })
    const kinds = new Set(playtestReport(s).moments.map((m) => m.kind))
    for (const k of ['gag', 'filed', 'trick', 'goal'] as const) expect(kinds).toContain(k)
    // The bot may meet a tree on a corner after a long jump (a crash); it makes no false reports.
    expect([...kinds].filter((k) => !['gag', 'filed', 'trick', 'goal', 'crash'].includes(k))).toEqual([])
    // Floored into the side of the bus from 20 m away.
    const bus = play(3, [], 3, hold({ throttle: 1 }), {
      setup: (x) => {
        x.car.pos = [50, 0.95, -44]
        x.car.yaw = 0
      },
    })
    expect(playtestReport(bus).moments.map((m) => m.kind)).toContain('crash')
    const gag = s.moments.find((m) => m.kind === 'gag')
    expect(gag).toMatchObject({ bug: 'everythingKickflip', weight: 3 })
  })

  it('ends on Esc with what was played, and nothing moves after', () => {
    const s = play(5, [], 20)
    expect(s.phase).toBe('drive')
    quit(s)
    const r = playtestReport(s)
    expect(r.endReason).toBe('quit')
    expect(r.seconds).toBeGreaterThan(10)
    const z = s.car.pos[2]
    step(s, { ...NO_INPUT, throttle: 1 })
    expect(s.car.pos[2]).toBe(z)
  })

  it('runs whole with no screen and no person, for a simulation playing by itself', () => {
    expect(botPlaytest({ tier: 1, seed: 2, bugs: [] })).toMatchObject({ goalReached: true, stamped: ['car'] })
    const messy = botPlaytest({ tier: 6, seed: 2, bugs: BUG_IDS })
    expect(messy.endReason).not.toBeNull()
    expect(messy.bugs.filter((b) => b.found).length).toBeGreaterThan(3)
  })
})

// verify-builds-r1 found Last Exit's end card saying 347 m (the path driven, crashes included) beside a HUD saying 287 m
// from home.
it('on the highway the report counts metres from home, as the HUD does, not the path driven', () => {
  const weave = afterPacking((s) => ({ ...NO_INPUT, throttle: 1, steer: Math.sin(s.t * 0.6) }))
  const s = play(6, [], 300, weave)
  expect(s.phase).toBe('over')
  expect(s.stats.distance - distanceFromHome(s)).toBeGreaterThan(20)
  expect(playtestReport(s).distance).toBe(distanceFromHome(s))
  const lot = play(3, [], 20, weave)
  expect(playtestReport(lot).distance).toBe(Math.round(lot.stats.distance))
})

// verify-builds-r3: at 10.7 s Cone Rally's HUD read "Gate 3/3" and B toasted "Nothing broken there".
it('files gatesShuffled on any B while Cone Rally reads 3/3 after one gate', () => {
  const after: number[] = []
  play(2, ['gatesShuffled'], 45, botInput, {
    each: (s) => {
      if (!s.glitch.gatesWrong || s.phase !== 'drive') return
      after.push(s.t)
      expect(gateText(s)).toBe('3/3')
      expect(reportable(s), `t ${s.t.toFixed(2)}`).toContain('gatesShuffled')
    },
  })
  expect(after.length).toBeGreaterThan(60 * 20)
  const s = startPlaytest({ tier: 2, seed: 7, bugs: ['gatesShuffled'] })
  while (s.t < 10.7) step(s, botInput(s))
  expect(reportBug(s)).toEqual(['gatesShuffled'])
})

it('counts what the car looks like as on screen on the title and while packing, where the car is in view', () => {
  const title = startPlaytest({ tier: 6, seed: 3, bugs: ['hugeCar', 'familyCubes', 'grandmaRoof'] })
  step(title, NO_INPUT)
  expect(title.phase).toBe('title')
  expect(new Set(reportBug(title))).toEqual(new Set(['hugeCar', 'familyCubes', 'grandmaRoof']))
  const pack = startPlaytest({ tier: 5, seed: 3, bugs: ['familyInTrunk', 'fogWall'] })
  step(pack, NO_INPUT)
  expect(pack.phase).toBe('pack')
  // The storm's fog rolls in with the storm, once driving starts: packing shows the trunk, not a grey wall.
  expect(reportBug(pack)).toEqual(['familyInTrunk'])
  expect(frame(pack).scene.look.fogFar).toBeGreaterThan(100)
})

it('has the family say it the moment a quiet bug of the release shows', () => {
  const said = new Map<string, string>()
  play(6, ['nightNeverEnds', 'headlightsOff'], 200, botInput, {
    each: (s) => {
      for (const bug of ['nightNeverEnds', 'headlightsOff'] as const) {
        if (s.seen[bug]?.first === s.t && s.voice?.t === s.t) said.set(bug, `${s.voice.who}: ${s.voice.line}`)
      }
    },
  })
  expect(Object.fromEntries(said)).toEqual({
    headlightsOff: 'Grandma: why are the headlights off',
    nightNeverEnds: "Mom: shouldn't the sun be up by now",
  })
})

// (play-w3f) SPEC 5 lists saying a bug and typing it as ways to report one, and only the builds part page passed words
// to a report: on the desk, words said or a Say line sent during a playtest filed nothing.
describe('words said or typed in a playtest', () => {
  /** A sound key, the form speech's words reach the window in (sim/systems/senses/sound.ts). */
  const key = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/ck|c|q/g, 'k')
  const moments = (s: DriveState) => s.moments.map((m) => m.kind)

  it('file the bugs they name that are on screen, or were within 3 s, and nothing else', () => {
    const s = parkedWithFall()
    expect(wordsReport(s, ['bro', 'the', 'horn', 'is', 'stuck'])).toEqual(['hornStuck'])
    expect(wordsReport(s, ['the', 'car', 'fell', 'through', 'the', 'floor'].map(key), key)).toEqual(['fallThrough'])
    expect(s.found).toEqual(['hornStuck', 'fallThrough'])
  })

  it('file every bug on screen with a cue word, as B does', () => {
    const s = parkedWithFall()
    expect(wordsReport(s, ['thats', 'a', 'BUG'])).toEqual(['fallThrough', 'hornStuck'])
  })

  it('are talk, not a false report, when they name nothing on screen or come too late', () => {
    const s = parkedWithFall()
    until(s, s.seen.fallThrough!.until + REPORT_WINDOW + 0.2)
    const before = moments(s).length
    expect(wordsReport(s, ['the', 'car', 'fell', 'through', 'the', 'floor'])).toEqual([])
    expect(wordsReport(s, ['chat', 'is', 'this', 'fun'])).toEqual([])
    expect(moments(s).length).toBe(before)
  })

  // Regression (verify-playfix-w3g-r2): speech comes about a second after the words are said, and the 3 s were judged
  // from when it came, so a bug named 2 to 3 s after it left the screen was never filed.
  it('that come `late` s after they were said are judged from when they were said', () => {
    // (The fall shows again 4 s after it leaves: every moment here is before that.)
    const fell = ['the', 'car', 'fell', 'through', 'the', 'floor']
    const s = parkedWithFall()
    const left = s.seen.fallThrough!.until
    until(s, left + REPORT_WINDOW + 0.5) // said 2.25 s after it left, come 1.25 s later
    expect(wordsReport(s, fell)).toEqual([]) // judged when they came, they were too late
    expect(wordsReport(s, fell, undefined, 1.25)).toEqual(['fallThrough'])
    const t = parkedWithFall()
    until(t, left + REPORT_WINDOW + 0.2 + 0.5) // said 0.2 s past the 3 s, come 0.5 s later
    expect(t.seen.fallThrough!.until).toBe(left)
    expect(wordsReport(t, fell, undefined, 0.5)).toEqual([])
  })
})
