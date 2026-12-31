import { beforeAll, expect, test } from 'vitest'
import { viewOf } from '../../draw/eye'
import { bigCheese, bigCheeseBeta } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import { mend } from '../../saved'
import type { Game, Input, State, World } from '../../types'
import { cursorOf } from '../cursor'
import { beside } from '../../places/heap/way/route'
import { liftsOf, type LiftMe } from '../lift'
import { towerOf } from '../tower'
import { climbs, HOURS, morning } from './hour'
import { PRESS } from '../trashkeys'
import { SCRIPTS, handAt, paneAt } from './script'
import { open, shuts, stepStory, storyOf } from './story'
import { buttonsIn, handOf, LEAF, sceneOf } from './view'
import { inUse, sentence } from './words'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

function run(game: Game<Rules>, s: State, ticks: number, keys: Input = {}): void {
  const r = s.game as Rules
  for (let i = 0; i < ticks; i++) {
    step(w, s, game.input!(r, s, w, keys))
    game.step(r, s, w, keys)
  }
}
/** On the ring road, his face to the mountain. */
function onTheRing(game: Game<Rules>): State {
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: [-60, 6, 158], yaw: 1.2 } })
  s.game = game.begin(s, w, 0)
  run(game, s, 240)
  // He has been about for a while.
  Object.assign(storyOf(s)!, { rode: 60 * 60 })
  return s
}
/** Until the window is open, or for 25 seconds. */
function waits(game: Game<Rules>, s: State): void {
  for (let i = 0; i < 1500 && !storyOf(s)?.show; i++) run(game, s, 1)
}

// Whoever sets somebody down who wants a lift (Site.actor(lift(...))) does not know that the window names him, and without a name he would be missing in it.
test('everybody one can bring home has a name in the window', () => {
  const s = onTheRing(bigCheese)
  const home = liftsOf(w).filter((l) => l.lift.to !== 'nowhere')
  for (const { id } of home) (s.cast[id] as LiftMe).does = 'there'
  expect(Object.values(inUse(w, s)).reduce((a, b) => a + b, 0)).toBe(home.length)
  expect(sentence(inUse(w, s), [], [], true)).toMatch(/^"mouse", .* and .* are still in use\.$/)
})

test('it comes on the ring road, goes on after a reload in the middle of it, and never comes in the beta', () => {
  const s = onTheRing(bigCheese)
  waits(bigCheese, s)
  expect(storyOf(s)?.show?.text).toBe('"mouse" is still in use.')
  run(bigCheese, s, 200)
  const again = JSON.parse(JSON.stringify(s)) as State
  mend(w, again, onTheRing(bigCheese))
  for (const one of [s, again]) run(bigCheese, one, 400)
  expect(again.cast.story).toEqual(s.cast.story)
  expect(storyOf(again)).toMatchObject({ n: 1, show: null })

  const beta = onTheRing(bigCheeseBeta)
  waits(bigCheeseBeta, beta)
  expect(storyOf(beta)?.show ?? null).toBe(null)
  expect((beta.game as Rules).day).toBe(null)
})

// "I tap OK: it is not a button; he jumps" (a stranger on a phone, 2026-12-31).
test('the button of the window is one, upright too: pressed, and it shuts', () => {
  const s = onTheRing(bigCheese), r = s.game as Rules, [wide, high] = [390, 844]
  waits(bigCheese, s)
  const looks = (ticks: number): ReturnType<typeof buttonsIn> => {
    let shot = lens(eyeOf(w, s, wide / high, true), wide, high)
    for (let i = 0; i < ticks; i++) {
      run(bigCheese, s, 1)
      const own = eyeOf(w, s, wide / high, true)
      shot = lens(bigCheese.eye!(r, s, w, own, wide / high) ?? own, wide, high)
    }
    return buttonsIn(s, shot)
  }
  const ok = looks(180).find((b) => b.name === 'OK')!
  expect([ok.x, ok.y, wide - ok.x - ok.w, high - ok.y - ok.h].every((v) => v > 0)).toBe(true)
  bigCheese.key!(r, PRESS.ok, s, w)
  expect(looks(40)).toEqual([])
})

// The next playtest begins a new state: what the day had come to and what the window has said is in what a game keeps (Game.keep), and nowhere else.
// "I tap OK, it is gone, and there it is again": the second time the pointer tries twice, and whoever has pressed himself took it for a tap that had not counted (a stranger, 2026-12-31).
test('whoever has pressed OK himself is rid of the window, also the time it comes twice', () => {
  const opens = (his: boolean): number => {
    const s = create(w, { seed: 1, ride: 'wheel' }), me = (s.game = bigCheese.begin(s, w, 0), storyOf(s)!)
    Object.assign(me, { on: true, n: 1 })
    open(me, s, 'twice')
    let [times, pressed] = [0, false]
    for (let i = 0; i < 60 * 9 && me.show; i++) {
      s.tick++
      stepStory(me, s, w)
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'window')) times++
      if (his && times === 1 && !pressed && s.tick - me.show!.since > 90) pressed = (shuts(s), true)
    }
    return times
  }
  expect([opens(false), opens(true)]).toEqual([2, 1])
})
test('the next playtest goes on at the same hour, and the window does not come for the first time again', () => {
  const s = onTheRing(bigCheese)
  const r = s.game as Rules
  r.day = { now: 0.45, been: ['coast', 'rally'] }
  waits(bigCheese, s)
  run(bigCheese, s, 600)
  const kept = JSON.parse(JSON.stringify(bigCheese.keep!(r, s))) as unknown
  const next = create(w, { seed: 4, ride: 'wheel' })
  next.game = bigCheese.begin(next, w, 0, kept)
  expect((next.game as Rules).day).toMatchObject({ now: 0.45, been: ['coast', 'rally'] })
  expect(storyOf(next)).toMatchObject({ n: 1, how: 'first', show: null })

  // Whoever has got away from the arrow has his night there too: the new arrow knows of no chase, and the hour had gone back to the afternoon.
  Object.assign(s.cast.cursor as object, { won: 1 })
  r.day.now = HOURS.night
  run(bigCheese, s, 2)
  const night = create(w, { seed: 4, ride: 'wheel' })
  night.game = bigCheese.begin(night, w, 0, JSON.parse(JSON.stringify(bigCheese.keep!(r, s))))
  run(bigCheese, night, 600)
  expect((night.game as Rules).day!.now).toBe(HOURS.night)
})

// The hour, the lamp and the switch on the cloud all have a hand in State.night, each from a folder of its own, and each worked alone: together the hour had put the
// lamp out again in every tick, and the switch had shown a night sky without a night (2026-12-30).
test('the cord of the lamp makes it night by day, and the switch on the cloud makes it day by night', () => {
  for (const game of [bigCheese, bigCheeseBeta]) {
    const s = onTheRing(game)
    Object.assign(s, { hats: ['lamp'], found: ['lamp'], sway: [[0, 0]], swayV: [[0, 0]] })
    run(game, s, 5)
    expect(s.night).toBe(0)
    run(game, s, 1, { squeak: true })
    run(game, s, 40)
    expect(s.night, game.id).toBe(1)
    run(game, s, 1, { squeak: true })
    run(game, s, 60)
    expect(s.night, game.id).toBe(0)
  }
  const s = onTheRing(bigCheese)
  const day = (s.game as Rules).day!
  day.now = HOURS.night
  run(bigCheese, s, 2)
  expect(s.night).toBe(1)
  Object.assign(s.cast['coast.sky'] as object, { off: s.tick })
  run(bigCheese, s, 30)
  expect(s.night).toBe(0)
  expect(bigCheese.look!(s.game as Rules, s, w)!.hour!.night).toBe(0)
})

// Both arrows ask whether he is free, each from a folder of its own, and each was right: in the tick in which the window opened the other one began to click, and for five seconds two of them stood
// side by side (2026-12-30). Whoever has two hats and rides straight out has both of them due at the same time.
test('there is one arrow: while it is at its window it does nothing down here, from the very tick in which that opens', () => {
  const s = onTheRing(bigCheese), ride: Input = { drive: 1 }
  s.found = ['boxHat', 'party']
  // In his first minute the other one never comes; and it comes only to him who rolls.
  storyOf(s)!.on = false
  s.tick += 1200
  run(bigCheese, s, 60, ride)
  storyOf(s)!.on = true
  const opens = (one: State): number => {
    for (let i = 0; i < 1500 && !storyOf(one)?.show; i++) run(bigCheese, one, 1, ride)
    return storyOf(one)!.show!.since - 1
  }
  const copy = (): State => JSON.parse(JSON.stringify(s)) as State
  // The other one looks only every twelve ticks whether this is the moment.
  if (opens(copy()) % 12) s.tick += 6
  const at = opens(copy())
  expect(at % 12).toBe(0)
  cursorOf(s)!.next = at
  for (let i = 0; i < 300; i++) {
    run(bigCheese, s, 1, ride)
    expect(!!storyOf(s)!.show && !!(cursorOf(s)!.here || cursorOf(s)!.play), `two arrows at ${s.tick}, the window opened at ${at}`).toBe(false)
  }
  expect(storyOf(s)!.show).toBeTruthy()
})

// From two thirds of the way up the mountain it had stayed evening for the rest of the game, for the hour never went back (a check, 2026-12-30). And between two of its hours it
// stood in the flattest light there is.
test('whoever comes down the mountain again has the light back that he set out in, and the day never stands still between two hours', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: beside(222, 0, 0.4), yaw: 0 } })
  s.game = bigCheese.begin(s, w, 0)
  const day = (s.game as Rules).day!
  Object.assign(day, { now: HOURS.afternoon, been: ['coast', 'rally'] })
  run(bigCheese, s, 60 * 45)
  expect(day.now).toBe(HOURS.night)
  const down = onTheRing(bigCheese)
  Object.assign((down.game as Rules).day!, day)
  run(bigCheese, down, 60 * 60)
  expect((down.game as Rules).day!.now).toBe(HOURS.afternoon)

  for (let up = 0; up <= 1; up += 0.01) expect(Object.values(HOURS)).toContain(climbs(morning(), HOURS.afternoon, up))
})

// Whoever steered had the window at a quarter of the picture's width, for its size followed the room beside his hats from one picture to the next; and the arrow stood behind his hat just as it came to his
// name (a check, 2026-12-30). The eye, the cheese and the hats all have a hand in how much room there is, each from a folder of its own.
test('whoever swings about can go on reading: the window keeps its size, and the arrow is not behind his hats', () => {
  for (const [seed, hats] of [[1, ['box']], [2, ['party', 'crown', 'duck']], [3, ['party', 'crown', 'duck', 'bowler', 'pancakes', 'cone']]] as const) for (const shape of [16 / 9, 0.46]) {
    const s = onTheRing(bigCheese)
    Object.assign(s, { found: [...hats], hats: [...hats], sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]) })
    const eye = () => eyeOf(w, s, shape, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, shape))
    for (let i = 0; i < 60; i++) { run(bigCheese, s, 1, { drive: 1 }); eye() }
    open(storyOf(s)!, s, 'first')
    let [looks, hid, was] = [0, 0, 0]
    while (storyOf(s)!.show) {
      const t = s.tick / 60 + seed
      run(bigCheese, s, 1, { drive: 1, lean: Math.sin(t * 2.1) > 0.5 ? 1 : Math.sin(t * 1.7) < -0.6 ? -1 : 0 })
      const e = eye(), v = viewOf(e, shape), scene = sceneOf(s, e, shape)
      if (!scene || s.fall || !scene.script.panes.some((p) => paneAt(p, scene.t).open > 0.99)) continue
      const put = (p: readonly number[]): [number, number, number] => { const d = p.map((x, i) => x - e.at[i]!), on = (a: readonly number[]): number => d[0]! * a[0]! + d[1]! * a[1]! + d[2]! * a[2]!, far = on(v.ahead); return [on(v.right) / far / v.wide, on(v.up) / far / v.high, far] }
      const side = (k: number): number => put([0, 1, 2].map((i) => scene.f.o[i]! + (scene.f.x[i]! * k * scene.wide) / 2))[0]
      const width = (side(1) - side(-1)) / 2
      expect(width, `hats ${hats.length}, ${shape.toFixed(2)}, after ${scene.t.toFixed(1)} s`).toBeGreaterThan(shape > 1 ? 0.33 : 0.45)
      if (was) expect(Math.abs(width - was), `it jumps after ${scene.t.toFixed(1)} s`).toBeLessThan(0.02)
      was = width
      const hand = handOf(scene, s, e)
      if (!hand?.before || handAt(SCRIPTS.first, scene.t).u < 1) continue
      const him = towerOf(s).map((f) => put(f.o)), behind = LEAF.filter(([x, y]) => {
        const q = put([0, 1, 2].map((i) => hand.point[i]! + (hand.right[i]! * x + hand.up[i]! * y) * hand.k))
        return him.some((p) => Math.hypot((p[0] - q[0]) * v.wide, (p[1] - q[1]) * v.high) < 0.45 / p[2])
      })
      looks++
      if (behind.length > 2) hid++
    }
    expect(looks).toBeGreaterThan(100)
    // Upright there is no room beside a tall tower; he stands larger than he did, and turns more sharply.
    expect(hid, `behind his ${hats.length} hats, ${shape.toFixed(2)}`).toBeLessThan(looks * (shape > 1 ? 0.05 : 0.25))
  }
})
