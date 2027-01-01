// tsx src/streamer/world/land/steps.check.ts <map>: one building of a map, in a process that has never built one, as JSON for scripts/lean.mjs: milliseconds in all, by part, and its longest steps.
import { MAPS } from '../maps'
import { buildWorld } from './build'

const work = buildWorld(MAPS[process.argv[2] ?? 'alp']!), steps: { ms: number; at: string }[] = [], parts = new Map<string, number>()
for (;;) {
  const from = performance.now(), { done, value } = work.next(), ms = performance.now() - from
  const at = done ? 'the end' : value as string
  steps.push({ ms, at })
  parts.set(at, (parts.get(at) ?? 0) + ms)
  if (done) break
}
const round = (v: number): number => Math.round(v * 10) / 10
console.log(JSON.stringify({ ms: Math.round(steps.reduce((n, s) => n + s.ms, 0)), steps: steps.length, over: steps.filter((s) => s.ms > 8).length,
  longest: steps.sort((a, b) => b.ms - a.ms).slice(0, 25).map(({ ms, at }) => ({ ms: round(ms), at })), parts: [...parts].sort((a, b) => b[1] - a[1]).map(([at, ms]) => [at, Math.round(ms)]) }))
