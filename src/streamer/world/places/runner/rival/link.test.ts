import { describe, expect, it } from 'vitest'
import { pilot } from '../../../land/pilot'
import { create, step } from '../../../ride'
import type { Input, State, V3, Wheel } from '../../../types'
import { diceOf } from '../../../ride/dice'
import { point } from '../line'
import { HANDS, w } from '../runner.check'
import { FOOT } from '../ways'
import * as all from './all'
import { fetchRivals } from './index'
import { decode, ROOM } from './link'
import { meOf } from './state'
import { after, hereOf, placeOf } from './way'

// An address goes from one person to another, and somebody opens it a year from now. What he sees then has to be what was there: whoever changes the ride, the road or the writing sees it here first.

await fetchRivals()
/** Up on the belt and down by one hand: how it went, tick for tick, and what became of it. */
function rides(hand: (s: State) => Input, seed: number, hats: string[] = [], upset?: (s: State) => void): { code: string; ticks: number; truth: { at: readonly number[]; down: boolean }[] } {
  const s = create(w, { seed, ride: 'wheel', found: hats, at: { at: [FOOT.x - Math.cos(FOOT.yaw) * 8, 10, FOOT.z + Math.sin(FOOT.yaw) * 8], yaw: FOOT.yaw } })
  ;(s.ride as Wheel).v = 6
  s.saves = 99
  const truth: { at: readonly number[]; down: boolean }[] = []
  for (let i = 0; i < 60 * 240 && !meOf(s)?.last; i++) {
    step(w, s, hand(s))
    upset?.(s)
    if ((meOf(s)?.from ?? -1) >= 0 || meOf(s)?.last) truth.push({ at: [...(s.fall?.him.at ?? s.ride.at)], down: !!s.fall })
  }
  const { code, ticks } = meOf(s)!.last!
  return { code: code!, ticks, truth }
}
const PAGE = 'https://discordwell.com/streamer/cheese/#'

describe('a ride in an address', () => {
  it('comes out as it went in: the same time, and never half a metre beside where he was', () => {
    const auto = pilot()
    const some = [rides(HANDS['W alone']!(1), 1), ...[1, 2, 3].flatMap((k) => ['beginner', 'average', 'good'].map((who) => rides(HANDS[who]!(k), k, k > 2 ? ['crown', 'duck', 'top'] : []))), rides((s) => (s.rail || s.ride.at[1] < 10 ? { drive: 1 } : auto(w, s)), 4)]
    for (const [i, { code, ticks, truth }] of some.entries()) {
      const way = decode(code)!
      expect([i, way.ticks]).toEqual([i, ticks])
      expect((PAGE + code).length).toBeLessThan(320)
      const off = truth.map(({ at }, t) => Math.hypot(...placeOf(after(way, t)).map((x, k) => x - at[k]!)))
      expect([i, Math.max(...off) < 0.5]).toEqual([i, true])
    }
    expect(decode(some[9]!.code)!.hats).toEqual(['crown', 'duck', 'top'])
  }, 30_000)

  it('whoever stands about for two minutes on the way, and looks at the sea, still fits into one', () => {
    let stood = 0
    const { code, ticks } = rides((s) => { const here = s.rail ? null : hereOf(s); return here && here.s > 60 && here.s < 100 && stood++ < 60 * 125 ? { drive: Math.abs(s.ride.v) > 1 ? -1 : 0, lean: Math.sin(stood / 40) * 0.3 } : { drive: 1 } }, 3)
    expect(ticks).toBeGreaterThan(60 * 120)
    expect(code.length).toBeLessThanOrEqual(ROOM)
    expect(decode(code)!.ticks).toBe(ticks)
  })

  // Sent on 2026-12-30: 18.8 s with a crown and a duck on his head.
  it('one that was sent long ago is still read, and says the same', () => {
    const way = decode('1BGoIMEwfw-nhjTVNO5Sbx_XKce64_Z9031c9OYZiXblb32re-9tBF07GgxCKDD5vz1kimMqV1JnwlF-yTyEx3Qdwp_L13m6cRpw8yNUTZeXDc6KWjpt-v5xSvmVYSl925b9gXS7iTn2dtViQvfOWI-JVtpCTgci8kMnnJ5_Ve76jmQa0qUMyUr2BAJZuteuDxArVU')!
    expect(way.ticks).toBe(1130)
    expect(way.hats).toEqual(['crown', 'duck'])
    expect([0, 300, 700, 1100].map((t) => { const { s, u, h } = after(way, t); return [s, u, h].map((x) => Math.round(x * 10) / 10 + 0) })).toEqual([[0, -0.4, 0], [64.6, -0.7, 0], [149.4, 1.7, 0], [237.9, -2.1, 0]])
  })

  it('nonsense is no ride, and whatever is read out of it stays within its bounds', () => {
    const good = rides(HANDS['W alone']!(2), 2).code, dice = diceOf(9, 'nonsense')
    const letter = (): string => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[Math.floor(dice() * 64)]!
    for (let i = 1; i < good.length; i++) expect(decode(good.slice(0, i))).toBeNull()
    for (const text of ['', '#', '1', '1AAAA', [...good].reverse().join(''), good.toLowerCase(), `2${good.slice(1)}`, '%E0%A4%A', '../../', '1'.repeat(5000)]) expect([text, decode(text)]).toEqual([text, null])
    // Something a chat has put after it is no harm.
    expect(decode(`#${good}).`)?.ticks).toBe(decode(good)!.ticks)
    let read = 0
    for (let i = 0; i < 400; i++) {
      const at = 1 + Math.floor(dice() * (good.length - 4)), way = decode(good.slice(0, at) + letter() + good.slice(at + 1))
      if (way) read++
    }
    expect(read).toBeLessThan(12)
  })
})

/** Opened by somebody who rides like this. */
function against(code: string, hand: (s: State) => Input, most = 60 * 60): { s: State; seen: Set<string> } {
  const s = create(w, { seed: 6, ride: 'wheel' }), seen = new Set<string>()
  expect(all.meets(s, code)).toBe(true)
  for (let i = 0; i < 50; i++) step(w, s, {})
  expect([meOf(s)!.other!.does, s.held]).toEqual(['meets', 'runner.rival'])
  for (let i = 0; i < most && !(meOf(s)!.over && s.tick > meOf(s)!.over!.tick + 150); i++) {
    step(w, s, hand(s))
    for (const m of s.moments) if (m.tick === s.tick) seen.add(m.kind)
  }
  return { s, seen }
}

describe('against somebody of cardboard', () => {
  // The clock had stopped without a word: he came down, the other's time hung there, and nothing of his (a stranger, 2026-12-30).
  it('whoever leaves the road and comes back has a time; whoever is set back or cuts off a bend has none, and is told so where the washing hangs', () => {
    const { code } = rides(HANDS.average!(2), 2)
    const put = (from: number, to: V3) => {
      let put_ = false
      return against(code, (s) => {
        const here = hereOf(s)
        if (!put_ && here && here.s > from) (put_ = true), (s.ride.at = to)
        // Beside it he makes for its middle a little farther on.
        if (!put_ || here || s.fall) return { drive: 1 }
        const [x, , z] = point(from + 14, 0), off = Math.atan2(s.ride.at[2] - z, x - s.ride.at[0]) - s.ride.yaw
        return { drive: 1, lean: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(off), Math.cos(off)) * 2)) }
      })
    }
    const beside = meOf(put(100, point(102, -9.6, -1.6)).s)!, sea = meOf(put(200, [point(206, -6.5)[0], 3, point(206, -6.5)[2]]).s)!, cut = meOf(put(60, point(140, 0, 0.2)).s)!
    expect(beside.last!.ticks).toBeGreaterThan(60 * 20)
    expect(decode(beside.last!.code!)!.ticks).toBe(beside.last!.ticks)
    for (const me of [sea, cut]) expect([me.last!.ticks, me.last!.code, me.best, me.over!.how]).toEqual([0, null, 0, 'lost'])
  }, 20_000)

  it('begins with the first key and as fast as from the belt, and the faster one has won', () => {
    const slow = rides(HANDS['W alone']!(1), 1), fast = rides(HANDS.good!(1), 1)
    const lost = against(fast.code, () => ({ drive: 1 })), won = against(slow.code, HANDS.good!(1))
    expect([meOf(lost.s)!.over!.how, lost.seen.has('clack')]).toEqual(['lost', false])
    expect([meOf(won.s)!.over!.how, won.seen.has('clack')]).toEqual(['won', true])
    // The same hand from the belt and from an address: nobody has a better start.
    expect(Math.abs(meOf(lost.s)!.last!.ticks - slow.ticks)).toBeLessThan(6)
    expect(all.hangs(won.s)!.back).toBe(true)
  }, 20_000)

  it('is where he was then, whatever has become of the ride since; only whoever comes too near pushes him aside', () => {
    const { code } = rides(HANDS.average!(2), 2), way = decode(code)!, s = create(w, { seed: 6, ride: 'wheel' })
    all.meets(s, code)
    step(w, s, { drive: 1 })
    step(w, s, { drive: 1 })
    const from = meOf(s)!.from
    for (let i = 0; i < 600; i++) {
      // He stands in the way of nobody: the one who plays has stopped.
      step(w, s, { drive: -1 })
      const o = meOf(s)!.other!, was = after(way, s.tick - from)
      if (s.tick - from > 60) expect(Math.hypot(o.s - was.s, o.u - was.u, o.h - was.h)).toBeLessThan(0.01)
    }
    expect(hereOf(s)).not.toBeNull()
  })
})
