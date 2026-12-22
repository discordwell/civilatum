// Deadwatch as a first-person shooter (user, 2026-12-21: "It should behave more like an actual first-person shooter"):
// you walk, turn and shoot in a place with walls, the dead come for you round them, and what the report says of it.
import { describe, expect, it } from 'vitest'
import { GHOULS, poseOf } from './bodies'
import { BOT_KINDS, createBot } from './bot'
import {
  BREAK_SEC, DOWN_SEC, DT, EYE, GUNS, INTRO_SEC, MAX_HP, STILL, WALK,
  createDeadwatch, eyeOf, lookAlong, mostIn, step, traceShot, waveSize, wrap,
} from './engine'
import type { DeadwatchEvent, DeadwatchInput, DeadwatchState, Ghoul, GhoulKind, Point3 } from './engine'
import { COLS, OPENINGS, ROWS, SOLIDS, WALKABLE, castRay, cellOf, distances, NO_WAY } from './map'
import { FULL_MARKS_KPM, GLANCE_SEC, WINDOW_SEC, killsAMinute, makeReport, perfOf, roundHitRate, roundPlayedSec } from './report'
import type { DeadwatchReport } from './report'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'

const run = (s: DeadwatchState, sec: number, input: Partial<DeadwatchInput> = {}): DeadwatchEvent[] => {
  const out: DeadwatchEvent[] = []
  for (const end = s.t + sec - DT / 2; s.t < end; ) out.push(...step(s, { ...STILL, ...input }))
  return out
}

/** A match with nobody in it and nobody coming, the player at (x, z) looking along `yaw`. */
function alone(x = 9.5, z = 11.5, yaw = 0): DeadwatchState {
  const s = createDeadwatch({ seed: 1 })
  run(s, INTRO_SEC + 0.1)
  Object.assign(s, { ghouls: [], toCome: 1, nextSpawnAt: Infinity })
  Object.assign(s.player, { x, z, px: x, pz: z, yaw, pitch: 0 })
  return s
}

/** One of the dead put on the floor at (x, z), walking. */
function put(s: DeadwatchState, kind: GhoulKind, x: number, z: number): Ghoul {
  const g: Ghoul = {
    ...{ id: s.nextId++, kind, hp: GHOULS[kind].hp, x, z, px: x, pz: z, yaw: 0, pace: GHOULS[kind].pace[0] },
    ...{ act: 'walk', actAt: s.t, actEnd: Infinity, gait: 0, kx: 0, kz: 0, opening: 0, toX: x, toZ: z, lookAt: 0 },
    ...{ clear: true, hitAt: -99, look: 0.5, diedAt: null, headshot: false },
  }
  s.ghouls.push(g)
  return g
}

/** Turns the player onto a point. */
function lookAt(s: DeadwatchState, p: Point3): void {
  const o = eyeOf(s.player)
  s.player.yaw = Math.atan2(p.x - o.x, -(p.z - o.z))
  s.player.pitch = Math.atan2(p.y - o.y, Math.hypot(p.x - o.x, p.z - o.z))
}

const shoot = (s: DeadwatchState): DeadwatchEvent[] => [...step(s, { ...STILL, trigger: true }), ...step(s, STILL)]

describe('the place', () => {
  it('is shut but for the openings, and every opening and corner of the floor is a walk from the start', () => {
    const dist = distances(cellOf(9.5, 11.5))
    WALKABLE.forEach((ok, i) => ok && expect(dist[i], `square ${i % COLS}, ${Math.floor(i / COLS)}`).toBeLessThan(NO_WAY))
    expect(OPENINGS.length).toBeGreaterThanOrEqual(6)
    for (const o of OPENINGS) expect(WALKABLE[cellOf(o.in.x, o.in.z)], `opening ${o.id}`).toBe(true)
    for (let i = 0; i < COLS * ROWS; i++) {
      const [c, r] = [i % COLS, Math.floor(i / COLS)]
      if (c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1) expect(WALKABLE[i], `${c}, ${r}`).toBe(false)
    }
  })
})

describe('walking and turning', () => {
  it('W, A, S and D walk along the way the player faces, at a walking pace, and stop when let go', () => {
    for (const [walk, yaw, dx, dz] of [
      [{ fwd: 1, side: 0 }, 0, 0, -1],
      [{ fwd: -1, side: 0 }, 0, 0, 1],
      [{ fwd: 0, side: 1 }, 0, 1, 0],
      [{ fwd: 0, side: -1 }, 0, -1, 0],
      [{ fwd: 1, side: 0 }, Math.PI / 2, 1, 0],
    ] as const) {
      const s = alone(6.5, 16.5, yaw)
      run(s, 0.4, { walk })
      const went = { x: s.player.x - 6.5, z: s.player.z - 16.5 }
      const along = went.x * dx + went.z * dz
      expect(along, JSON.stringify(walk)).toBeGreaterThan(0.4 * WALK * 0.6)
      expect(along).toBeLessThanOrEqual(0.4 * WALK)
      expect(Math.abs(went.x * dz - went.z * dx)).toBeLessThan(0.01)
      run(s, 0.4)
      const { x, z } = s.player
      run(s, 0.2)
      expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeLessThan(0.01)
    }
  })

  it('from the start, W alone walks a new player down the aisle, into nothing', () => {
    const s = createDeadwatch({ seed: 1 })
    const { x, z } = s.player
    run(s, 2.5, { walk: { fwd: 1, side: 0 } })
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeGreaterThan(2.5 * WALK * 0.95)
  })

  it('walls stop the player, who slides along them; no walk ends inside one', () => {
    const s = alone(9.5, 11.5, 0) // the tram is 2.5 m north
    run(s, 3, { walk: { fwd: 1, side: 0 } })
    expect(s.player.z).toBeCloseTo(9.32, 1)
    const { x } = s.player
    run(s, 0.8, { walk: { fwd: 1, side: 1 } })
    expect(s.player.x - x).toBeGreaterThan(1.2)
    // Anywhere, any way, for a minute: never inside a wall.
    const bot = createBot('wander', 3)
    const w = createDeadwatch({ seed: 3 })
    while (w.t < 60) {
      step(w, { ...bot.input(w), run: true })
      const p = w.player
      const inside = SOLIDS.find((b) => b.y0 < 1 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1)
      if (inside) expect.fail(`inside a ${inside.kind} at ${p.x}, ${p.z}`)
    }
  })

  it('the view turns by exactly what the hand turned it, in one step or in ten, and stops at straight up', () => {
    const one = alone()
    step(one, { ...STILL, turn: { yaw: 0.5, pitch: 0.2 } })
    const ten = alone()
    for (let i = 0; i < 10; i++) step(ten, { ...STILL, turn: { yaw: 0.05, pitch: 0.02 } })
    expect(one.player.yaw).toBeCloseTo(0.5, 9)
    expect(ten.player.yaw).toBeCloseTo(0.5, 9)
    expect(ten.player.pitch).toBeCloseTo(0.2, 9)
    step(one, { ...STILL, turn: { yaw: 0, pitch: 9 } })
    expect(one.player.pitch).toBeLessThan(Math.PI / 2)
  })
})

describe('shooting', () => {
  it('goes where the crosshair is: a head shot drops a walker at once, and three to the body do', () => {
    const s = alone(6.5, 16.5, Math.PI / 2)
    const g = put(s, 'walker', 12, 16.5)
    lookAt(s, poseOf(g, s.t).head)
    const events = shoot(s)
    expect(events).toContainEqual(expect.objectContaining({ type: 'kill', id: g.id, headshot: true }))
    expect(s.totals).toMatchObject({ shots: 1, hits: 1, kills: 1, headshots: 1 })
    const b = put(s, 'walker', 12, 16.5)
    for (let i = 0; i < 3; i++) {
      expect(s.ghouls).toContain(b)
      const p = poseOf(b, s.t)
      lookAt(s, { x: p.hips.x, y: p.hips.y + 0.2, z: p.hips.z })
      shoot(s)
      run(s, 0.3)
    }
    expect(s.ghouls).not.toContain(b)
    expect(s.totals.headshots).toBe(1)
  })

  it('walls and crates stop a shot, and a shot over a crate passes', () => {
    const s = alone(9.5, 11.5, 0)
    const behind = put(s, 'walker', 9.5, 4.5) // the far side of the tram
    lookAt(s, poseOf(behind, s.t).head)
    const o = eyeOf(s.player)
    expect(traceShot(s, o, lookAlong(s.player.yaw, s.player.pitch))).toMatchObject({ kind: 'solid', solid: { kind: 'tram' } })
    // A crate 1.1 m tall between them: the legs are hidden, the head is not.
    const c = SOLIDS.find((b) => b.kind === 'crate' && b.y1 < 1.5 && b.z0 >= 15)!
    const mid = { x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 }
    const t = alone(mid.x - 3, mid.z, Math.PI / 2)
    const g = put(t, 'walker', mid.x + 1.5, mid.z)
    const p = poseOf(g, t.t)
    lookAt(t, { ...p.feet, y: 0.3 })
    expect(traceShot(t, eyeOf(t.player), lookAlong(t.player.yaw, t.player.pitch))).toMatchObject({ kind: 'solid', solid: { kind: 'crate' } })
    lookAt(t, p.head)
    expect(traceShot(t, eyeOf(t.player), lookAlong(t.player.yaw, t.player.pitch))).toMatchObject({ kind: 'ghoul', part: 'head' })
  })

  it('a pull of the trigger is one shot however long it is held, the magazine empties, and R fills it', () => {
    const s = alone()
    run(s, 2, { trigger: true })
    expect(s.totals.shots).toBe(1)
    run(s, 0.1)
    for (let i = 1; i < GUNS.pistol.mag; i++) {
      shoot(s)
      run(s, 0.15)
    }
    expect(s.player.mag.pistol).toBe(0)
    expect(shoot(s).map((e) => e.type)).toContain('dry') // and it reloads by itself
    expect(s.totals.shots).toBe(GUNS.pistol.mag)
    run(s, GUNS.pistol.reload + 0.1)
    expect(s.player.mag.pistol).toBe(GUNS.pistol.mag)
    shoot(s)
    step(s, { ...STILL, reload: true })
    expect(s.player.reloadUntil).not.toBeNull()
  })

  it('a click just before the gun is ready still fires: no click is lost to the gap between shots', () => {
    const s = alone()
    shoot(s)
    run(s, 0.05)
    shoot(s)
    run(s, 0.2)
    expect(s.totals.shots).toBe(2)
  })

  it('the big one drops a shotgun; walking over it takes it, Q swaps, and it is spent for the pistol', () => {
    const s = alone(6.5, 16.5, Math.PI / 2)
    const g = put(s, 'brute', 9, 16.5)
    g.hp = 1
    lookAt(s, poseOf(g, s.t).head)
    expect(shoot(s).map((e) => e.type)).toContain('loot')
    s.player.pitch = 0
    const seen = run(s, 1.2, { walk: { fwd: 1, side: 0 } }).map((e) => e.type)
    expect(seen).toContain('pickup')
    expect(s.player.gun).toBe('shotgun')
    run(s, 0.6)
    const far = put(s, 'walker', s.player.x + 2, 16.5)
    lookAt(s, poseOf(far, s.t).hips)
    shoot(s)
    expect(s.ghouls).not.toContain(far)
    expect(s.totals.shots).toBe(2) // one pull is one shot, whatever flew
    step(s, { ...STILL, swap: true })
    expect(s.player.gun).toBe('pistol')
    step(s, { ...STILL, swap: true })
    Object.assign(s.player, { shells: 0, mag: { pistol: 3, shotgun: 1 } })
    run(s, 1)
    shoot(s)
    expect(s.player.gun).toBe('pistol')
  })
})

describe('the dead', () => {
  it('come from every opening, round the walls, to a player who stands anywhere, and hurt him', () => {
    for (const [x, z] of [[9.5, 11.5], [24, 6], [2.5, 2.5], [25, 17], [12, 4.5]] as const)
      for (const o of OPENINGS) {
        const s = alone(x, z)
        const g = put(s, 'runner', o.in.x, o.in.z)
        const events = run(s, 25)
        const why = `from opening ${o.id} to ${x}, ${z}: it stands at ${g.x.toFixed(1)}, ${g.z.toFixed(1)}`
        expect(events.some((e) => e.type === 'hurt'), why).toBe(true)
        expect(castRay(eyeOf(s.player), { x: 0, y: -1, z: 0 })?.t).toBeCloseTo(EYE, 6)
      }
  })

  it('swing before they hurt, and a player who steps back out of reach in time is not hit', () => {
    const s = alone(6.5, 16.5, Math.PI / 2)
    put(s, 'walker', 7.6, 16.5)
    const at = (events: DeadwatchEvent[], type: string): boolean => events.some((e) => e.type === type)
    let warned = false
    while (!warned) warned = at(step(s, STILL), 'swing')
    expect(at(run(s, GHOULS.walker.windup + 0.05, { walk: { fwd: -1, side: 0 } }), 'hurt')).toBe(false)
    expect(s.player.hp).toBe(MAX_HP)
    expect(at(run(s, 8), 'hurt')).toBe(true)
  })

  it('hit the head or the body, the head harder; out of health the player is down a few seconds, then back in', () => {
    const blows = new Map<string, Set<number>>()
    const s = alone(6.5, 16.5, Math.PI / 2)
    put(s, 'walker', 8, 16.5)
    let downAt: number | null = null
    let upAt: number | null = null
    while (s.t < 120) {
      for (const e of step(s, STILL)) {
        if (e.type === 'hurt' && s.player.hp > 0) blows.set(e.part, (blows.get(e.part) ?? new Set()).add(e.damage))
        if (e.type === 'death') downAt ??= s.t
        if (e.type === 'respawn') upAt ??= s.t
      }
      if (s.phase === 'down') expect(s.player.hp).toBe(0)
    }
    expect([...blows.get('body')!]).toEqual([GHOULS.walker.damage])
    expect(Math.min(...blows.get('head')!)).toBeGreaterThan(GHOULS.walker.damage)
    expect(upAt! - downAt!).toBeCloseTo(DOWN_SEC, 1)
    expect(s.totals.deaths).toBeGreaterThan(1)
  })

  it('a player let be gets his health back', () => {
    const s = alone()
    s.player.hp = 20
    s.player.lastHurtAt = s.t
    run(s, 2)
    expect(s.player.hp).toBe(20)
    run(s, 8)
    expect(s.player.hp).toBe(MAX_HP)
  })
})

describe('waves', () => {
  it('grow, end when the last of one is down, and the next comes after a breath', () => {
    const h = deadwatchHands('sharp', 5)
    const s = h.match
    const size: number[] = []
    let clearedAt = 0
    let most = 0
    while (s.round < 5) {
      const { round } = s
      for (const e of step(s, h.player.input(s))) {
        if (e.type === 'cleared') {
          size.push(s.roundTotals.kills)
          clearedAt = s.t
          expect(most, `round ${round}`).toBeLessThanOrEqual(mostIn(round))
          most = 0
        }
        if (e.type === 'wave' && e.round > 1) expect(s.t - clearedAt).toBeCloseTo(BREAK_SEC, 1)
      }
      most = Math.max(most, s.ghouls.length)
    }
    expect(size).toEqual([1, 2, 3, 4].map(waveSize))
    expect([...size].sort((a, b) => a - b)).toEqual(size)
  })

  it('a match replays exactly from its seed and inputs, and another seed is another match', () => {
    const play = (seed: number): string => {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 60)
      return JSON.stringify(h.match)
    }
    expect(play(41)).toBe(play(41))
    expect(play(42)).not.toBe(play(41))
    expect(play(41)).not.toMatch(/NaN|Infinity/)
  })

  it('no hand is ever told where the dead are: with nothing to see it does the same whoever is behind the wall', () => {
    const inputs = (more: boolean): string => {
      const h = deadwatchHands('pro', 9)
      const s = alone(24, 6, 0)
      if (more) put(s, 'walker', 2.5, 2.5)
      const out: string[] = []
      for (let i = 0; i < 90; i++) {
        const input = h.player.input(s)
        out.push(JSON.stringify(input))
        step(s, input)
      }
      return out.join()
    }
    expect(inputs(true)).toBe(inputs(false))
  })
})

/** The reports of a match one of the ways of not playing is left with, a second apart. */
function reports(kind: Parameters<typeof deadwatchHands>[0], seed: number, sec: number): DeadwatchReport[] {
  const h = deadwatchHands(kind, seed)
  return playDeadwatch(h, sec).flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))
}

// (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are just
// going to be so annoyed."
describe('sitting around and autopilot', () => {
  // Judged from 20 s in, with the wave on and the player up: the count-in, the walk of the first ones in and the
  // seconds on the floor are no evidence either way.
  it.each(BOT_KINDS)('%s is never taken for play for long, whatever the seed', (kind) => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const judged = reports(kind, seed, 180).filter((r) => r.at >= 20 && r.phase === 'play')
      const passed = judged.filter((r) => r.status.kind === 'active').length / judged.length
      expect(judged.length, `seed ${seed}`).toBeGreaterThan(60)
      expect(passed, `seed ${seed}: read as play ${Math.round(100 * passed)}% of ${judged.length} s`).toBeLessThan(0.15)
    }
  })

  it('says which: a key into the wall and a weight on the button change nothing, so they are idle', () => {
    const why = (kind: (typeof BOT_KINDS)[number]): Set<string> =>
      new Set(reports(kind, 2, 120).filter((r) => r.at > 30 && r.phase === 'play' && r.status.kind !== 'active').map((r) => ('why' in r.status ? r.status.why : '')))
    for (const kind of ['idle', 'wall', 'weight'] as const) expect(why(kind), kind).toContain('no-input')
    expect(why('frozen')).toContain('frozen-aim')
    expect(why('spin')).toContain('not-shooting')
    expect(why('spinfire')).toContain('spraying')
    expect(why('spray')).toContain('spraying')
    expect(why('wander')).toContain('not-shooting')
  })

  it('a match the keys have been off for more than a glance reads idle, whatever happens in it', () => {
    const h = deadwatchHands('sharp', 5)
    playDeadwatch(h, 20)
    expect(h.prev!.status.kind).toBe('active')
    // Its first GLANCE_SEC a glance, the match read as if the keys were on it (verify-back-w3p-r1).
    playDeadwatch(h, GLANCE_SEC / 2, 'away')
    expect(h.prev!.status.kind).toBe('active')
    playDeadwatch(h, 4, 'away')
    expect(h.prev!.status).toEqual({ kind: 'idle', why: 'unfocused' })
  })

  it('calling out with the mouse at rest is playing, and the wait to get up is no lull of the player', () => {
    const s = createDeadwatch({ seed: 3 })
    run(s, 10)
    expect(s.player.stillSec).toBeGreaterThan(6)
    step(s, { ...STILL, talk: true })
    expect(s.player.stillSec).toBe(0)
    while (s.phase !== 'down') step(s, STILL)
    const still = s.player.stillSec
    while (s.phase === 'down') step(s, STILL)
    expect(s.player.stillSec).toBeCloseTo(still, 6)
  })
})

describe('the report', () => {
  it('adds up: the counts since each report sum to the totals', () => {
    const rs = reports('practised', 7, 120)
    const last = rs[rs.length - 1]!
    for (const k of ['kills', 'headshots', 'shots', 'hits', 'damageTaken', 'deaths'] as const)
      expect(rs.reduce((n, r) => n + r[k], 0), k).toBe(last.totals[k])
  })

  it('carries the moments chat reacts to: headshots, multikills and deaths', () => {
    const kinds = [...reports('sharp', 3, 180), ...reports('careless', 3, 180)].flatMap((r) => r.moments.map((m) => m.kind))
    expect(new Set(kinds)).toEqual(new Set(['headshot', 'multikill', 'death']))
    const idle = reports('idle', 3, 120).flatMap((r) => r.moments)
    expect(idle.length).toBeGreaterThan(3)
    expect(idle.every((m) => m.kind === 'death' && m.valence === -1)).toBe(true)
  })

  // The scoreboard states the round's kills a minute, so a person's first round gives the number FULL_MARKS_KPM is set
  // by (build-aim-w3k item 4).
  it("states the round's kills a minute over the seconds of its wave", () => {
    const h = deadwatchHands('sharp', 7)
    const s = h.match
    expect(killsAMinute(s)).toBe(0)
    expect(roundHitRate(s)).toBeNull()
    while (s.phase !== 'over') step(s, h.player.input(s))
    const sec = s.t - INTRO_SEC
    expect(roundPlayedSec(s)).toBeCloseTo(sec, 1)
    const kpm = killsAMinute(s)
    expect(kpm).toBeCloseTo((waveSize(1) * 60) / sec, 1)
    run(s, 1)
    expect(killsAMinute(s)).toBe(kpm) // the scoreboard stays up; the clock of the round has stopped
  })

  it('full marks to chat come at FULL_MARKS_KPM kills a minute, every shot a hit', () => {
    const up = { enemyUpSec: WINDOW_SEC, inputSec: WINDOW_SEC }
    const full = { sec: WINDOW_SEC, shots: 10, aimedShots: 10, aimTravel: 1, spin: 0, ...up }
    const at = (kpm: number, accuracy = 1): number => perfOf({ ...full, kills: (kpm * WINDOW_SEC) / 60, hits: 10 * accuracy, accuracy })
    expect(at(FULL_MARKS_KPM)).toBe(1)
    expect(at(2 * FULL_MARKS_KPM)).toBe(1)
    expect(at(FULL_MARKS_KPM / 2)).toBeCloseTo(0.5, 9)
    expect(at(FULL_MARKS_KPM, 0)).toBeCloseTo(0.5, 9)
    expect(at(0)).toBe(0)
  })

  it('is made of the match alone: making one changes nothing in it', () => {
    const h = deadwatchHands('good', 2)
    playDeadwatch(h, 30)
    const before = JSON.stringify(h.match)
    makeReport(h.match, h.prev, true)
    expect(JSON.stringify(h.match)).toBe(before)
    expect(wrap(3 * Math.PI)).toBeCloseTo(-Math.PI, 9)
  })
})
