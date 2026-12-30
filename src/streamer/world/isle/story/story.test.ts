import { beforeAll, expect, test } from 'vitest'
import { bigCheese, bigCheeseBeta } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { mend } from '../../saved'
import type { Game, Input, State, World } from '../../types'
import { cursorOf } from '../cursor'
import { liftsOf, type LiftMe } from '../lift'
import { HOURS } from './hour'
import { inUse, sentence } from './words'
import { storyOf } from './story'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

function run(game: Game<Rules>, s: State, ticks: number, keys: Input = {}): void {
  const r = s.game as Rules
  for (let i = 0; i < ticks; i++) {
    step(w, s, game.input!(r, s, w, keys))
    game.step(r, s, w, keys)
  }
}
/** On the ring road below the plate, his face to the mountain. */
function onTheRing(game: Game<Rules>): State {
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: [-6, 6, 168], yaw: Math.PI / 2 } })
  s.game = game.begin(s, w, 0)
  run(game, s, 240)
  s.tick += 3000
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
  expect(sentence(inUse(w, s), [], true)).toMatch(/^"mouse", .* and .* are still in use\.$/)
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

// The next playtest begins a new state: what the day had come to and what the window has said is in what a game keeps (Game.keep), and nowhere else.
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
