// Somebody opens the finished game for the first time, in Node and without a card: the land is built, the painter draws, the rest comes, all in the order and the slices of the page (../Page.tsx, ../parts.ts, world/view.tsx), for a card that
// does nothing but write down what it would have had to compile (world/draw/card.ts). While that is at it the clock goes on, as the page would stand still for it. Built with the page's own plugins (vite build --ssr) it is the very code of the page, in its pieces. Who reads this has put a page there before (`page` in card.ts).
import { AT_ONCE } from '../../world/between'
import { Moving } from '../../world/land/kept'
import { alp } from '../../world/alp/map'
import { painter as paint, steps } from '../../world/draw'
import type { card, First } from '../../world/draw/card'
import { besides } from '../../world/land/beside'
import { buildWorld, grown } from '../../world/land/build'
import { lens } from '../../world/land/lens'
import { live } from '../../world/land/stage'
import { eyeOf } from '../../world/ride'
import type { Input, State, World } from '../../world/types'
import { since, TICK, ticked } from '../clock'
import { begun, game, indoorsStill, outside, rulesOf, sleeps } from './game'
import { FIRST, ours, PLACES } from './places'
import { fetchRest } from './rest'

/** One picture of it. */
export interface Picture {
  at: number
  /** What he was doing (world/games/alp/wake.ts). */
  is: string
  /** There was one: before the first is whole there is none. */
  shown: boolean
  /** What the card did in it for the first time. */
  firsts: readonly First[]
  /** What the painter had by then of what comes after the first one (kit.ts, `Later`); and for so many ticks he had slept. */
  has: number | 'all'
  tick: number
  /** All places stood there. */
  whole: boolean
  /** Milliseconds of our own work in it. */
  own: number
}
/** A screen shows sixty pictures a second. Slices and turns: view.tsx and ../parts.ts. */
const BEAT = 1000 / 60, W = 3456, H = 1944
const HURRY = 70, BUILDS = 40, LOOKS = 8, SPARE = 4, PART = { looks: 0.4, grows: 0.25 }, PLAYS = { ms: 5, its: 0.3, most: 120 }
/** So long after the cellar stands the rest of the page has come. */
const COMES = 300

/** Picture after picture, for as long as anybody asks; he holds W from when he stands. `clock`: what time it is there, and how one lets some of it go by. */
export async function* visit(on: ReturnType<typeof card>, clock: { now(): number; skip(ms: number): void }): AsyncGenerator<Picture, never, void> {
  const { now } = clock
  const canvas = { width: W, height: H, clientWidth: W, clientHeight: H, getContext: () => on.gl, addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement
  const painter = paint(canvas), sink = new Moving(), beside = besides()
  // The cellar is built while the card has its first programs (view.tsx, `prepares`).
  const building = buildWorld({ ...alp, first: FIRST, places: PLACES }), soon = painter.begins()
  let world: World | null = null
  for (let open = false; !world; ) {
    const at = now()
    open ||= steps(soon, at + LOOKS)
    for (const until = now() + BUILDS; !world && now() < until; ) { const b = building.next(); if (b.done) world = b.value }
    yield { at, is: 'builds', shown: false, firsts: [], has: 0, tick: 0, whole: false, own: now() - at }
  }
  const s = begun(world, 0)
  outside.there = !sleeps(s)
  let warming: Generator<unknown, void> | null = painter.warm(world, 'alp', true), next: World | null = null, growing: Generator<unknown, void, void> | null = null, rest: Generator<string, World, void> | null = null, told = false
  const began = now()
  let time = began, drawn = began, last = 0, ticks = 0, first = 0, seen = 0
  const grow = (ms: number): boolean => {
    if (!next || next === world) return false
    growing ??= painter.grow(next)
    const until = now() + ms
    if (!steps(growing, until)) return now() >= until
    s.of = next.mark
    ;[world, next, growing] = [next, null, null]
    return false
  }
  /** The rest of the land, as soon as the rest of the page has come. */
  const builds = (until: number): boolean => {
    const work = rest
    if (!work) return false
    for (let r = work.next(); ; r = work.next()) {
      if (r.done) [next, rest] = [r.value, null]
      if (r.done || now() >= until) return !r.done
    }
  }
  const draw = (): boolean => {
    const w = world!, look = game.look!(rulesOf(s), s, w), full = { style: 'alp' as const, ...look }
    const from = beside(eyeOf(w, s, W / H, false, (own) => game.eye?.(rulesOf(s), s, w, own, W / H) ?? null), s, full, W, H)
    const hero = live(sink, w, s, lens(from, W, H), (m, _, shot) => game.draw?.(rulesOf(s), m, s, w, shot), (m, _, shot) => game.hero!(rulesOf(s), m, s, w, shot), 'alp', false, painter.cost.level)
    return !!painter.draw(w, s, from, sink, hero, full)
  }
  for (;;) {
    // The next picture comes with the first beat of the screen after this one was done, and not before the card hears anybody again. What the page does beside its pictures can only hold it up for as long as it is at it.
    const beat = (): number => Math.ceil((Math.max(drawn, on.busy) + 0.01) / BEAT) * BEAT
    clock.skip(Math.max(0, beat() - now()))
    time = now()
    const own = (): void => {
      // What has still to be done goes on until the next picture comes (world/between.ts), the painter's and the land's by turns; and that waits for the card.
      for (let more = true; more && now() < beat(); ) {
        const until = now() + AT_ONCE, opens = !painter.opened && painter.opens(until), left = until - now()
        more = (left > 0 && grow(left)) || opens
        more = builds(now() + AT_ONCE) || more
      }
    }
    if (!rest && !next && world.map.places.some((p) => p.later) && time - began > COMES) {
      // (However long that takes here: on the page it comes over the line meanwhile.)
      const from = now(), [{ PLACES: all }] = await Promise.all([import('../../world/alp/places'), fetchRest()])
      clock.skip(from - now())
      rest = grown(world, ours(all))
    }
    if (warming) {
      if (steps(warming, now() + HURRY)) warming = null
      drawn = now()
      own()
      yield { at: time, is: 'warms', shown: false, firsts: on.firsts.slice(seen), has: 0, tick: 0, whole: false, own: now() - time }
      seen = on.firsts.length
      continue
    }
    const long = Math.min(1500, last ? time - last : BEAT)
    last = time
    // (Nothing goes on before there is something to be seen.)
    if (first) {
      const keys: Input = rulesOf(s).first?.is === 'sleeps' ? {} : { drive: 1 }
      for (ticks = since(ticks, time); ticks + TICK <= time; ticks += TICK) ticked(game, world, s, keys)
    }
    const shown = draw(), is = rulesOf(s).first?.is ?? 'rides'
    if (shown) first ||= time
    const looks = indoorsStill(s), drew = (drawn = now())
    if (looks) own()
    else {
      if (!painter.opened) {
        const until = drew + Math.max(LOOKS, long * PART.looks)
        painter.opens(until)
        if (until - now() > 2) grow(until - now())
      } else grow(Math.max(SPARE, long * PART.grows))
      builds(now() + Math.max(PLAYS.ms, Math.min(PLAYS.most, long * PLAYS.its)))
      drawn = now()
    }
    if (!told && painter.opened && !world.map.places.some((p) => p.later)) outside.there = told = true
    painter.busy(looks ? Infinity : now() - drew)
    const picture: Picture = { at: time, is, shown, firsts: on.firsts.slice(seen), has: painter.parts === 'all' ? 'all' : painter.parts.length, tick: s.tick, whole: !world.map.places.some((p) => p.later), own: now() - time }
    seen = on.firsts.length
    yield picture
  }
}
