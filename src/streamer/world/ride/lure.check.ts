// tsx src/streamer/world/ride/lure.check.ts [road]: who turns the wheel (lure.ts). `road`: as it was before, the road alone.
//   away   he rolls along a road, holds a key to the side for so many ticks and then only W: how often has he left it five seconds later?
//   stays  he only holds W, or taps a key now and then to stay in the middle: how often is he off it after ten seconds?
//   there  he is pointed at something from 24 m, so many degrees beside it, and only holds W: how often does he get it?
import { buildNow } from '../land/build'
import { bigCheese } from '../games/bigCheese'
import { create, step } from '.'
import { hatAt } from './hats'
import { roadAt } from './pull'
import { wrap } from './tuning'
import type { Input, State, V3, Wheel } from '../types'

const old = process.argv[2] === 'road'
const w = buildNow(bigCheese.map)
const percent = (a: number, b: number): string => `${b ? Math.round((a / b) * 100) : 0}`.padStart(3)
/** He stands there on his cheese and has some speed; the island is as at the beginning. */
function at(p: V3, yaw: number, v: number, seed: number, found: string[] = []): State {
  const s = create(w, { ride: 'wheel', seed, at: { at: p, yaw }, found })
  s.game = bigCheese.begin(s, w, 0)
  s.saves = 99
  if (old) s.led = 'road'
  ;(s.ride as Wheel).v = v
  return s
}
const goes = (s: State, ticks: number, keys: (i: number) => Input, till: (s: State) => boolean = () => false): boolean => {
  for (let i = 0; i < ticks; i++) {
    step(w, s, keys(i))
    if (till(s)) return true
  }
  return false
}

// Places on roads that lie on open ground, every 40 m, with room on both sides.
const roads = [...(w.map.roads ?? []), ...w.map.places.flatMap((p) => p.roads ?? [])]
const spots: { at: V3; yaw: number; id: string }[] = []
for (const { id } of roads) {
  const p = w.ways[id]?.points ?? []
  let next = 20, far = 0
  for (let i = 1; i < p.length; i++) {
    far += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![2] - p[i - 1]![2])
    if (far < next) continue
    next += 40
    const yaw = Math.atan2(p[i - 1]![2] - p[i]![2], p[i]![0] - p[i - 1]![0]), g = w.solid.under(p[i]![0], p[i]![1] + 1.5, p[i]![2])
    if (!g || Math.abs(g.y - p[i]![1]) > 0.6) continue
    const level = [-14, 14].every((k) => { const [x, z] = [p[i]![0] + Math.sin(yaw) * k, p[i]![2] + Math.cos(yaw) * k], h = w.solid.under(x, g.y + 3, z); return h && Math.abs(h.y - g.y) < 1.6 && h.y > 0.8 })
    if (level) spots.push({ at: [p[i]![0], g.y, p[i]![2]], yaw, id })
  }
}
const isOff = (s: State): boolean => !roadAt(w, s.ride as Wheel)
console.log(`${old ? 'the road alone' : 'lure.ts'}: ${spots.length} places on ${new Set(spots.map((s) => s.id)).size} roads`)
for (const held of [8, 15, 25, 45]) {
  let [off, all, turned] = [0, 0, 0]
  for (const [i, p] of spots.entries()) {
    const s = at(p.at, p.yaw, 8, i), side = i % 2 ? 1 : -1
    goes(s, 60, () => ({ drive: 1 }))
    if (s.fall || isOff(s)) continue
    const yaw = (s.ride as Wheel).yaw
    goes(s, held, () => ({ drive: 1, lean: side }))
    goes(s, 20, () => ({ drive: 1 }))
    turned += Math.abs(wrap((s.ride as Wheel).yaw - yaw))
    const left = goes(s, 280, () => ({ drive: 1 }), isOff)
    all++
    if (left) off++
  }
  console.log(`away   ${String(held).padStart(2)} ticks of a key (${((turned / all) * 57.3).toFixed(0)} degrees): ${percent(off, all)} % have left the road five seconds later, of ${all}`)
}
for (const how of ['only W', 'taps']) {
  let [off, all, secs] = [0, 0, 0]
  for (const [i, p] of spots.entries()) {
    const s = at(p.at, p.yaw, 8, i)
    let out = 0
    goes(s, 600, (t) => {
      const on = roadAt(w, s.ride as Wheel)
      if (!on) out++
      // As somebody does who looks up every second: where the road goes off to one side, a short key to that side.
      return { drive: 1, lean: how === 'taps' && on && t % 60 < 9 && Math.abs(on.to) > 0.12 ? -Math.sign(on.to) : 0 }
    })
    all++
    if (out > 120) off++
    secs += out / 60
  }
  console.log(`stays  ${how.padEnd(6)}: ${percent(off, all)} % were off it for more than two of ten seconds, ${(secs / all).toFixed(1)} s on average, of ${all}`)
}
const things: { id: string; now(s: State): V3 | null; has(s: State): boolean; hat?: string }[] = [
  ...w.hats.filter((h) => !h.given && !h.climb).map((h) => ({ id: `hat ${h.hat}`, now: (s: State) => hatAt(w, s, h), has: (s: State) => s.found.includes(h.hat), hat: h.hat })),
  ...w.actors.filter((a) => a.id.startsWith('gift-')).map((a) => ({ id: a.id, now: () => a.at as V3, has: (s: State) => !!s.gifts?.shoved || !!s.gifts?.in })),
  ...w.actors.filter((a) => 'lift' in a).map((a) => ({ id: `lift ${a.id}`, now: (s: State) => (s.cast[a.id] as { at?: V3 } | undefined)?.at ?? null, has: (s: State) => s.rider !== null })),
  ...w.rails.filter((r) => r.kind !== 'lift').map((r) => ({ id: `rail ${r.id}`, now: () => r.points[0]!, has: (s: State) => s.rail?.id === r.id })),
]
for (const beside of [0, 10, 20, 28]) {
  let [got, all] = [0, 0]
  const missed: Record<string, number> = {}
  for (const [i, t] of things.entries()) {
    const first = at([0, 0, 0], 0, 0, i)
    step(w, first, {})
    const o = t.now(first)
    if (!o || o[1] < -100) continue
    // From where there is open ground 24 m away: eight ways, the first three that are.
    let tried = 0
    for (let k = 0; k < 8 && tried < 3; k++) {
      const a = (k * 3 * Math.PI) / 4 + i, x = o[0] - Math.cos(a) * 24, z = o[2] + Math.sin(a) * 24, g = w.solid.under(x, o[1] + 3, z)
      if (!g || Math.abs(g.y - o[1]) > 2.5 || w.solid.ray([x, g.y + 1.1, z], [o[0], o[1] + 1.1, o[2]])) continue
      if (t.id.startsWith('rail')) {
        const r = w.rails.find((q) => `rail ${q.id}` === t.id)!, way = Math.atan2(r.points[0]![2] - r.points[1]![2], r.points[1]![0] - r.points[0]![0])
        if (Math.abs(wrap(way - a)) > 0.7) continue
      }
      tried++
      all++
      const s = at([x, g.y, z], a + ((k % 2 ? 1 : -1) * beside) / 57.3, 6, i)
      // He has just been turned that way.
      ;(s.ride as Wheel).meant = 0
      if (goes(s, 330, () => ({ drive: 1 }), t.has)) got++
      else { const [x, , z] = (s.ride as Wheel).at, p = t.now(s) ?? o, why = `${t.id}${s.fall ? ' fell' : ''}${s.held ? ` held by ${s.held}` : ''}${(s.ride as Wheel).wet > 0.3 ? ' wet' : ''}${Math.hypot(x - p[0], z - p[2]) > 12 ? '' : ` ${Math.hypot(x - p[0], z - p[2]).toFixed(0)} m from it`}`; missed[why] = (missed[why] ?? 0) + 1 }
    }
  }
  console.log(`there  ${String(beside).padStart(2)} degrees beside it: ${percent(got, all)} % get it, of ${all}${process.argv.includes('v') ? `; not: ${Object.entries(missed).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}` : ''}`)
}
