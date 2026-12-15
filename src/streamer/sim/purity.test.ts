// The sim stays pure: a save must replay, a bot must play it headless, and Streamer Mode must never boot Civilatum.
// This checks every sim source file, so a later system that breaks the rule fails here with the line to fix.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const SIM = dirname(fileURLToPath(import.meta.url))
const SRC = resolve(SIM, '../..')

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : []
  })
}

/**
 * Civilatum modules the sim may use: its dice, its state's type for their signatures, and its typing rules (pure, no
 * imports). Nothing else of it.
 */
const ALLOWED_OUTSIDE = new Set(['sim/rng.ts', 'sim/types.ts', 'ui/typing/model.ts'])
/**
 * Streamer Mode's own pure modules outside the sim (SPEC 9): the side games' engines, whose reports the sim reads, and
 * the written content. Their views (.tsx, render/) stay out.
 */
const ALLOWED_DIRS = ['streamer/builds/', 'streamer/content/']
const allowedOutside = (rel: string): boolean =>
  ALLOWED_OUTSIDE.has(rel) ||
  (ALLOWED_DIRS.some((d) => rel.startsWith(d)) && rel.endsWith('.ts') && !rel.includes('/render/'))
const BANNED: [RegExp, string][] = [
  [/\bMath\.random\b/, 'Math.random: use the run dice in sim/rng.ts'],
  [/\bDate\b|\bperformance\b/, 'wall-clock time: use clock.sec'],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\b/, 'a timer: the UI calls step()'],
  [/(?<![.\w])(document|window|localStorage|navigator)\s*\./, 'the browser: the UI turns it into actions'],
]

it('imports nothing outside the sim but Civilatum dice, and touches no clock, dice or device of its own', () => {
  const problems: string[] = []
  for (const file of sources(SIM)) {
    const text = readFileSync(file, 'utf8')
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'|`[^`]*`/g, "''")
    const name = relative(SIM, file)
    for (const m of text.matchAll(/from '([^']+)'|import\('([^']+)'\)/g)) {
      const spec = m[1] ?? m[2]!
      if (!spec.startsWith('.')) {
        problems.push(`${name}: imports package ${spec}`)
        continue
      }
      const base = resolve(dirname(file), spec)
      const target = spec.endsWith('.ts') ? base : existsSync(`${base}.ts`) ? `${base}.ts` : join(base, 'index.ts')
      const inSim = !relative(SIM, target).startsWith('..')
      if (!inSim && !allowedOutside(relative(SRC, target))) problems.push(`${name}: imports ${spec}`)
    }
    for (const [ban, why] of BANNED) if (ban.test(code)) problems.push(`${name}: ${why}`)
  }
  expect(problems).toEqual([])
})
