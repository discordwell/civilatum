import { finaleHands } from '../../isle/finale'
import type { V3 } from '../../types'
import { at3, even, type Track } from '../track'
import { add, ease, eye, him, lensFor, mix, off, upright, wayOf } from './eyes'
import type { Directed, Run, Take } from './told'

const top: Run = {
  at: 'heap.top', hats: ['party', 'duck', 'top'], kept: { beta: false, seen: ['plate'], brought: [], top: true }, long: 3640, meets: [['bolts', 1825], ['rolls', 2209], ['givesUp', 2755], ['canceled', 3288]],
  keys: () => (s) => finaleHands(s, 'good'),
}
/** Where he stands on it, evened out: he goes round it when it rolls, and this does not. */
const foot = (k: Track): Float64Array => (feet.has(k) ? feet : feet.set(k, even(k.foot, 9, 3))).get(k)!
const feet = new WeakMap<Track, Float64Array>()
/** Along with him over the island, `ahead` of him, to his right and above him, metres; on what he rides one sees him jolt. */
const with_ = (ahead: number, right: number, up: number, tall: number, fills: number) => (t: number, k: Track) => {
  const at = off(him(k, t), wayOf(k, t), ahead, right, up)
  return eye(at, add(him(k, t, 0.5), [0, 0.2, 0]), lensFor(tall, Math.hypot(ahead, right, up), fills))
}

/** Behind him, as he flies back over the mountain; it falls behind and rises, until all of the island is in it. */
export const home: Take['eye'] = (t, k, shape) => {
  const h = him(k, t), u = ease(t, -20, 125), ahead: V3 = [0.73, 0, 0.68]
  return eye(off(h, ahead, mix(-17, -25, u), mix(7, 9, u), mix(6.5, 13, u)), off(h, ahead, mix(14, 20, u), mix(-6, -4, u), mix(-4, -7, u)), upright(shape) ? 1 : 0.88)
}

/** A mouse moves the pointer. */
export const pointer: Directed = {
  name: 'pointer',
  runs: { opens: { ...top, long: 300, meets: [['lastWindow', 52]] }, top },
  takes: [
    // As high as the sky, and he before it.
    { run: 'opens', from: 62, to: 150, eye: (_t, _k, shape) => (upright(shape) ? eye([10, 76, -70], [13.6, 96, -3], 1.2) : eye([1, 74.4, -42], [12.4, 94, -3], 1.08)) },
    // It has stuck itself into the frame, and he is on it before it knows.
    { run: 'top', from: 1748, to: 1842, eye: (_t, _k, shape) => (upright(shape) ? eye([85, 140, -20], [74.4, 136.4, -2], 0.86) : eye([86, 139.4, -17], [74, 135.6, -2], 0.8)) },
    { run: 'top', from: 1888, to: 1934, eye: (t, k, shape) => { const h = him(k, t); return eye([h[0] - 9, h[1] + 13, h[2] + 7], [h[0], h[1] - 1, h[2] + 0.5], upright(shape) ? 1.12 : 0.95) } },
    // Once round.
    { run: 'top', from: 2203, to: 2277, eye: (t, k, shape) => {
      // Straight before its tip, as high as its back: so he goes round it, and never behind it.
      const o = at3(foot(k), t), way = wayOf(k, t)
      return eye(off(o, way, 15, -1.5, 0.8), off(o, way, 0, 0, 0.3), upright(shape) ? 0.86 : 0.74)
    } },
    { run: 'top', from: 2492, to: 2538, eye: with_(-13, 6, 6, 9, 0.6) },
    // It gives up.
    { run: 'top', from: 2752, to: 2798, eye: (_t, _k, shape) => eye([64, 93, -52], [55, 95.6, -24.5], upright(shape) ? 0.66 : 0.56) },
    // One turn to the left.
    { run: 'top', from: 2897, to: 2992, eye: (_t, _k, shape) => eye([57, 99, -52], [57, 96, -24.5], upright(shape) ? 0.72 : 0.6) },
    // It. Us.
    { run: 'top', from: 3034, to: 3134, eye: (_t, _k, shape) => eye([61, 97.8, -34.6], [61, 98, -24.5], upright(shape) ? 0.72 : 0.68) },
    { run: 'top', from: 3228, to: 3300, eye: (t, k, shape) => { const h = him(k, t); return upright(shape) ? eye([42, 91, -66], [h[0] - 1, 88, -12], 0.66) : eye([44, 90, -62], [36, 87.4, -10], 0.6) } },
    { run: 'top', from: 3300, to: 3352, eye: (_t, _k, shape) => (upright(shape) ? eye([38, 97, -118], [17, 101, -3], 1.05) : eye([40, 96, -92], [20, 99, -3], 0.95)) },
    // And the colours run back: from the mountain, and to the sea.
    { run: 'top', from: 3352, to: 3412, eye: (t, k, shape) => {
      const h = him(k, t)
      return eye([h[0] + 7, h[1] + 7, h[2] - 17], [h[0] - 4, h[1] - 8, h[2] + 14], upright(shape) ? 0.98 : 0.86)
    } },
    { run: 'top', from: 3492, to: 3592, eye: home },
  ],
}
