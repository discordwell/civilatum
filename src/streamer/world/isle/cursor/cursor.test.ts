import { describe, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { live } from '../../land/stage'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { STUFF, type Input, type State, type V3 } from '../../types'
import { cursorOf, hunt, tries } from './index'
import { ACTS } from './chase'
import { liftsOf, type LiftMe } from '../lift'
import { onRing } from './ringroad'
import { stop } from './plays'
import { crownsOf } from '../../ride/crowns'
import { standing } from './things'
import { cutOf, erase, mark, carry } from './boxes'
import { clutter, free } from './view'

const w = buildNow(bigCheese.map)
/** He rolls along the ring, and has been about for a while. */
function rolls(at: number, seed = 3): State {
  const p = onRing(w, { s: at, way: 1 }, 0, 0)
  const s = create(w, { seed, ride: 'wheel', at: p, found: ['party', 'duck', 'bowl'] })
  s.game = bigCheese.begin(s, w, 0)
  s.tick = 5000
  run(s, 120, { drive: 1 })
  return s
}
function run(s: State, ticks: number, i: Input): void {
  for (let k = 0; k < ticks; k++) {
    const input = bigCheese.input!(s.game as never, s, w, i)
    step(w, s, input)
    bigCheese.step(s.game as never, s, w, input)
  }
}
/** The bridge of the ring road over the river: where it is, and how high the river's bed and the road lie there. */
function river(): { bridge: number; bed: number; deck: number } {
  for (let at = 0; at < 1079; at += 2) {
    const [x, bed, z] = onRing(w, { s: at, way: 1 }, 0, 0).at, deck = w.solid.under(x, bed + 9, z)?.y ?? bed
    if (bed < 3 && deck > bed + 3) return { bridge: at + 4, bed, deck }
  }
  throw new Error('The ring road has no bridge any more')
}
const KINDS = ['click', 'delete', 'drop', 'menu', 'drag', 'scroll'] as const

describe('the arrow', () => {
  // The painter, whatever is solid and the save all read what it has done from the state: nobody sees it if one of them does not.
  it.each(KINDS)('%s: a save in the middle of it goes on as if there had been none, and in the end everything is back', (kind) => {
    const s = rolls(kind === 'scroll' || kind === 'drag' ? 560 : 120)
    expect(tries(cursorOf(s)!, s, w, kind)).toBe(true)
    run(s, 170, { drive: 1 })
    const saved = JSON.parse(JSON.stringify(s)) as State
    for (const x of [s, saved]) run(x, 60 * 30, {})
    expect(saved.ride.at).toEqual(s.ride.at)
    for (const x of [s, saved]) {
      expect(x.cuts ?? [], 'cut out').toEqual([])
      expect(cursorOf(x)!.things, 'lying about').toEqual([])
      expect(x.loose.filter((l) => l.held), 'held').toEqual([])
      expect(cursorOf(x)!.menu).toBe(null)
    }
  })

  // Whoever draws the actors leaves out for some pictures whom one did not see in the last one. The arrow is there from one to the next, and the painter cuts a hole at once: for ten pictures
  // there was no arrow, and the hole had no walls (2026-12-30).
  it('is drawn in every picture, and so are the walls of its holes', () => {
    const s = rolls(120), sink = new Sink()
    expect(tries(cursorOf(s)!, s, w, 'delete')).toBe(true)
    let holes = 0
    for (let k = 0; k < 180; k++) {
      run(s, 1, { drive: 1 })
      live(sink, w, s, lens(eyeOf(w, s), 1600, 900))
      const has = (stuff: number): boolean => {
        for (let i = FLOATS - 1; i < sink.n; i += FLOATS) if (sink.data[i] === stuff) return true
        return false
      }
      if (cursorOf(s)!.here) expect(has(STUFF.arrow), `the arrow in picture ${k}`).toBe(true)
      if (!s.cuts?.some((c) => c.gone)) continue
      holes++
      expect(has(STUFF.nothing), `the hole in picture ${k}`).toBe(true)
    }
    expect(holes).toBeGreaterThan(20)
  })

  it('the chase goes on out of a save', () => {
    const s = rolls(560)
    expect(hunt(cursorOf(s)!, s)).toBe(true)
    run(s, 900, { drive: 1 })
    const saved = JSON.parse(JSON.stringify(s)) as State
    for (const x of [s, saved]) run(x, 900, { drive: 1 })
    expect(cursorOf(saved)!.chase).toEqual(cursorOf(s)!.chase)
    expect(cursorOf(s)!.chase!.got).toBeGreaterThan(100)
  })

  // The ring road crosses a river on a bridge, and what is on the map there is the river: he was set down in it, piece of road and all, and splashed about under the bridge for 45 seconds, for on the
  // map he was on the road (2026-12-30).
  it('in the chase it sets him down on the road and not in the river under it, and fetches him out who has got into that', () => {
    const { bridge, bed, deck } = river()
    const s = rolls(bridge - 74), me = cursorOf(s)!
    expect(hunt(me, s)).toBe(true)
    // On to the act in which it carries him along.
    Object.assign(me.chase!, { i: ACTS.findIndex(([name]) => name === 'lift'), tick: s.tick + 1 })
    let down: number | null = null
    for (let i = 0; i < 900 && down === null; i++) {
      run(s, 1, { drive: 1 })
      const box = me.boxes.find((b) => b.is === 'set'), cut = box && cutOf(s, box.id)
      if (cut) down = cut.floor + cut.moved!.by[1]
    }
    expect(down, 'where the piece was set down').toBeGreaterThan((bed + deck) / 2)

    const t = rolls(bridge - 74), it = cursorOf(t)!
    expect(hunt(it, t)).toBe(true)
    run(t, 200, { drive: 1 })
    const under = onRing(w, { s: bridge, way: 1 }, 0, 0).at
    t.ride.at = under
    t.safe = { ...t.safe, at: under }
    let back = false
    for (let i = 0; i < 60 * 20 && !back; i++) {
      run(t, 1, {})
      back = !t.held && t.ride.at[1] > (bed + deck) / 2
    }
    expect(back, 'he is on the road again').toBe(true)
    expect(it.chase, 'and it is still after him').toBeTruthy()
  })

  // The glove comes from isle/finds.ts, which had it asleep wherever he was not near the plate: it came a minute later, out of a clear sky (2026-12-30).
  it('whoever has got away from it has the glove on within two seconds, on the far side of the ring too', () => {
    const s = rolls(530), me = cursorOf(s)!
    expect(Math.hypot(s.ride.at[0], s.ride.at[2] - 171), 'far from where it hangs').toBeGreaterThan(250)
    expect(hunt(me, s)).toBe(true)
    Object.assign(me.chase!, { i: ACTS.findIndex(([name]) => name === 'folder'), tick: s.tick + 1 })
    for (let i = 0; i < 60 * 40 && !me.won; i++) run(s, 1, { drive: 1 })
    expect(me.won).toBe(1)
    run(s, 120, { drive: 1 })
    expect(s.hats).toContain('glove')
  })

  // Where its folder stands grows a meadow, lie things of isle/bits and rise slopes, and none of those knows of the eye beside it. The flowers stood before the arrow, the eye was in a mug as the
  // prize came, and under the ground; and on the way there each piece of road it took turned all of the picture blue, for the eye was on it (2026-12-30).
  it.each([['where flowers stand on both sides', 572], ['beside the mug', 905], ['on the slope', 675], ['where he is turned round to just as a piece is marked', 630], ['where there is room at first and none further on', 870]])('one sees how it ends: %s', (_, at) => {
    const s = rolls(at), me = cursorOf(s)!, meadow = w.actors.find((a) => a.id === 'meadow')!
    expect(hunt(me, s)).toBe(true)
    Object.assign(me.chase!, { i: ACTS.findIndex(([name]) => name === 'eaten'), tick: s.tick + 1 })
    let stuck = 0
    for (let i = 0; i < 60 * 60 && me.chase; i++) {
      run(s, 1, { drive: 1 })
      const { at: eye } = eyeOf(w, s, 16 / 9, false, (own) => bigCheese.eye!(s.game as never, s, w, own, 16 / 9)), f = me.chase?.folder
      for (const c of s.cuts ?? []) if (c.blue > 0 && c.id.startsWith('e')) {
        const [x, z] = [eye[0] - c.at[0], eye[2] - c.at[2]], [k, n] = [Math.cos(c.yaw), Math.sin(c.yaw)]
        expect(Math.abs(x * k - z * n) < c.half[0] && Math.abs(x * n + z * k) < c.half[2], `the eye in a blue box, tick ${s.tick}`).toBe(false)
      }
      if (!f?.shut || f.left) continue
      stuck++
      expect(free(w, clutter(w, s, eye, 14).map((c) => ({ ...c, r: c.r - 1 })), eye), `the eye in the open, tick ${s.tick}`).toBe(true)
      if (stuck % 60) continue
      // A frame of 12 numbers each: how upright it stands.
      const upright = meadow.copies!(s.cast.meadow as never).flatMap(({ at: d, n }) => Array.from({ length: n }, (_, k) => k * 12)
        .filter((k) => Math.hypot(d[k]! - f.at[0], d[k + 2]! - f.at[2]) < 16).map((k) => d[k + 7]! / Math.hypot(d[k + 6]!, d[k + 7]!, d[k + 8]!)))
      expect(Math.max(0, ...upright), 'the highest flower round it').toBeLessThan(0.5)
    }
    expect(stuck).toBeGreaterThan(200)
  })

  // The eye of the ride, the window over the mountain and the chase all ask where the crowns are, and the numbers of a tree are written in land/build.ts: read in steps of 12 and not of 15, four of
  // five crowns were where no tree stands, and the eye went through the real ones (2026-12-30).
  it('there is a crown over every tree, and nowhere else', () => {
    const trees = standing(w).filter(({ copy }) => w.copies[copy]!.prop.id.startsWith('things.')), crowns = crownsOf(w)
    expect(trees.length).toBeGreaterThan(100)
    for (const { at } of trees) expect(crowns.some((c) => Math.hypot(c.x - at[0], c.z - at[2]) < 0.1 && c.low > at[1] && c.high < at[1] + 20), `a tree at ${at}`).toBe(true)
    expect(crowns.length).toBe(trees.length)
  })

  it('the ground stands still while somebody gets off', () => {
    const s = rolls(560)
    expect(tries(cursorOf(s)!, s, w, 'scroll')).toBe(true)
    run(s, 110, { drive: 1 })
    const [one] = liftsOf(w), from = s.ride.at
    Object.assign(s.cast[one!.id] as LiftMe, { does: 'there', since: s.tick, got: s.tick })
    run(s, 100, {})
    expect(cursorOf(s)!.scroll).toBe(null)
    expect(Math.hypot(s.ride.at[0] - from[0], s.ride.at[2] - from[2])).toBeLessThan(14)
  })

  // Whoever can be taken along has no height in the list of the island's people, only where he is now: the cake stood on its table right before his face, just as the head came through the tear (2026-12-31).
  it('the eye knows of whoever waits by the road to be taken along', () => {
    const s = rolls(880), { at } = s.cast.cake as LiftMe
    expect(at[1] - (w.solid.under(at[0], at[1] + 0.3, at[2])?.y ?? -9), 'the cake over its table').toBeLessThan(0.1)
    expect(free(w, clutter(w, s, at, 14), [at[0], at[1] + 1.4, at[2]])).toBe(false)
  })

  it('what is cut out is gone for the ground, the wall, the wheel and the eye, and is there where it has been carried', () => {
    const s = rolls(120), me = cursorOf(s)!
    stop(me, s)
    const p = onRing(w, { s: 180, way: 1 }, 0, 0), { at } = p
    mark(me, s, w, 'x', { at, yaw: p.yaw, half: [4, 5] })
    erase(me, s, w, 'x', 9)
    w.solid.heed!(s.cuts)
    const [c, n] = [Math.cos(p.yaw), -Math.sin(p.yaw)]
    expect(w.solid.under(at[0], at[1] + 1, at[2])?.y ?? -99).toBeLessThan(at[1] - 20)
    expect(w.solid.touch([at[0], at[1] + 0.5, at[2]], 1)).toEqual([])
    const down = w.solid.ray([at[0], at[1] + 5, at[2]], [at[0], at[1] - 9, at[2]])
    expect(down).toBe(null)
    // Half on the road, half over the hole.
    const edge: V3 = [at[0] + c * 4, at[1], at[2] + n * 4]
    const pieces = w.solid.cut(edge, c, n, 1, at[1] + 2)
    expect(Math.min(...pieces.map((q) => q.d0))).toBeCloseTo(0, 1)
    carry(me, s, w, 'x', [3, 7, 0], 0.4)
    w.solid.heed!(s.cuts)
    expect(cutOf(s, 'x')!.moved).toBeTruthy()
    expect(w.solid.under(at[0] + 3, at[1] + 12, at[2])!.y).toBeCloseTo(at[1] + 7, 1)
    expect(w.solid.ray([at[0] + 3, at[1] + 12, at[2]], [at[0] + 3, at[1], at[2]])!.at[1]).toBeCloseTo(at[1] + 7, 1)
    delete s.cuts
    w.solid.heed!(undefined)
    expect(w.solid.under(at[0], at[1] + 1, at[2])!.y).toBeCloseTo(at[1], 2)
  })
})
