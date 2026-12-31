import { beforeAll, describe, expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { bigCheese, bigCheeseBeta } from '../../../games/bigCheese'
import type { Rules } from '../../../games/bigCheese/rules'
import { cursorOf } from '../../../isle/cursor'
import { begin as plays } from '../../../isle/first'
import { buildNow } from '../../../land/build'
import { lens } from '../../../land/lens'
import { create, eyeOf, step } from '../../../ride'
import { edgeOf } from '../../../ride/wheel'
import type { Input, State, Wheel, World } from '../../../types'
import { onTrack, trackOf } from '../ball'
import { ballAt, beetleOf } from '../beetle'
import { ACTS, refereeOf } from './acts'
import { bounceOf, centre } from './bounce'
import { needs } from './hands'
import { beside, locate, ROUTE, yawOf } from './route'
import { tyresOf } from './tyres'

// What two strangers met on the mountain when they played for the first time (2026-12-31), each as it was: "HERE one closes the tab". What he has reached stays his.

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

/** Somebody new in Big Cheese 1.0, so many metres along the way up. */
function at(d: number, seed = 1, game = bigCheese): State {
  const s = create(w, { seed, ride: 'wheel', at: { at: beside(d, 0, 0.1), yaw: yawOf(onTrack(ROUTE, d).go) } })
  s.game = game.begin(s, w, 0)
  if (game === bigCheese) plays(s, false)
  s.ride.v = 6
  return s
}
function run(s: State, keys: Input | ((s: State) => Input), seconds: number, until: (s: State) => boolean = () => false): boolean {
  const r = s.game as Rules
  for (let i = 0; i < seconds * 60; i++) {
    const now = bigCheese.input!(r, s, w, typeof keys === 'function' ? keys(s) : keys)
    step(w, s, now)
    bigCheese.step(r, s, w, now)
    if (until(s)) return true
  }
  return false
}
const along = (s: State): number => locate(s.ride.at)?.d ?? -99

describe('the way up the Heap', () => {
  it('throws nobody on its first slope, whatever he holds down', () => {
    for (const lean of [0, 1, -1]) for (const seed of [1, 2]) {
      const s = at(20, seed)
      let far = 0
      run(s, { drive: 1, lean }, 9, (q) => {
        far = Math.max(far, along(q))
        // Beside the road before the slope begins he may do what he likes.
        if (far < 66 && far > 30 && Math.abs(locate(q.ride.at)?.aside ?? 9) < 6) expect(q.fall, `lean ${lean}, at ${along(q).toFixed(0)} m`).toBeNull()
        return far >= 66
      })
    }
  })

  // The arrow took whoever had fallen three times without steering 400 m away, down to the road: "NO! That was my mountain, the highest I ever was."
  // And nobody is carried to the top: "You'll have to set it up so the challenge is balancing." (user, 2026-12-29)
  it.each([['1.0', bigCheese, 1], ['1.0', bigCheese, 5], ['the beta', bigCheeseBeta, 5]] as const)('is never taken from him, in %s: with W alone he is no farther back than a few metres after any fall, and in the end the arrow holds him until he steers', (_, game, seed) => {
    const s = at(14, seed, game)
    let far = 0
    const held = run(s, { drive: 1 }, 150, (q) => {
      const d = along(q)
      if (!q.fall && !q.held && !q.ride.air) {
        expect(far - d, `had got to ${far.toFixed(0)} m`).toBeLessThan(14)
        far = Math.max(far, d)
      }
      return q.held === 'scruff' && d > ACTS[5]!.from - 4
    })
    expect(held).toBe(true)
    const here = along(s)
    run(s, { drive: 1 }, 5)
    expect(s.held).toBe('scruff')
    run(s, { drive: 1, lean: -1 }, 5, (q) => !q.held)
    expect(along(s)).toBeGreaterThan(here + 2)
  })

  it('has the arrow lift him over a spot at which he has fallen five times', () => {
    const s = at(118)
    for (let n = 0; n < 5; n++) {
      Object.assign(s.ride, { at: beside(118, 0, 0.1), lean: 1.3, leanV: 2, help: 0 })
      run(s, { drive: 1, lean: 0.2 }, 6, (q) => !!q.fall)
      expect(s.held, `after ${n} falls`).not.toBe('scruff')
      run(s, {}, 6, (q) => !q.fall)
    }
    expect(run(s, { drive: 1 }, 2, (q) => q.held === 'scruff')).toBe(true)
    run(s, { drive: 1 }, 6, (q) => !q.held)
    expect(along(s)).toBeGreaterThan(123)
    expect(refereeOf(s)!.spills).toEqual([])
  })

  it('waits for him at the doormat with where he had got to, and takes nobody who rides past', () => {
    const passes = at(6), stands = at(6)
    for (const s of [passes, stands]) {
      run(s, {}, 0.1)
      refereeOf(s)!.best = ACTS[4]!.from - 2.4
    }
    run(passes, { drive: 1 }, 5, (q) => { expect(q.held ?? null).toBeNull(); return along(q) > 40 })
    expect(along(passes)).toBeGreaterThan(40)
    run(stands, (q) => (along(q) < 21 ? { drive: 1 } : { drive: q.ride.v > 0.3 ? -1 : 0 }), 8, (q) => q.held === 'scruff')
    expect(cursorOf(stands)!.here).toBe(1)
    run(stands, {}, 8, (q) => !q.held)
    expect(Math.abs(along(stands) - (ACTS[4]!.from - 2.4))).toBeLessThan(3)
  })

  // A beginner's fall on the wet road had spun the cheese round; he got up facing down the mountain, and with W still held went down through the canvases (found by way.check, 2026-12-31).
  it('has him get up with his face up the road, however he lay, unless he was on his way down', () => {
    for (const turned of [false, true]) {
      const s = at(236)
      run(s, { drive: 1 }, 0.2)
      s.ride.yaw += Math.PI
      if (turned) refereeOf(s)!.up = s.tick - 200
      Object.assign(s.ride, { lean: 1.3, leanV: 2, help: 0 })
      run(s, {}, 1, (q) => !!q.fall)
      run(s, {}, 6, (q) => !q.fall)
      expect(Math.sign(Math.cos(s.ride.yaw - locate(s.ride.at)!.yaw)), turned ? 'going down' : 'spun round').toBe(turned ? -1 : 1)
    }
  })

  it('has him haul himself up by his paws with his face up the road', () => {
    for (const d of [269, 271, 272]) {
      const s = at(d)
      expect(run(s, { drive: 1, lean: 1 }, 3, (q) => !!q.hang), `from ${d} m`).toBe(true)
      run(s, (q) => ({ drive: 1, lean: q.tick % 20 < 10 ? -1 : 0 }), 5, (q) => !q.hang)
      expect(s.fall).toBeNull()
      expect(Math.cos(s.ride.yaw - locate(s.ride.at)!.yaw), `from ${d} m`).toBeGreaterThan(0)
    }
  })

  // "Knocked over again and again, always by the next tyre while I am getting up": four times in five seconds.
  it('leaves whoever has just got up alone for two and a half seconds: the tyres go over him', () => {
    for (const seed of [1, 2, 3]) {
      const s = at(122, seed)
      run(s, { drive: 1 }, 12, () => tyresOf(s).some((t) => t.d - along(s) < 14 && t.d > along(s)))
      Object.assign(s.ride, { lean: 1.3, leanV: 2, help: 0 })
      run(s, {}, 1, (q) => !!q.fall)
      run(s, {}, 6, (q) => !q.fall)
      const up = s.tick
      run(s, {}, 2.4, (q) => { expect(q.fall, `${(q.tick - up) / 60} s after he got up`).toBeNull(); return false })
    }
  })

  // "A huge ball of crumpled paper rolls down exactly over me while I am standing up. Is that really what greets me after a fall?" (another stranger, 2026-12-31)
  it('has the beetle\'s ball leap over whoever has only just got up', () => {
    const s = at(120)
    Object.assign(s.ride, { lean: 1.3, leanV: 2, help: 0 })
    run(s, {}, 1, (q) => !!q.fall)
    run(s, {}, 6, (q) => !q.fall)
    const me = beetleOf(s)!, d = along(s)
    Object.assign(me, { does: 'runs', since: s.tick, ball: d + 14, at: d + 20, v: -11, aside: 0.4, kick: null, pressed: null })
    let [high, passed] = [99, false]
    run(s, {}, 2.2, (q) => {
      const { at: o } = ballAt(me, trackOf(w.ways['heap.wide']!), q.tick), p = q.ride.at
      if (Math.hypot(o[0] - p[0], o[2] - p[2]) < 2) [high, passed] = [Math.min(high, o[1] - p[1]), true]
      expect(q.act?.kind).not.toBe('sticker')
      return false
    })
    expect(passed).toBe(true)
    expect(high).toBeGreaterThan(6)
    expect(along(s)).toBeGreaterThan(d - 0.5)
  })

  // "I pressed D for a quarter of a second, and in the air he turned all the way over": in the canvas he still hangs over to the side of the last one, and D was the wrong key already (the same one).
  it('shows over the canvases the key that saves him, while he is still in one; and whoever taps it until he is upright lands upright', () => {
    for (const until of [1, 2, 3]) {
      const s = at(ACTS[4]!.from - 3)
      // He does what the keys say, and nothing else.
      run(s, (q) => ({ drive: 1, lean: needs(q) ?? 0 }), 14, (q) => {
        expect(q.fall, `at ${along(q).toFixed(0)} m`).toBeNull()
        return bounceOf(q)!.i === until && bounceOf(q)!.in
      })
      const o = bounceOf(s)!
      expect(o.flops, `canvas ${until + 1}`).toBe(0)
      if (until === 3) return
      const says = needs(s)
      run(s, {}, 1, (q) => !bounceOf(q)!.in)
      expect(says, `canvas ${until + 1}`).toBe(-o.over)
    }
  })

  // "The picture changed between from above and from behind five times within one jump. I don't know where forward is."
  it('is seen from behind over all of its canvases, forward up in the picture, also when he falls there', () => {
    const s = at(ACTS[4]!.from - 3)
    run(s, (q) => ({ drive: 1, lean: q.tick % 300 > 200 ? 1 : 0 }), 14, (q) => {
      const { at: from, aim } = eyeOf(w, q, 16 / 9, false, (own) => bigCheese.eye!(q.game as Rules, q, w, own, 16 / 9)), here = locate(q.fall ? q.fall.him.at : q.ride.at)
      if (!here || here.d < ACTS[4]!.from + 2 || here.d > ACTS[4]!.to) return false
      // Whom something behind them has thrown flies past here with that one's eye.
      if (q.fall && refereeOf(q)?.off && (refereeOf(q)!.off as { act?: number }).act !== 4) return false
      const [x, z] = [aim[0] - from[0], aim[2] - from[2]], l = Math.hypot(x, z), g = Math.hypot(here.go[0], here.go[2])
      // Within forty-five degrees of straight on.
      expect((x * here.go[0] + z * here.go[2]) / l / g, `at ${here.d.toFixed(0)} m`).toBeGreaterThan(0.7)
      expect(l / Math.abs(aim[1] - from[1])).toBeGreaterThan(1)
      return false
    })
  })
  it('puts whoever falls behind the third canvas back onto the third', () => {
    const s = at(ACTS[4]!.from - 3)
    run(s, { drive: 1 }, 12, (q) => !!q.ride.air && along(q) > centre(2) + 2)
    // Blown past the fourth.
    Object.assign(s.ride, { at: beside(along(s), 5.5, -1.6), vy: -6 })
    run(s, { drive: 1 }, 4, (q) => !!refereeOf(q)!.off)
    run(s, { drive: 1 }, 5, (q) => !refereeOf(q)!.off)
    expect(Math.abs(along(s) - centre(2))).toBeLessThan(2)
  })

  // He hung far over to the left, and A was lit: "I did what the yellow key told me. NOT FAIR" (the same one).
  it('never lights the key that would throw him', () => {
    let seen = 0
    for (const seed of [1, 2, 3]) {
      const s = at(60, seed)
      run(s, { drive: 1 }, 45, (q) => {
        const key = needs(q), r = q.ride as Wheel
        if (key === null || q.held || Math.abs(r.lean) < 0.75 * edgeOf(q, r)) return false
        seen++
        expect(key, `tick ${q.tick}, at ${along(q).toFixed(0)} m, leans ${r.lean.toFixed(2)}`).toBe(-Math.sign(r.lean))
        return false
      })
    }
    expect(seen).toBeGreaterThan(100)
  })

  // It had stood there, as large as he is, before whoever began right at the planks (a picture, 2026-12-31).
  it('has the duck show the first plank to whoever comes up to it, and nobody else', () => {
    const duck = w.actors.find((a) => a.id === 'heap.way.shows')!
    const where = (s: State): number => {
      const sink = new Sink()
      duck.draw(s.cast[duck.id], sink, s, lens(eyeOf(w, s), 1280, 720), w)
      let [x, z] = [0, 0]
      for (let i = 0; i < sink.n; i += FLOATS) [x, z] = [x + sink.data[i]!, z + sink.data[i + 2]!]
      return Math.abs(locate([(x * FLOATS) / sink.n, 11, (z * FLOATS) / sink.n], 40)!.aside)
    }
    const comes = at(50), begins = at(ACTS[1]!.from - 2.4)
    run(comes, { drive: 1 }, 1)
    expect(where(comes)).toBeLessThan(2)
    run(begins, { drive: 1 }, 0.2)
    expect(where(begins)).toBeGreaterThan(4)
  })

  // "I want off. No way out but forward."
  it('lets whoever points over the edge and holds the key come down there, and ride on', () => {
    for (const d of [84, 126]) {
      const s = at(d)
      run(s, { drive: 1, lean: 1 }, 12, (q) => !q.fall && !q.held && !q.ride.air && (locate(q.ride.at, 40)?.aside ?? 99) > 9)
      expect(locate(s.ride.at, 60)?.aside ?? 99, `from ${d} m`).toBeGreaterThan(9)
      run(s, { drive: 1 }, 1.5)
      expect(refereeOf(s)!.off).toBeNull()
    }
  })
  // "First I got down by holding d, now with w alone I am thrown back up. From here I was nearer to the meadow than to the road."
  it('lets whoever has turned to the valley and rides over the edge with W come down there too', () => {
    const s = at(126)
    Object.assign(s.ride, { at: beside(126, -2.6, 0.1), yaw: yawOf(onTrack(ROUTE, 126).go) - 1.5, v: 2 })
    run(s, { drive: 1 }, 12, (q) => !q.fall && !q.held && !q.ride.air && (locate(q.ride.at, 60)?.aside ?? 99) > 9)
    expect(locate(s.ride.at, 60)?.aside ?? 99).toBeGreaterThan(9)
  })
})
