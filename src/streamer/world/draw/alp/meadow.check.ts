// What the meadow takes of our own time, in Node, with a card that does nothing: node node_modules/tsx/dist/cli.mjs src/streamer/world/draw/alp/meadow.check.ts [level]
// He rides the round for forty seconds at ten metres a second, sixty pictures a second, and looks where he goes. For each quality: milliseconds of a picture in which it is looked at anew what grows in it, how many of those there are in a second, and the triangles; and those once more all the way round, every eight metres, and where they are the most.
import { alp } from '../../alp/map'
import { buildNow } from '../../land/build'
import { heightAt } from '../../solid'
import type { State, V3 } from '../../types'
import type { Cover } from '../cover'
import { viewOf } from '../eye'
import type { GL } from '../gpu'
import { meadow } from './meadow'

const w = buildNow(alp), way = w.ways.round!.points
const card = new Proxy({}, { get: (_, k) => (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? 1 : () => ({})) }) as unknown as GL
const cover = { depth: null, at: [0, 0, 35, 0] } as unknown as Cover
const far = [0]
way.forEach((p, i) => { if (i) far.push(far[i - 1]! + Math.hypot(p[0] - way[i - 1]![0], p[2] - way[i - 1]![2])) })
const along = (s: number): V3 => {
  const i = Math.max(1, far.findIndex((v) => v >= s)), u = (s - far[i - 1]!) / (far[i]! - far[i - 1]! || 1), [a, b] = [way[i - 1]!, way[i]!], [x, z] = [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u]
  return [x, heightAt(w.land, x, z), z]
}
for (const level of process.argv[2] ? [Number(process.argv[2])] : [0, 1, 2, 3]) {
  const it = meadow(card), s = { cast: {}, tick: 0, ride: { at: along(6), air: 0 } } as unknown as State
  const load = performance.now()
  it.follow(w, s)
  const loaded = performance.now() - load, took: number[] = [], many: number[] = []
  for (let i = 0; i < 60 * 40; i++) {
    const [a, b] = [along((i / 6) % 600), along(((i / 6) % 600) + 6)]
    const view = viewOf({ at: [a[0], a[1] + 1.6, a[2]], aim: [b[0], b[1] + 2.4, b[2]], up: [0, 1, 0], wide: 0.95 } as never, 16 / 9), cost = { triangles: 0, calls: 0 }
    const t = performance.now()
    it.shade(w, () => {}, view, [0.7, 0.3, 0.6], level, cover, cost, false)
    it.draw(w, () => {}, view, level, cover, cost, () => {})
    took.push(performance.now() - t)
    many.push(cost.triangles)
  }
  // All of it, with everything sown that is in the picture.
  const round: { at: number; n: number }[] = []
  for (let at = 0; at < far.at(-1)! - 7; at += 8) {
    const [a, b] = [along(at), along(at + 6)], cost = { triangles: 0, calls: 0 }
    const view = viewOf({ at: [a[0], a[1] + 1.6, a[2]], aim: [b[0], b[1] + 2.4, b[2]], up: [0, 1, 0], wide: 0.95 } as never, 16 / 9)
    it.shade(w, () => {}, view, [0.7, 0.3, 0.6], level, cover, cost, true)
    it.draw(w, () => {}, view, level, cover, cost, () => {})
    round.push({ at, n: cost.triangles })
  }
  const worst = round.reduce((a, b) => (b.n > a.n ? b : a))
  const sorted = [...took].sort((a, b) => a - b), at = (u: number): string => sorted[Math.floor((sorted.length - 1) * u)]!.toFixed(2)
  console.log(`quality ${level}: made in ${loaded.toFixed(0)} ms; a picture half of them ${at(0.5)} ms, 9 of 10 ${at(0.9)}, 99 of 100 ${at(0.99)}, the longest ${at(1)}, over 3 ms ${took.filter((v) => v > 3).length} of ${took.length}; triangles ${Math.round(Math.min(...many) / 1000)}k to ${Math.round(Math.max(...many) / 1000)}k, mean ${Math.round(many.reduce((a, b) => a + b) / many.length / 1000)}k; round the alp mean ${Math.round(round.reduce((a, b) => a + b.n, 0) / round.length / 1000)}k, most ${Math.round(worst.n / 1000)}k at ${worst.at} m`)
}
