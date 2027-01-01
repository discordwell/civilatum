// tsx src/streamer/world/alp/onward.check.ts [w|turns|bells|all] [minutes] [anywhere] [v] [of=<part of a place's name>]
// Does he always get on? Three who know nothing ride the alp: one holds W and nothing else, one holds W and turns now and then as a beginner does, one rides at the next bell he sees. From twelve places each, or, with `anywhere`, from forty-eight points of the land that nobody has chosen.
// It counts, while W is held and nobody else has him in hand: the seconds in which he makes no way, the longest of them, turns of more than a right angle that nobody asked for, and how often he rides back along his own track; then falls, and how often he went over the edge. For the one with the bells: how many, and the time from one to the next. `v` says where.
// `TRACE=hens.view:215:225` says twice a second what goes on there then.
// It rides in as many processes as the machine has room for, and takes half a minute.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import { roadAt } from '../ride/pull'
import { wrap } from '../ride/tuning'
import { heightAt } from '../solid'
import type { Input, Spot, State, V3, Wheel, World } from '../types'
import { game, type Rules } from '../games/alp'
import { bellsOf, GREAT, middleOf } from './bells'
import { edge } from './height'

const trace = process.env.TRACE?.split(':')
const HANDS = ['w', 'turns', 'bells'] as const
type Hand = (typeof HANDS)[number]
const PLACES = ['start', 'yard.view', 'garden.view', 'hens.view', 'edge.view', 'brook.view', 'tree.view', 'wood.view', 'meadow.view', 'rocks.view', 'hut.view', 'hens.gate'] as const

interface Ridden { hand: Hand; from: string; held: number; still: number; longest: number; turned: number; back: number; falls: number; over: number; lost: number; metres: number; bells: number[]; tells: string[] }

const dice = (seed: number): (() => number) => { let n = (seed * 62071 + 11) >>> 0; return () => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296 }
/** Points nobody has chosen, and some way to look. */
function anywhere(w: World, n: number): Spot[] {
  const d = dice(7), all: Spot[] = []
  while (all.length < n) {
    const x = (d() - 0.5) * 620, z = (d() - 0.5) * 680, yaw = d() * Math.PI * 2, y = heightAt(w.land, x, z), g = w.solid.under(x, y + 3, z)
    if (z > -318 && Number.isFinite(y) && edge(x, z) > 12 && g && Math.abs(g.y - y) < 0.3 && !w.solid.touch([x, g.y + 1.2, z], 1.1).length) all.push({ at: [x, g.y, z], yaw })
  }
  return all
}

/** The nearest bell he sees from up there on his wheel, that he has not rung and has not given up. */
function seen(w: World, s: State, r: Rules, not: ReadonlySet<string>): { id: string; at: V3 } | null {
  const eye: V3 = [s.ride.at[0], s.ride.at[1] + 3.4, s.ride.at[2]]
  let [best, near]: [{ id: string; at: V3 } | null, number] = [null, 260]
  for (const { bell: b } of bellsOf(w)) {
    if (b.id === GREAT || r.bells.includes(b.id) || not.has(b.id)) continue
    const at = middleOf(s, b), d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]), u = Math.max(0, 1 - 3 / d)
    if (d < near && !w.solid.ray(eye, [eye[0] + (at[0] - eye[0]) * u, eye[1] + (at[1] - eye[1]) * u, eye[2] + (at[2] - eye[2]) * u])) [best, near] = [{ id: b.id, at }, d]
  }
  return best
}

function ride(w: World, hand: Hand, from: string, at: Spot, minutes: number, seed: number): Ridden {
  const s = create(w, { seed, ride: 'wheel', at }), r = (s.game = game.begin(s, w, 0)) as Rules, roll = dice(seed + 100)
  const out: Ridden = { hand, from, held: 0, still: 0, longest: 0, turned: 0, back: 0, falls: 0, over: 0, lost: 0, metres: 0, bells: [], tells: [] }
  const tells = (what: string): void => { out.tells.push(`${(s.tick / 60).toFixed(1)}s ${what} at ${s.ride.at.map(Math.round)}`) }
  let [turnsTill, lean, next]: number[] = [0, 0, 180]
  let want: { id: string; at: V3 } | null = null, about = '', since = 0
  const not = new Set<string>()
  // Whoever gets nowhere tries it a little beside there: to one side, and next time to the other.
  let [aside, asideTill, tried]: number[] = [1, 0, 0]
  let rests = { at: s.ride.at, tick: 0 }, last = s.ride.at, asked = -1e9, turnTold = -1e9, backTold = -1e9, wasOver = false
  const yaws: { yaw: number; free: boolean }[] = [], track: { at: V3; yaw: number; tick: number }[] = []
  for (let t = 0; t < minutes * 3600; t++) {
    let i: Input = { drive: 1, lean: 0 }
    if (hand === 'turns') {
      if (t > next) [lean, turnsTill, next] = [roll() < 0.5 ? -1 : 1, t + 12 + roll() * 42, t + 180 + roll() * 300]
      if (t < turnsTill) i = { drive: 1, lean }
    } else if (hand === 'bells' && !s.held && !s.fall && !s.rail) {
      if (t % 20 === 0) {
        want = seen(w, s, r, not)
        if (want && want.id !== about) [about, since] = [want.id, t]
        // A minute and a half at one bell, and he goes elsewhere; later he may see it again.
        if (want && t - since > 60 * 90) { not.add(want.id); if (not.size > 3) not.delete([...not][0]!); want = null }
      }
      // A bird that lands before him and flies ahead of him he goes after.
      const daw = s.cast.jackdaw as { does: string; at: V3 } | undefined
      if (daw && /comes|waits|leads/.test(daw.does) && Math.hypot(daw.at[0] - s.ride.at[0], daw.at[2] - s.ride.at[2]) < 34) want = { id: about, at: daw.at }
      if (t - tried > 150 && s.tick - rests.tick > 150) [aside, asideTill, tried] = [-aside, t + 50 + roll() * 40, t + 200]
      if (t < asideTill + 120 && asideTill) i = { drive: 1, lean: t < asideTill ? aside : 0 }
      else if (want) { const a = wrap(Math.atan2(s.ride.at[2] - want.at[2], want.at[0] - s.ride.at[0]) - s.ride.yaw), flat = Math.hypot(want.at[0] - s.ride.at[0], want.at[2] - s.ride.at[2]); if (Math.abs(a) > 0.22 && flat > 2) i = { drive: Math.abs(a) > 1.4 && s.ride.v > 5 ? 0 : 1, lean: a > 0 ? -0.8 : 0.8 } }
    }
    const woke = !r.first, k = game.input!(r, s, w, i)
    step(w, s, k)
    game.step(r, s, w, k)
    if (trace && from === trace[0] && t % 30 === 0 && t / 60 >= Number(trace[1]) && t / 60 <= Number(trace[2])) { const d = s.cast.jackdaw as { does: string; at: V3; peace?: number }, g = r.guide; console.error((t / 60).toFixed(1), s.ride.at.map(Math.round).join(), 'yaw', s.ride.yaw.toFixed(1), 'v', s.ride.v.toFixed(1), JSON.stringify(i), 'to', about, want?.at.map(Math.round).join(), (s.ride as Wheel).gets?.is ?? '', s.fall ? 'fall' : '', 'she', d.does, d.at.map(Math.round).join(), 'peace', Math.max(0, Math.round(((d.peace ?? 0) - t) / 60)), g ? `${g.id} ${Math.round(g.left)}: ${g.way.slice(0, 7).map((p) => `${Math.round(p[0])},${Math.round(p[2])}`).join(' ')}` : '-') }
    if (s.fall?.tick === s.tick) out.falls++
    if (s.lost === s.tick) { out.lost++; tells('set back') }
    const isOver = s.held === 'jackdaw'
    if (isOver && !wasOver) { out.over++; tells(`over the edge, last seen ${last.map(Math.round)}`) }
    wasOver = isOver
    for (const m of s.moments) if (m.tick === s.tick && m.kind === 'bell' && r.struck?.tick === s.tick && r.struck.first) { out.bells.push(s.tick); tells(`bell ${m.what}`); not.clear() }
    if (i.lean) asked = t
    // Somebody else has him, or he lies there; or the game looks at something and takes the keys: none of it is his.
    const taken = !!s.fall || !!s.held || !!s.hang || !!r.struck?.held || r.first?.is === 'sleeps' || (woke && !((k.drive ?? 0) > 0))
    const a = s.ride.at
    if (taken) { rests = { at: a, tick: s.tick }; yaws.length = track.length = 0; last = a; continue }
    out.held += 1 / 60
    out.metres += Math.min(1, Math.hypot(a[0] - last[0], a[2] - last[2]))
    last = a
    if (Math.hypot(a[0] - rests.at[0], a[1] - rests.at[1], a[2] - rests.at[2]) > 1.2) {
      const long = (s.tick - rests.tick) / 60
      if (long > 2) { out.still += long; out.longest = Math.max(out.longest, long); tells(`${long.toFixed(1)} s no way made, from ${rests.at.map(Math.round)}`) }
      rests = { at: a, tick: s.tick }
    }
    // A road, a narrow way and a rail turn him, and are meant to.
    const free = !s.rail && !roadAt(w, s.ride as never)
    yaws.push({ yaw: s.ride.yaw, free })
    if (yaws.length > 180) yaws.shift()
    if (t - asked > 90 && t - turnTold > 180 && free) {
      let all = true, n = 0
      for (let j = yaws.length - 1; j >= 0 && j > yaws.length - Math.min(180, t - asked - 60) && all; j--) { all = yaws[j]!.free; if (all && Math.abs(wrap(s.ride.yaw - yaws[j]!.yaw)) > 1.75) n++ }
      if (n) { out.turned++; turnTold = t; tells('turned round') }
    }
    if (t % 15 === 0) {
      track.push({ at: a, yaw: s.ride.yaw, tick: t })
      if (track.length > 48) track.shift()
      if (free && t - backTold > 360 && t - asked > 480 && Math.abs(s.ride.v) > 1 && track.some((p) => t - p.tick > 120 && Math.hypot(p.at[0] - a[0], p.at[2] - a[2]) < 2.5 && Math.abs(wrap(p.yaw - s.ride.yaw)) > 2.1)) { out.back++; backTold = t; tells('rides back') }
    }
  }
  const long = (s.tick - rests.tick) / 60
  if (long > 2) { out.still += long; out.longest = Math.max(out.longest, long); tells(`${long.toFixed(1)} s no way made, to the end, from ${rests.at.map(Math.round)}`) }
  return out
}

// ---- who rides what, and the table

const [which = 'all', minutes = which === 'bells' ? '10' : '5', ...more] = process.argv.slice(2), v = more.includes('v'), wild = more.includes('anywhere'), shard = process.env.SHARD?.split('/').map(Number)
if (shard) {
  const w = buildNow(game.map), from: (readonly [string, Spot])[] = wild ? anywhere(w, 48).map((p, i) => [`${i} (${Math.round(p.at[0])}, ${Math.round(p.at[2])})`, p] as const) : PLACES.map((id) => [id, w.spots[id]!] as const)
  const of_ = more.find((m) => m.startsWith('of='))?.slice(3) ?? ''
  let n = 0
  for (const hand of HANDS) if (which === 'all' || which === hand) for (const [id, at] of from) if (n++ % shard[1]! === shard[0] && id.includes(of_)) process.stdout.write(JSON.stringify(ride(w, hand, id, at, Number(minutes), n)) + '\n')
} else {
  const many = Math.max(1, Math.min(8, availableParallelism() - 1)), all: Ridden[] = []
  await Promise.all(Array.from({ length: many }, (_, i) => new Promise<void>((done) => {
    const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, SHARD: `${i}/${many}` }, stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => (text += d))
    p.on('close', () => { all.push(...text.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Ridden)); done() })
  })))
  const n = (x: number, d = 0): string => x.toFixed(d).padStart(6), order = (r: Ridden): string => r.from
  for (const hand of HANDS) {
    const mine = all.filter((r) => r.hand === hand)
    if (!mine.length) continue
    const gaps = mine.flatMap((r) => r.bells.map((b, i) => (b - (r.bells[i - 1] ?? 0)) / 60)), sum = (f: (r: Ridden) => number): number => mine.reduce((a, r) => a + f(r), 0)
    const row = (id: string, of: readonly Ridden[]): string => { const s = (f: (r: Ridden) => number): number => of.reduce((a, r) => a + f(r), 0); return `${id.padEnd(18)}${n(s((r) => r.held))}${n(s((r) => r.still), 1)}${n(Math.max(...of.map((r) => r.longest)), 1)}${n(s((r) => r.turned))}${n(s((r) => r.back))}${n(s((r) => r.falls))}${n(s((r) => r.over))}${n(s((r) => r.lost))}${n(s((r) => r.metres))}${n(s((r) => r.bells.length))}` }
    console.log(`\n${hand}, ${minutes} min from each`.padEnd(19) + ['W held', 'still', 'most', 'turns', 'back', 'falls', 'over', 'lost', 'metres', 'bells'].map((h) => h.padStart(6)).join(' ').replace(/ (?= )/g, ''))
    if (!wild) for (const r of mine.sort((a, b) => order(a) < order(b) ? -1 : 1)) console.log(row(r.from, [r]))
    console.log(row('all', mine) + (hand === 'bells' ? `   from one bell to the next ${(sum((r) => r.held) / Math.max(1, gaps.length)).toFixed(0)} s of riding, median ${gaps.sort((a, b) => a - b)[gaps.length >> 1]?.toFixed(0)} s` : ''))
    if (v) for (const r of mine) for (const t of r.tells) console.log(`  ${r.from}: ${t}`)
  }
}
