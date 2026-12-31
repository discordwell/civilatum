import { describe, expect, it } from 'vitest'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { climbFrom } from '../places/heap/gate'
import { create, step } from '../ride/engine'
import type { Rules } from '../games/bigCheese/rules'
import type { Actor, Input, State } from '../types'
import { lens } from '../land/lens'
import { hero } from '../hero'
import { Sink } from '../../deadwatch/ending/mesh'
import { weather } from '../draw/light'
import { carded, cardEye, cardState, lineOf } from './card'
import { faces } from './coarse'
import { cutFilm, FPS, type Film } from './cut'
import { open } from '.'
import { due, waiting, worth } from './worth'
import { forget, remember, tape, touched } from './memory'
import { clock } from './play'
import { replay } from './replay'
import { SCENES, spotOf } from './scenes'
import { at3, STANDS } from './track'

// The film tells the run again from a copy and the keys. Whoever keeps something of the rules outside of the State (in a module, in a closure of an actor), or
// throws dice of his own, breaks that, and sees nothing of it where he works.
const w = buildNow(bigCheese.map)
describe('what he remembers', () => {
  // Three times the thumb was too late for it, and then there was nothing of it any more (a stranger on a phone, 2026-12-31).
  it('something rare is asked about for longer than a thumb needs, and can be had for a good while after that', () => {
    const s = create(w, { ride: 'wheel', seed: 4, at: w.spots['ring.bell'] })
    forget()
    let asks = 0
    const play = (seconds: number): void => {
      for (let i = 0; i < seconds * 60; i++) {
        step(w, s, {})
        remember(w, null, s, {})
        if (i % 12) continue
        waiting()
        if (worth()?.words === 'clip that?') asks += 12
      }
    }
    play(3)
    const at = s.tick + 1
    s.moments.push({ kind: 'hat', what: 'box', weight: 5, power: 1, tick: at, at: s.ride.at })
    play(12)
    expect(asks / 60).toBeGreaterThanOrEqual(4)
    expect(waiting()).toBe(true)
    play(60)
    expect(tape()!.from).toBeGreaterThan(at)
    expect(waiting()).toBe(true)
    // By now one means what has just been, and the hat is the other cut.
    const { also: that, ...just } = open()!
    expect([just.to, just.from > at]).toEqual([s.tick, true])
    expect(that!.from).toBeLessThan(at)
    expect(that!.moments.some((m) => m.kind === 'hat')).toBe(true)
    // He has had it: the next one is of now.
    expect(waiting()).toBe(false)
    expect(open()!.to).toBe(s.tick)
    // And whoever has not been asked at all, for it does that every three minutes and no more, means the last seconds too.
    const hat = s.tick + 1
    s.moments.push({ kind: 'hat', what: 'duck', weight: 5, power: 1, tick: hat, at: s.ride.at })
    play(25)
    expect(waiting()).toBe(false)
    const { from, also } = open()!
    expect([from > hat, also!.from < hat]).toEqual([true, true])
  }, 30_000)

  it('of the climb nothing can be told: the film is about what was before it, for as long as he climbs', () => {
    const s = create(w, { ride: 'wheel', seed: 4, at: w.spots['ring.bell'] })
    const game = (s.game = bigCheese.begin(s, w, 0)) as Rules
    const play = (ticks: number): void => {
      for (let i = 0; i < ticks; i++) {
        step(w, s, bigCheese.input!(game, s, w, { drive: 1 }))
        bigCheese.step(game, s, w, { drive: 1 })
        remember(w, bigCheese, s, { drive: 1 })
      }
    }
    play(500)
    climbFrom(s, 0)
    play(400)
    const work = cutFilm(tape()!)
    let x = work.next()
    while (!x.done) x = work.next()
    expect(x.value.track.true).toBe(true)
    expect(x.value.track.to).toBeLessThanOrEqual(501)
    expect(x.value.track.to - x.value.track.from).toBeGreaterThan(240)
    // However long he is in there: it is still what was before it.
    play(2600)
    expect(tape()?.to).toBe(x.value.tape.to)
    expect(tape()?.old).toBe(true)
  }, 30_000)

  it('is told again tick for tick, over a fall, a pause and a bug that is reported', () => {
    const s = create(w, { ride: 'wheel', seed: 11, at: w.spots['trail.gate'], found: ['box'], bugs: ['cubeWheel'] })
    const game = (s.game = bigCheese.begin(s, w, 0)) as Rules
    forget()
    const play = (ticks: number, keys: (i: number) => Input): void => {
      for (let i = 0; i < ticks; i++) {
        const k = keys(i), input = bigCheese.input!(game, s, w, k)
        if (!bigCheese.holds!(game, s)) step(w, s, input)
        bigCheese.step(game, s, w, input)
        remember(w, bigCheese, s, k)
      }
    }
    const press = (): void => (bigCheese.key!(game, 'p', s, w), touched())
    play(420, (i) => ({ drive: 1, lean: i % 90 < 30 ? 0.4 : 0, jump: i % 100 > 60 }))
    press()
    play(30, () => ({}))
    press()
    // Over he goes.
    play(300, () => ({ drive: 1, lean: 1 }))
    s.bugs = []
    play(500, (i) => ({ drive: 1, lean: i % 200 < 20 ? -1 : 0, squeak: i % 70 === 0 }))
    const t = tape()!
    expect(t.moments.some((m) => m.kind === 'fall')).toBe(true)
    const r = replay({ ...t, taken: t.taken.slice(0, 1).concat(t.taken.filter((x) => x.tick === 421)) }, t.from)
    while (r.next());
    expect(r.true).toBe(true)
    expect(JSON.parse(JSON.stringify(r.s))).toEqual(JSON.parse(JSON.stringify(s)))
  })
})

// It had stood on its last picture for ever (2026-12-30): the rule for a tab nobody looks at had held the clock back there too.
it('a film begins again after its last picture, and stands still while nobody looks', () => {
  const at = clock(600), seen: number[] = []
  // Thirty seconds; and in the middle of the second time through the tab is away for a minute.
  for (let i = 0; i < 30 * FPS; i++) seen.push(at((i * 1000) / FPS + (i > 900 ? 60_000 : 0)))
  expect(seen.filter((n, i) => n === 0 && seen[i - 1] !== 0).length).toBe(3)
  expect(Math.max(...seen)).toBe(599)
  expect(Math.max(...seen.map((n, i) => (i && n ? n - seen[i - 1]! : 0)))).toBeLessThanOrEqual(2)
})

// Whoever pressed C while he fell had a film of three seconds that ended in the air, and whoever pressed it as he touched a hat had one without the hat (2026-12-30).
it('whoever asks in the middle of a fall has all of it, and whoever asks twice has what there is', () => {
  forget()
  const scene = SCENES.find((x) => x.id === 'fall')!, s = create(w, { ride: 'wheel', seed: 3, at: spotOf(w, scene) })
  const game = (s.game = bigCheese.begin(s, w, 0)) as Rules
  const play = (): void => {
    const k = { drive: s.tick > 20 ? 1 : 0 }, input = bigCheese.input!(game, s, w, k)
    step(w, s, input)
    bigCheese.step(game, s, w, input)
    remember(w, bigCheese, s, k)
  }
  while (!s.fall) play()
  for (let i = 0; i < 20; i++) play()
  expect(open()).toBeNull()
  expect(open()?.to).toBe(s.tick)
  expect(open()).toBeNull()
  for (let i = 0; i < 600 && !due(); i++) play()
  expect(s.fall).toBeNull()
  expect(open()?.to).toBe(s.tick)
}, 60_000)

// Right after the best jump of her ride a stranger pressed C and watched a crash of before; in a fall two others were told of the hat they had found before it (2026-12-31).
it.each([
  ['after a landing', 'ring.bell', 'jump', (s: State) => ({ drive: 1, jump: s.tick > 300 && s.tick < 340 }), (s: State, landed: number) => landed > 0 && s.tick === landed + 60],
  ['in a fall', 'fall', 'fall', (s: State) => ({ drive: s.tick > 20 ? 1 : 0 }), (s: State) => !!s.fall],
  ['in the air, just over an edge', 'fall', 'fall', (s: State) => ({ drive: s.tick > 20 ? 1 : 0 }), (s: State) => s.tick > 100 && s.ride.air > 3 && !s.fall],
  ['after a hat', 'ring.bell', 'hat', () => ({ drive: 1 }), (s: State) => s.tick === 220],
] as const)('whoever presses %s means that, and the hat of before is another cut', (_, at, what, keys, presses) => {
  forget()
  const s = create(w, { ride: 'wheel', seed: 3, at: w.spots[at] ?? spotOf(w, SCENES.find((x) => x.id === at)!) }), game = (s.game = bigCheese.begin(s, w, 0)) as Rules
  let landed = 0, over = 0, film: ReturnType<typeof open> = null
  for (let pressed = false; !film && s.tick < 900;) {
    if (s.tick === (at === 'fall' ? 95 : 120)) s.moments.push({ kind: 'hat', what: 'box', weight: 5, power: 1, tick: s.tick + 1, at: s.ride.at })
    const k = keys(s), input = bigCheese.input!(game, s, w, k), was = s.ride.air, fell = s.fall
    step(w, s, input)
    bigCheese.step(game, s, w, input)
    remember(w, bigCheese, s, k)
    if (was > 40 && !s.ride.air) landed = s.tick
    if (fell && !s.fall) over = s.tick
    if (pressed ? due() : presses(s, landed)) (pressed = true), (film = open())
  }
  const first = done(cutFilm(film!))
  expect(first.great.what).toBe(what)
  expect(first.track.to).toBeGreaterThanOrEqual(Math.max(landed, over))
  if (what === 'jump') expect(done(cutFilm(film!.also!)).great.what).toBe('hat')
}, 60_000)
const done = <T,>(work: Generator<void, T, void>): T => {
  for (let x = work.next(); ; x = work.next()) if (x.done) return x.value
}

// Others draw him, his hats and his cars, throw him about, and lay flamingos in his way. The film has to have all of him in it all the same.
describe('what one sees of him', () => {
  const filmed = (id: string, hats?: readonly string[]): Film => {
    const scene = SCENES.find((x) => x.id === id)!
    forget()
    const s = create(w, { ride: 'wheel', seed: 3, at: spotOf(w, scene), found: hats ?? scene.hats })
    const game = (s.game = bigCheese.begin(s, w, 0)) as Rules, keys = scene.keys()
    for (let i = 0; i < scene.long * 60; i++) {
      const k = keys(s, w, i), input = bigCheese.input!(game, s, w, k)
      step(w, s, input)
      bigCheese.step(game, s, w, input)
      remember(w, bigCheese, s, k)
    }
    const work = cutFilm(tape()!)
    let x = work.next()
    while (!x.done) x = work.next()
    return x.value
  }

  // The top of his helmet, his behind, a cheese as large as the picture, and then for four seconds an island on which nothing happened any more (2026-12-31).
  it('near him in a long fall one sees his face, and the film is over soon after he is up', () => {
    const { shots, track, tape: { w: at } } = filmed('meets'), sink = new Sink(), away: string[] = []
    const near = shots.filter((x) => /^(look|down)$/.test(x.kind))
    expect(near.length).toBeGreaterThan(0)
    for (const x of near) for (let i = Math.ceil(x.a / STANDS); i * STANDS < x.b; i++) if (faces(at, track.stands[i]!, x.eye(i * STANDS, 16 / 9), sink) < 0) away.push(`${x.kind} ${i * STANDS}`)
    expect(away).toEqual([])
    expect(track.fell.length - 1 - track.fell.lastIndexOf(1)).toBeLessThan(60)
  }, 60_000)

  it('another cut of the same thing is another film, from its first shot to its last', () => {
    const { tape: of, shots } = filmed('title'), other = done(cutFilm(of, 1)).shots
    expect(other.filter((x) => shots.some((y) => y.kind === x.kind && y.a < x.b && y.b > x.a)).length).toBeLessThan(2)
  }, 60_000)

  it('all eight hats are on the last card, lying and upright', () => {
    const { card, track } = filmed('nothing', ['box', 'party', 'crown', 'duck', 'bowl', 'cowboy', 'viking', 'top'])
    for (const [width, height] of [[1920, 1080], [1080, 1920]] as const) {
      const s = cardState(card, track.last, 200, width / height), shot = lens(cardEye(card, 200, width / height), width, height)
      const top = shot.see(hero(new Sink(), s, w, shot))!
      expect(top.y).toBeGreaterThan(0)
      expect(top.x).toBeGreaterThan(0)
      expect(top.x).toBeLessThan(width)
    }
  }, 60_000)

  // At the cliff of the desert they were brown on brown: the camera stood so far off that it had the sun of the next place (2026-12-31).
  it('the letters of the card have the light in their face, however far off one stands for his hats', () => {
    for (const [x, z] of [[-215, -211], [-30, 168], [190, -190]] as const) {
      const s = create(w, { ride: 'wheel', seed: 3, at: { at: [x, w.solid.under(x, 90, z)!.y, z], yaw: 0 }, found: ['box', 'party', 'crown', 'cowboy', 'top', 'duck'] })
      s.game = bigCheese.begin(s, w, 0)
      const card = done(carded(w, bigCheese, s, null))
      for (const shape of [16 / 9, 9 / 16]) {
        const { sun } = weather(w, cardEye(card, 222, shape).at, { ...bigCheese.look!(s.game as Rules, s, w, 1920), lit: card.lit }, s.night)
        expect(sun[0] * card.at.z[0] + sun[2] * card.at.z[2], `${x}, ${z}, ${shape}`).toBeGreaterThan(0.3)
      }
    }
  }, 60_000)

  it('he stays in the picture while the flamingos throw him right round', () => {
    const { shots, track } = filmed('flamingo')
    const out: number[] = []
    for (const shot of shots) for (let t = shot.a; t < shot.b; t++) {
      const p = lens(shot.eye(t, 16 / 9), 1600, 900).see(at3(track.him, t))
      if (!p || p.x < 0 || p.x > 1600 || p.y < 0 || p.y > 900) out.push(t)
    }
    expect(out).toEqual([])
  }, 60_000)

  // The film looks at copies of the run: to find where a camera can stand, and in slow motion. The beetle, the paper and the arrow knew their world by the State itself and were in none
  // of them, so the ball that had just rolled over him stood right before the lens.
  it('whoever moves is drawn from a copy as from the run itself', () => {
    const { track, tape: { w: at, to }, shots } = filmed('beetle'), r = replay(tape()!, track.from), sink = new Sink()
    expect(to).toBeGreaterThan(track.to - 1)
    const lacks = new Set<string>()
    for (const [i, copy] of track.stands.entries()) {
      while (r.s.tick < track.from + i * STANDS && r.next());
      const shot = lens(shots[0]!.eye(0, 16 / 9), 1600, 900)
      const drawn = (a: Actor, s: State): number => (sink.clear(), a.draw(s.cast[a.id], sink, s, shot, at), sink.n)
      for (const a of at.actors) if (r.s.cast[a.id] !== undefined && drawn(a, r.s) !== drawn(a, copy)) lacks.add(a.id)
    }
    expect([...lacks]).toEqual([])
  }, 60_000)

  it('nobody in a car has done it on a cheese', () => {
    const jump = { what: 'jump', at: 0, from: 0, to: 60, worth: 3, metres: 53 } as const
    for (const model of ['wagon', 'card', 'racer', 'stunt', 'family'] as const) expect(lineOf(jump, create(w, { ride: model, seed: 1 }))).not.toMatch(/cheese|^$/)
    expect(lineOf(jump, create(w, { ride: 'wheel', seed: 1 }))).toBe('53 m. on a cheese.')
    // And whoever is thrown off his cheese has no car.
    expect(lineOf({ ...jump, what: 'fall', name: 'thrown' }, create(w, { ride: 'wheel', seed: 1 }))).toBe('fell 53 m. helmet: ok.')
  })
})
