// What the rest of the game relies on in Deadwatch: the audience pays it by what its report calls the play, the season
// scripts replay it, and its map is walked by the player, the scripted hands and the dead alike.
import { describe, expect, it } from 'vitest'
import { BOT_KINDS } from './bot'
import { ASTRAY_MOST, DT, FIRST_OPENER, MATCH, PLAYER_R, STILL, createDeadwatch, endMatch, eyeOf, lookAlong, newDay, nextWaveIn, rest, step as stepMatch, takeUp, traceShot } from './engine'
import type { DeadwatchState, Opener } from './engine'
import { BATHS_DAY, OFFICE_DAY, opensOn } from './days'
import { cellOf, distances, NO_WAY, pushOut } from './map'
import { POOL } from './baths'
import { bathsSite } from './looks/bathsSite'
import { depotSite } from './looks/depotSite'
import { Quads } from './looks/gl'
import { officeSite } from './looks/officeSite'
import { GROUNDS } from './places'
import type { DeadwatchReport } from './report'
import { dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { HAND_KINDS } from '../sim/systems/deadwatch/hand'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import type { DeadwatchPlayer, HandsAt } from '../sim/systems/deadwatch/play'
import { TICK_SEC } from '../sim/types'

const PLACES: readonly Opener[] = [FIRST_OPENER, ...[OFFICE_DAY, BATHS_DAY, 8, 9].map(opensOn)]

const reports = (player: DeadwatchPlayer, seed: number, sec: number, at: HandsAt = 'play', opens = FIRST_OPENER): DeadwatchReport[] =>
  playDeadwatch(deadwatchHands(player, seed, opens), sec, at).flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))

// (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are just
// going to be so annoyed."
describe("what Deadwatch's report calls the play", () => {
  it.each(HAND_KINDS.flatMap((hand) => PLACES.map((o) => ({ hand, o, where: `${o.ground} from round ${o.round}` }))))('is play in the $hand hand, always: badly played, on the floor, between waves ($where)', ({ hand, o }) => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const wrong = reports(hand, seed, 360, 'play', o).filter((r) => r.status.kind !== 'active').map((r) => `${r.at.toFixed(0)} s ${JSON.stringify(r.status)}`)
      expect(wrong, `seed ${seed}`).toEqual([])
    }
  })

  // Regression (verify-fps-w3s-r1): seven shots 0.5 to 0.8 m wide of the one at arm's length read as spraying.
  it('is play in a hand backed into a corner, side-stepping and missing', () => {
    const cornered = reports('good', 4, 75).filter((r) => r.at > 40)
    expect(cornered.some((r) => r.window.shots >= 6 && r.window.hits === 0)).toBe(true)
    expect(cornered.filter((r) => r.status.kind !== 'active')).toEqual([])
  })

  // Regression (fix-fps-w3s-r2): seven on him at once, he turned from one to the next for 7.2 s and fell without a shot.
  it('is play in a hand that falls before it can choose whom to shoot', () => {
    // The longest an honest hand went without firing in 3,700 matches of ten minutes, once matches could be won.
    const swarmed = reports('ordinary', 20284, 110).filter((r) => r.at > 85)
    expect(swarmed.some((r) => r.owedSec > 6.5)).toBe(true)
    expect(swarmed.filter((r) => r.status.kind !== 'active')).toEqual([])
  })

  // Regression (verify-fps-w3s-r2): wave and spinclick, a click about once a second, read as play 77 to 100% of the time.
  // From 20 s in, with the wave on and the player up: the walk of the first ones in and the seconds on the floor are no
  // evidence either way. Whoever fires gets a head now and then, and is a player for the seconds after it.
  const LUCKY = ['frozen', 'spinfire', 'spinclick', 'wave', 'spray']
  it.each(BOT_KINDS.flatMap((kind) => PLACES.map((o) => ({ kind, o, where: `${o.ground} from round ${o.round}` }))))('is hardly ever play when it is $kind, or mostly not when it gets lucky ($where)', ({ kind, o }) => {
    const all = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => reports(kind, seed, 180, 'play', o))
    const judged = all.flatMap((rs) => rs.filter((r) => r.at >= 20 && r.phase === 'play'))
    const passed = judged.filter((r) => r.status.kind === 'active').length
    // In the office and the baths they all come from where such a hand happens to point, and it hits more: there it must earn less than the
    // most careless person.
    if (o.ground !== 'depot' && LUCKY.includes(kind)) {
      const earns = (rs: DeadwatchReport[][]): number => rs.flat().reduce((sum, r) => sum + (r.status.kind === 'active' ? r.perf : 0), 0)
      return expect(earns(all)).toBeLessThan(earns([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => reports('careless', seed, 180, 'play', o))))
    }
    const most = LUCKY.includes(kind) ? 0.6 : 0.15
    expect(passed, `${passed} of ${judged.length} s read as play`).toBeLessThan(most * judged.length)
  })

  // Regression (the testers of 2026-12-28): "I hit nothing but headshots and the game called me a bot, then chat walked out."
  it('is play again with the first hit, and is told of it at once', () => {
    for (const seed of [1, 2, 3, 4]) {
      const h = deadwatchHands('good', seed)
      playDeadwatch(h, 15)
      h.match.player.astray = ASTRAY_MOST
      h.prev!.status = { kind: 'autopilot', why: 'spraying' }
      const before = h.match.totals.hits
      while (h.match.totals.hits === before) playDeadwatch(h, DT)
      expect(h.prev!.status.kind, `seed ${seed}`).toBe('active')
    }
  })

  it('is not play once the hands are still or the keys elsewhere', () => {
    for (const at of ['still', 'away'] as const) expect(reports('ordinary', 4, 120, at).filter((r) => r.status.kind === 'active').length, at).toBeLessThan(40)
  })
})

// Regression (the testers of 2026-12-28): the audience kept the reading of the seconds before it, and YOU LOSE took a third
// of the viewers.
it("a match's ending is a show, whatever the hands did before it", () => {
  const s = fixtureState('defeat')
  const h = deadwatchHands('idle', 1)
  const watch = (sec: number) => {
    for (let t = 0; t < sec; t += TICK_SEC) {
      for (const a of playDeadwatch(h, TICK_SEC)) dispatch(s, a)
      step(s, TICK_SEC)
    }
    return s.audience.inputs.deadwatch
  }
  expect(watch(20)).toMatchObject({ idle: true })
  endMatch(h.match, false)
  expect(watch(0.5)).toMatchObject({ idle: false, autopilot: false, away: false })
})

// Regression (day 1 played as a stranger, 2026-12-28): three seconds into his first round chat called him AFK and a bot,
// because the seconds before the round counted as his.
it('on day 1 nobody who still looks for the keys is called away or a bot', () => {
  const s = fixtureState('fresh')
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  const h = deadwatchHands('idle', 1)
  const said = new Set<string>()
  for (let t = 0; t < 15; t += TICK_SEC) {
    for (const a of playDeadwatch(h, TICK_SEC)) dispatch(s, a)
    step(s, TICK_SEC)
    for (const l of s.chat.log) if (l.kind === 'msg') said.add(l.text)
  }
  expect(said.size).toBeGreaterThan(20)
  expect([...said].filter((x) => /afk|wake up|autopilot|not even playing/i.test(x))).toEqual([])
})

it.each(PLACES)('a match replays exactly from its seed and inputs ($ground, $round)', (o) => {
  const play = (seed: number): string => {
    const h = deadwatchHands('practised', seed, o)
    playDeadwatch(h, 90)
    return JSON.stringify(h.match)
  }
  expect(play(41)).toBe(play(41))
  expect(play(42)).not.toBe(play(41))
})

it.each(Object.values(GROUNDS))("$id: every opening, and every square anybody can stand on, is a walk from the player's start", (m) => {
  const dist = distances(m, cellOf(m, m.start.x, m.start.z))
  for (const o of m.openings) expect(m.walkable[cellOf(m, o.in.x, o.in.z)], `opening ${o.id}`).toBe(true)
  m.walkable.forEach((ok, i) => ok && expect(dist[i], `square ${i}`).toBeLessThan(NO_WAY))
})

// Regression (check of 2026-12-29): the wall over window 3 (office.ts) and its frame (officeSite.ts) ended at one height, and the top of the
// picture broke up into stripes that jumped with every turn of the view.
it.each([officeSite, bathsSite, depotSite])('$ground.id: no two undersides over his head lie in one plane', (site) => {
  const q = new Quads()
  site.station(q)
  const low: { y: number; x: number[]; z: number[]; paint: string }[] = []
  for (let i = 0; i < q.verts.length; i += 60) {
    const at = (k: number): number[] => Array.from({ length: 6 }, (_, j) => q.verts[i + 10 * j + k]!)
    if (at(4)[0]! < -0.99 && at(1)[0]! > 1) low.push({ y: at(1)[0]!, x: at(0), z: at(2), paint: q.verts.slice(i + 6, i + 10).join() })
  }
  const shared = (a: number[], b: number[]): number => Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b))
  const fight = low.flatMap((a, i) => low.slice(i + 1).filter((b) => Math.abs(a.y - b.y) < 0.002 && a.paint !== b.paint && shared(a.x, b.x) > 0.05 && shared(a.z, b.z) > 0.05).map((b) => `${a.y} m up at ${Math.max(a.x[0]!, b.x[0]!)}, ${a.z[0]}`))
  expect(fight).toEqual([])
})

// Regression (check of 2026-12-29): it blew three seconds into the round, while they walked in from the doors, and nobody climbed out.
it.each(['careless', 'ordinary', 'good'] as const)('the whistle finds most of them in the water ($0 hands)', (kind) => {
  const o = opensOn(BATHS_DAY)
  for (const seed of [1, 2, 3, 4]) {
    const h = deadwatchHands(kind, seed, { ...o, round: o.round + MATCH.rounds - 1 })
    h.match.opens = o
    while (h.match.t < 60 && h.match.pool!.whistleAt === null) playDeadwatch(h, DT)
    const swim = h.match.ghouls.filter((g) => g.act === 'swim').length
    expect(swim, `seed ${seed}, ${h.match.t.toFixed(1)} s`).toBeGreaterThanOrEqual(4)
  }
})

// Regression (check of 2026-12-29): the pool was a wall to a shot, and each pellet left a black peg standing on the water for eight seconds.
it('a shot into the pool meets water, and one at its edge or beside it something with a hole in it', () => {
  const s = createDeadwatch({ seed: 1, opens: opensOn(BATHS_DAY) })
  const o = eyeOf(s.player)
  const meets = (z: number): string => traceShot(s, o, lookAlong(0, -Math.atan2(o.y, s.player.z - z))).kind
  expect([meets(POOL.z1 - 5), meets(POOL.z1 + 0.5)]).toEqual(['water', 'solid'])
  expect(traceShot(s, { ...o, z: POOL.z1 - 0.1 }, lookAlong(0, -1.5)).kind).toBe('solid')
})

// Regression (2026-12-29): the big one was shot in the middle of the pool, and his shotgun lay there where nobody could get it.
it('a gun dropped anywhere in the pool ends where one can pick it up', () => {
  for (let x = POOL.x0 + 0.5; x < POOL.x1; x++)
    for (let z = POOL.z0 + 0.5; z < POOL.z1; z++) {
      const s = createDeadwatch({ seed: 1, opens: opensOn(BATHS_DAY) })
      const gun = { id: -1, x, z, until: 30 }
      s.loot.push(gun)
      for (let i = 0; i < 5.5 / DT && s.phase === 'intro'; i++) stepMatch(s, STILL)
      const at = { x: gun.x, z: gun.z }
      pushOut(GROUNDS.baths, at, PLAYER_R)
      Object.assign(s.player, at)
      stepMatch(s, STILL)
      expect(s.player.gun, `dropped at ${x}, ${z}`).toBe('shotgun')
    }
})

// Regression (a tester, 2026-12-29): he typed between two waves, and the lesson that had waited for him came a second into the next.
it('no wave comes while a lesson is due, and the next is counted in after it', () => {
  const s = createDeadwatch({ seed: 1 })
  const run = (sec: number): string => {
    for (let i = 0; i < sec / DT; i++) stepMatch(s, STILL)
    return s.phase
  }
  Object.assign(s, { phase: 'over', phaseAt: s.t })
  rest(s, true)
  expect([run(20), nextWaveIn(s)]).toEqual(['over', null])
  rest(s, false)
  expect([run(2), run(2)]).toEqual(['over', 'play'])
})

// Regression (two newcomers of two, 2026-12-29): a day went on where the last one broke off, and so did a match one came back to: with a
// zombie in the face, next to no health, and dead before the first key.
describe('somebody comes back to a match', () => {
  const inTrouble = (): DeadwatchState => {
    const s = createDeadwatch({ seed: 3 })
    for (let i = 0; i < 60 * 60 && !(s.phase === 'play' && s.ghouls.some((g) => Math.hypot(g.x - s.player.x, g.z - s.player.z) < 1.6)); i++) stepMatch(s, STILL)
    s.player.hp = 5
    return s
  }
  const aliveFor = (s: DeadwatchState): number => {
    const from = s.t
    while (s.phase !== 'down' && s.t - from < 10) stepMatch(s, STILL)
    return s.t - from
  }
  it('the next morning: the round begins again, with nobody at his throat', () => {
    expect(aliveFor(inTrouble())).toBeLessThan(2)
    const s = inTrouble()
    newDay(s, s.opens)
    expect(s.ghouls).toEqual([])
    expect(aliveFor(s)).toBeGreaterThan(8)
  })
  it('on the day the tram stops somewhere else: a match of its own there, and the streak goes on', () => {
    const s = inTrouble()
    s.streak = 2
    newDay(s, opensOn(OFFICE_DAY))
    expect(s).toMatchObject({ ground: 'office', round: opensOn(OFFICE_DAY).round, streak: 2, phase: 'intro', ghouls: [], player: { hp: 100 } })
    expect(aliveFor(s)).toBeGreaterThan(8)
  })
  it('from another window: they are thrown off him, and he has time to look round', () => {
    const s = inTrouble()
    takeUp(s)
    expect(aliveFor(s)).toBeGreaterThan(3)
  })
})
