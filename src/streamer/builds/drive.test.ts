import { describe, expect, it } from 'vitest'
import { BUG_IDS } from './bugs'
import { botInput } from './bot'
import { step } from './engine'
import { NO_KEYS, keyDriver, keysInput, type Keys } from './keyDriver'
import { BUILDS, FEATURES, TIERS, tierAt } from './ladder'
import { qYaw } from './math'
import { LOT_PADS } from './world'
import { botPlaytest, playtestReport, reportBug, startPlaytest } from './playtest'
import { allFinite, frame, play, type Script } from './testkit'
import { NO_INPUT, type DriveState, type Tier } from './types'

// The shared engine: it replays from a seed, every build survives 20 seconds of any input, and the ladder climbs.

const tiers = TIERS.map((t) => t.tier)

/** A fixed script that touches every control: throttle, steering, air tricks, the horn, cards, pauses, packing. */
const wild: Script = (s: DriveState) => {
  const k = s.tick
  if (s.phase === 'title') return { ...NO_INPUT, start: k > 30 }
  if (s.phase === 'pack') {
    const cmds = ['right', 'place', 'down', 'rotate', 'place', 'next', 'left', 'place'] as const
    return { ...NO_INPUT, pack: k % 7 === 0 ? cmds[(k / 7) % cmds.length]! : k > 900 ? 'done' : null }
  }
  return {
    ...NO_INPUT,
    throttle: k % 600 < 450 ? 1 : -1,
    steer: Math.sin(k / 40),
    pitch: k % 200 < 100 ? 1 : -1,
    spin: Math.cos(k / 70),
    horn: k % 300 < 20,
    choice: s.card && k % 50 === 0 ? ((k / 50) % 2 === 0 ? 0 : 1) : null,
    pause: k % 700 === 0 || k % 700 === 90,
  }
}

describe('the driving engine', () => {
  it.each(tiers)('replays tier %i exactly from its seed', (tier) => {
    const run = () =>
      play(tier as Tier, BUG_IDS, 20, botInput, {
        seed: 31,
        each: (s) => {
          if (s.tick % 97 === 0) reportBug(s)
        },
      })
    expect(JSON.stringify(run())).toBe(JSON.stringify(run()))
  })

  it('lays out a different course from a different seed', () => {
    const cones = (seed: number) => play(1, [], 0, botInput, { seed }).props.filter((p) => p.kind === 'cone').map((p) => p.pos)
    expect(cones(1)).not.toEqual(cones(2))
  })

  it.each(tiers)('runs tier %i for 20 seconds of every kind of input without error', (tier) => {
    for (const bugs of [[], BUG_IDS]) {
      for (const script of [wild, botInput]) {
        const s = play(tier as Tier, bugs, 20, script)
        expect(allFinite(s)).toBe(true)
        expect(s.t).toBeGreaterThan(4.9)
        expect(() => frame(s)).not.toThrow()
        expect(frame(s).boxes.length).toBeGreaterThan(100)
      }
    }
  })
})

// verify-builds-w2-r2 found that W also flipped the car in the air: a player holding it down front-flipped off every
// highway ramp and wrecked, 8 times in 40 s on Trail West, and the respawn put the car back before the same ramp. A and
// D, pressed in the air to steer at the road, barrel-rolled it onto its side the same way.
describe('a player on the keyboard', () => {
  const key = (x: number) => (x > 0.3 ? 1 : x < -0.3 ? -1 : 0)
  /** W down the whole drive, steering at the road with A and D on the ground and in the air, as the keys send them. */
  const holdW: Script = (s) => {
    const b = botInput(s)
    if (s.phase !== 'drive' || s.card) return b
    return { ...b, throttle: 1, pitch: 1, steer: key(b.steer), spin: key(b.steer) }
  }

  it.each([4, 5, 6] as Tier[])('holds W over every ramp of tier %i without a wreck, and reaches the goal', (tier) => {
    for (const seed of [7, 3, 1]) {
      let wrecks = 0
      let was = 0
      const s = play(tier, [], 200, holdW, {
        seed,
        each: (x) => {
          if (x.car.wrecked > 0 && was <= 0) wrecks++
          was = x.car.wrecked
        },
      })
      expect({ seed, wrecks, goal: s.goalReached }).toEqual({ seed, wrecks: 0, goal: true })
    }
  })

  it('flips on Flip Lot with W pressed in the air, and is told so while it holds W over the jumps', () => {
    const lines: string[] = []
    const said = (x: DriveState) => lines.push(...x.toasts.filter((t) => t.t === x.t).map((t) => t.text))
    const held = play(3, [], 30, holdW, { each: said })
    expect(held.moments.filter((m) => m.kind === 'trick' && /flip/.test(m.name))).toEqual([])
    expect(lines.filter((l) => l === 'Tap W in the air to flip')).toHaveLength(1)
    // Let go of W as the car leaves the ramp, then press it as the bot would.
    const tapper: Script = (s) => {
      const b = botInput(s)
      if (s.phase !== 'drive' || s.card) return b
      return s.car.grounded ? { ...b, throttle: 1, pitch: 1 } : s.car.air.time < 0.1 ? { ...b, pitch: 0 } : b
    }
    // A bug left to find (hornStuck: a sound and a bubble) keeps the drive on past its 2,000 points.
    const tapped = play(3, ['hornStuck'], 30, tapper)
    expect(tapped.moments.filter((m) => m.kind === 'trick' && /Frontflip/.test(m.name)).length).toBeGreaterThan(2)
  })

  // play-w3d: five keyboard tries at Last Exit 1.0 were all caught by the storm, while the bot, steering by an analog
  // value, reached the goal. keyDriver.ts plays by key presses only, 200 ms late, with slips; keyboard.check.ts runs it
  // over every tier and seed. These are runs it lost before: pinned nose first against a wreck until the storm came
  // (tier 5 seed 5, tier 6 seed 5), too slow for the 1.0's 1,800 m in 90 s (tier 6 seed 6), and flips that kept
  // turning after W came up and bounced on onto the roof (tier 3 seed 4, eight wrecks).
  it.each([
    [5, 5],
    [6, 5],
    [6, 6],
    [3, 4],
  ] as [Tier, number][])('reaches the goal of tier %i on seed %i by key presses alone', (tier, seed) => {
    const s = play(tier, [], 200, keyDriver({ seed }), { seed })
    // A score or a distance does not end the drive at once; with no bug on to find, it ends itself 3 s after.
    expect({ goal: s.goalReached, end: s.endReason }).toEqual({ goal: true, end: 'goal' })
  })

  // verify-builds2-w3e-r1: the storm crept along at 13 to 18 m/s, so a driver who kept to the road was 250 to 550 m
  // ahead of it by the middle of the drive, and a stop of 5 or 10 s cost nothing.
  it.each([5, 6] as Tier[])('is caught by the storm on tier %i when it lets go of every key for 5 s, early, midway or late', (tier) => {
    const ends = [10, 30, 60].map((at) => {
      const k = keyDriver({ seed: 2 })
      const stop: Script = (s) => {
        const t = s.t - s.driveStart
        return s.phase === 'drive' && !s.card && t >= at && t < at + 5 ? keysInput(NO_KEYS) : k(s)
      }
      const s = play(tier, [], 200, stop, { seed: 2 })
      return { at, end: s.endReason, goal: s.goalReached }
    })
    expect(ends).toEqual([10, 30, 60].map((at) => ({ at, end: 'storm', goal: false })))
  })

  // The same 5 s with W held, pinned against something: a mistake, not a stop. When the storm was held 45 m back to
  // catch the stop, 4 s pinned on the first wreck in Chrome's input lag ended the drive at 58 m.
  it('is not caught when it stands 5 s pinned with W held, nor when it pauses 3 s', () => {
    const run = (keys: Keys, secs: number) => {
      const k = keyDriver({ seed: 2 })
      let pinned: number[] | null = null
      return play(6, [], 200, (s) => {
        const t = s.t - s.driveStart
        if (s.phase !== 'drive' || s.card || t < 30 || t >= 30 + secs) return k(s)
        pinned ??= [...s.car.pos]
        s.car.pos = [pinned[0]!, pinned[1]!, pinned[2]!]
        s.car.vel = [0, 0, 0]
        return keysInput(keys)
      }, { seed: 2 })
    }
    expect(run({ ...NO_KEYS, up: true }, 5)).toMatchObject({ goalReached: true, endReason: 'goal' })
    expect(run(NO_KEYS, 3)).toMatchObject({ goalReached: true, endReason: 'goal' })
    expect(run(NO_KEYS, 5)).toMatchObject({ goalReached: false, endReason: 'storm' })
  })

  it('is caught by the storm when it dawdles on Last Exit 1.0', () => {
    const d = keyDriver({ seed: 1 })
    const dawdle: Script = (s) => {
      const i = d(s)
      return s.phase === 'drive' && Math.floor(s.t - s.driveStart) % 2 === 1 ? { ...i, throttle: Math.min(0, i.throttle) } : i
    }
    expect(play(6, [], 200, dawdle, { seed: 1 }).endReason).toBe('storm')
  })

  it('steers off a wreck it drove into nose first, with W held and a steering key until it points clear', () => {
    // Packed the way the bot packs, and on the road.
    const s = startPlaytest({ tier: 5, seed: 7, bugs: [] })
    while (s.phase !== 'drive') step(s, botInput(s))
    const wreck = s.props.find((p) => p.kind === 'wreck' && p.pos[2] > s.car.pos[2] + 40)!
    // Square on to the wreck at 12 m/s, 6 m short of it.
    s.car.pos = [wreck.pos[0], wreck.pos[1] + 0.95, wreck.pos[2] - 6]
    s.car.yaw = 0
    s.car.rot = qYaw(0)
    s.car.vel = [0, 0, 12]
    for (let i = 0; i < 60 * 4 && s.phase === 'drive'; i++) step(s, keysInput({ ...NO_KEYS, up: true, right: s.car.yaw > -0.7 }))
    expect(s.car.pos[2]).toBeGreaterThan(wreck.pos[2] + 3)
  })

  it('stops a flip turning once W comes up', () => {
    const s = startPlaytest({ tier: 3, seed: 7, bugs: [] })
    s.phase = 'drive'
    s.car.pos = [0, 40, 0]
    s.car.grounded = false
    s.car.held = { pitch: 0, spin: 0 }
    for (let i = 0; i < 24; i++) step(s, keysInput({ ...NO_KEYS, up: true }))
    const turning = Math.hypot(...s.car.spin)
    for (let i = 0; i < 18; i++) step(s, keysInput(NO_KEYS))
    expect(turning).toBeGreaterThan(4)
    expect(Math.hypot(...s.car.spin)).toBeLessThan(turning * 0.25)
  })
})

describe('the storm', () => {
  it('waits while a stop’s card is read, and Fill up brings it 20 m closer instead of holding the car', () => {
    const s = startPlaytest({ tier: 5, seed: 7, bugs: [] })
    while (!s.card && s.phase !== 'over') step(s, botInput(s))
    expect(s.card?.card).toBe('gasStation')
    const at = s.storm.z
    for (let i = 0; i < 60 * 4; i++) step(s, { ...NO_INPUT, choice: null })
    expect(s.storm.z).toBe(at)
    step(s, { ...NO_INPUT, choice: 0 })
    expect(s.storm.z - at).toBeGreaterThan(20)
    expect(s.storm.z - at).toBeLessThan(21)
    expect(s.waitLeft).toBe(0)
  })
})

// play-w3d: Flip Lot read as "an almost empty orange screen with a small car". It should read at a glance as a place
// to do tricks: ramps, marks, something to aim at, a score that moves.
describe('Flip Lot', () => {
  it('paints a target where each side of the loop lands, and a flip landed on one pays BULLSEYE', () => {
    const { boxes } = frame(play(3, [], 0.1))
    const red = (b: { col: number[] }) => b.col[0]! > 0.8 && b.col[1]! < 0.3 && b.col[2]! < 0.3
    for (const p of LOT_PADS) expect(boxes.some((b) => red(b) && Math.hypot(b.c[0] - p.x, b.c[2] - p.z) < 1)).toBe(true)
    const lines: string[] = []
    const s = play(3, [], 12, botInput, { each: (x) => lines.push(...x.toasts.filter((t) => t.t === x.t).map((t) => t.text)) })
    expect(lines).toContain('BULLSEYE  +300')
    // Only a flip or a roll pays it: a plain jump onto a target does not.
    expect(lines.filter((l) => l.startsWith('BULLSEYE')).length).toBeLessThanOrEqual(s.stats.tricks)
  })
})

describe('the ladder', () => {
  it('names the seven builds of SPEC section 2 in tier order', () => {
    expect(TIERS.map((t) => t.title)).toEqual([
      'Baseplate',
      'CAR GAME (1)',
      'Cone Rally',
      'Flip Lot',
      'Trail West',
      'Last Exit (beta)',
      'Last Exit 1.0',
    ])
  })

  it('reaches each tier at the economy thresholds, and the 15 features add up to 10,000 points', () => {
    expect(TIERS.map((t) => t.points)).toEqual([0, 300, 1000, 2500, 4500, 7000, 10000])
    expect(tierAt(299)).toBe(0)
    expect(tierAt(300)).toBe(1)
    expect(tierAt(9999)).toBe(5)
    expect(tierAt(10000)).toBe(6)
    expect(Object.values(FEATURES).reduce((a, f) => a + f.points, 0)).toBe(10000)
  })

  it('gives every build more of the game than the one before', () => {
    for (let i = 1; i < TIERS.length; i++) {
      const before = BUILDS[TIERS[i - 1]!.build].features
      const now = BUILDS[TIERS[i]!.build].features
      expect(now.length).toBeGreaterThan(before.length)
      for (const f of before) expect(now).toContain(f)
    }
    expect(BUILDS.lastExit.features).toHaveLength(15)
  })

  // verify-builds-r3 found the clean bot reaching Last Exit's goal on 47 of 60 seeds (beta) and 19 of 60 (1.0): it
  // flipped off highway ramps too short to land a flip, and hit wrecks it swerved round too late, or landed on.
  it.each(tiers.filter((t) => t > 0))('lets a driver reach the goal of tier %i with no bugs on every seed, and stamps its features', (tier) => {
    const seeds = tier >= 5 ? 24 : 8
    const missed: number[] = []
    for (let seed = 0; seed < seeds; seed++) {
      const r = botPlaytest({ tier: tier as Tier, seed, bugs: [] })
      if (!r.goalReached || r.stamped.length !== BUILDS[TIERS[tier]!.build].features.length) missed.push(seed)
    }
    expect(missed).toEqual([])
  })

  // Late in the game the playtests carry the stream, so a clean build must not go quiet: something happens on screen
  // (a toast, a card, a jump, a line, lightning) at least every 8 s of its first 30.
  it.each(tiers.filter((t) => t > 0))('keeps tier %i busy through the first 30 s of a clean playtest', (tier) => {
    const quiet: string[] = []
    for (const seed of [7, 1]) {
      let last = 0
      let toast: unknown = null
      let card = false
      let grounded = true
      let line = -1
      let flash = 0
      const s = startPlaytest({ tier: tier as Tier, seed, bugs: [] })
      for (let i = 1; i <= 60 * 30 && s.phase !== 'over'; i++) {
        step(s, botInput(s))
        const happened =
          s.toasts.at(-1) !== toast ||
          (s.card !== null && !card) ||
          (grounded && !s.car.grounded) ||
          (s.voice !== null && s.voice.t !== line) ||
          (s.flash > 0.9 && flash <= 0.9)
        toast = s.toasts.at(-1)
        card = s.card !== null
        grounded = s.car.grounded
        line = s.voice?.t ?? -1
        flash = s.flash
        if (happened) last = i / 60
        if (i / 60 - last > 8) quiet.push(`seed ${seed}: quiet from ${last.toFixed(1)} s`)
        if (i / 60 - last > 8) break
      }
    }
    expect(quiet).toEqual([])
  })

  // Holding W in Cone Rally ran the car past the drawn lot into nothing: the ground went on where none was drawn.
  it('ends the lot where its ground stops being drawn: a car that drives off falls off the map and comes back', () => {
    const s = play(2, [], 14, (x) => ({ ...NO_INPUT, throttle: x.stats.respawns > 0 ? 0 : 1 }))
    expect(s.stats.respawns).toBe(1)
    expect(s.toasts.map((t) => t.text)).toContain('You fell off the map')
    expect(Math.abs(s.car.pos[2])).toBeLessThan(120)
  })

  // play3-first: a new player drove over the green pad, past its pole, and the cap ran out: only the pole counted.
  it('CAR GAME: driving onto the green pad reaches the goal, not only hitting its pole', () => {
    const onPad = startPlaytest({ tier: 1, seed: 7, bugs: [] })
    onPad.car.pos = [2.5, 0.95, 87.5] // a corner of the 6 m pad, 3.5 m from the pole
    step(onPad, NO_INPUT)
    expect(onPad.goalReached).toBe(true)
    const short = startPlaytest({ tier: 1, seed: 7, bugs: [] })
    short.car.pos = [0, 0.95, 84] // the nose short of the pad's edge
    step(short, NO_INPUT)
    expect(short.goalReached).toBe(false)
  })

  it('shows an empty baseplate for 5 seconds and says there is nothing to play yet', () => {
    const s = play(0, BUG_IDS, 10)
    const r = playtestReport(s)
    expect(r).toMatchObject({ endReason: 'time', goalReached: false, stamped: [], bugs: [] })
    expect(s.t).toBeCloseTo(5, 1)
    expect(s.toasts.at(-1)?.text).toBe('There is nothing to play yet')
  })
})
