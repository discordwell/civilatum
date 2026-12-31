// tsx src/streamer/world/isle/ends.check.ts [ride] [times]: every ride of the island to its end (ends.list.ts), so many times one after the other without a reload, and what is said in its last second and in
// the two and a half after it, nearer than 45 m. KEYS=file writes the keys down, for the page: `world.goto(at)`, then `world.run(ticks, keys)` for each. SEED=2 another run.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { fetchRivals } from '../places/runner/rival'
import { create, step } from '../ride'
import type { Input, State, World } from '../types'
import { RIDES, type Ride } from './ends.list'

const [only = '', times = '1', part] = process.argv.slice(2)
const asked = Number(process.env.SEED ?? 0), FAR = 45
const DULL = new Set(['thunk', 'rail', 'pop', 'squeak', 'floor', 'hop', 'plop'])
const mine = RIDES.filter((r) => !only || only.split(',').some((o) => r.id.startsWith(o)))
let w: World
interface Went { lines: string[]; tape: unknown }
function goes(ride: Ride): Went {
  const lines: string[] = [], seed = asked || ride.seed || 1
  const at = ride.at(w), s: State = create(w, { seed, ride: 'wheel', at })
  s.ride.v = ride.v ?? 6
  const r: Rules = bigCheese.begin(s, w, 0)
  s.game = r
  const runs: { from: number; end: number; keys: [number, string][] }[] = []
  for (let n = 0; n < Number(times); n++) {
    if (n) {
      s.fall = s.rail = s.held = null
      Object.assign(s.ride, { at: at.at, yaw: at.yaw, v: ride.v ?? 6, vy: 0, air: 0, lean: 0, leanV: 0, side: 0 })
    }
    const hand = ride.hand?.(w, seed) ?? ((): Input => ({ drive: 1 })), from = s.tick, keys: [number, string][] = [], log: { tick: number; text: string }[] = []
    let end = 0
    while (end ? s.tick < end + 150 : s.tick < from + 60 * 200) {
      const k = hand(s)
      // As a keyboard gives them, or the page could not play it again.
      const text = `${(k.drive ?? 0) > 0.3 ? 'w' : (k.drive ?? 0) < -0.3 ? 's' : ''}${(k.lean ?? 0) > 0.3 ? 'd' : (k.lean ?? 0) < -0.3 ? 'a' : ''}${k.jump ? '_' : ''}` || '-'
      if (keys.at(-1)?.[1] === text) keys.at(-1)![0]++
      else keys.push([1, text])
      const typed = { drive: text.includes('w') ? 1 : text.includes('s') ? -1 : 0, lean: text.includes('d') ? 1 : text.includes('a') ? -1 : 0, jump: text.includes('_') }
      const now = bigCheese.input!(r, s, w, typed)
      if (!bigCheese.holds!(r, s)) step(w, s, now)
      bigCheese.step(r, s, w, now)
      for (const m of s.moments) if (m.tick === s.tick && !DULL.has(m.kind) && Math.hypot(m.at[0] - s.ride.at[0], m.at[2] - s.ride.at[2]) < FAR) log.push({ tick: s.tick, text: `${m.kind}${m.what ? `:${m.what}` : ''}${m.weight > 1 ? `(${m.weight})` : ''}` })
      if (!end && ride.over(s, w)) end = s.tick
    }
    runs.push({ from, end, keys })
    if (!end) { lines.push(`${ride.id.padEnd(11)} never over: ${s.ride.at.map((v) => v.toFixed(0)).join(' ')} ${s.held ?? ''} ${s.fall?.kind ?? ''} ${log.slice(-6).map((l) => l.text).join(' ')}`); break }
    const near = log.filter((l) => l.tick >= end - 60 && l.tick <= end + 150)
    lines.push(`${ride.id.padEnd(11)} over after ${((end - from) / 60).toFixed(1)} s at ${s.ride.at.map((v) => v.toFixed(0)).join(' ')}: ${near.map((l) => `${((l.tick - end) / 60).toFixed(1)} ${l.text}`).join(', ')}`)
  }
  return { lines, tape: { at, v: ride.v ?? 6, seed, runs } }
}

// As many at once as leave this machine two places for others; each builds the island for itself, which takes three seconds.
const HELPERS = Math.max(1, Math.min(6, availableParallelism() - 2, Math.ceil(mine.length / 2)))
if (part !== undefined) {
  w = buildNow(bigCheese.map)
  await fetchRivals()
  for (const [i, ride] of mine.entries()) if (i % HELPERS === Number(part)) console.log(JSON.stringify([ride.id, goes(ride)]))
} else {
  const all: Record<string, Went> = {}
  await Promise.all(Array.from({ length: HELPERS }, (_, k) => new Promise<void>((ok, no) => {
    const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), only, times, String(k)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let said = ''
    child.stdout.on('data', (d) => void (said += d))
    child.on('close', (code) => {
      if (code) return no(new Error(`helper ${k}: ${code}`))
      for (const line of said.trim().split('\n').filter(Boolean)) { const [id, went] = JSON.parse(line) as [string, Went]; all[id] = went }
      ok()
    })
  })))
  for (const { id } of mine) for (const line of all[id]!.lines) console.log(line)
  if (process.env.KEYS) writeFileSync(process.env.KEYS, JSON.stringify(Object.fromEntries(mine.map(({ id }) => [id, all[id]!.tape]))))
}
