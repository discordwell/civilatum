// The sim stays pure: a save must replay, a bot must play it headless, and Streamer Mode must never boot Civilatum.
// This checks every sim source file, so a later system that breaks the rule fails here with the line to fix.
import { readFileSync, readdirSync, statSync } from 'node:fs'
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

/** Civilatum modules the sim may use: its dice, and its state's type for their signatures. Nothing else of it. */
const ALLOWED_OUTSIDE = new Set(['sim/rng.ts', 'sim/types.ts'])
/** Streamer Mode's written content is data the rules read (a mail's effects), so the sim may import it. */
const CONTENT = join(SRC, 'streamer/content')
const BANNED: [RegExp, string][] = [
  [/\bMath\.random\b/, 'Math.random: use the run dice in sim/rng.ts'],
  [/\bDate\b|\bperformance\b/, 'wall-clock time: use clock.sec'],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\b/, 'a timer: the UI calls step()'],
  [/(?<![.\w])(document|window|localStorage|navigator)\s*\./, 'the browser: the UI turns it into actions'],
]

it('imports nothing outside the sim but Civilatum dice, and touches no clock, dice or device of its own', () => {
  const problems: string[] = []
  for (const file of [...sources(SIM), ...sources(CONTENT)]) {
    const text = readFileSync(file, 'utf8')
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'|`[^`]*`/g, "''")
    const name = relative(SIM, file)
    for (const m of text.matchAll(/from '([^']+)'|import\('([^']+)'\)/g)) {
      const spec = m[1] ?? m[2]!
      if (!spec.startsWith('.')) {
        problems.push(`${name}: imports package ${spec}`)
        continue
      }
      const target = resolve(dirname(file), spec.endsWith('.ts') ? spec : `${spec}.ts`)
      const inSim = !relative(SIM, target).startsWith('..') || !relative(CONTENT, target).startsWith('..')
      if (!inSim && !ALLOWED_OUTSIDE.has(relative(SRC, target))) problems.push(`${name}: imports ${spec}`)
    }
    for (const [ban, why] of BANNED) if (ban.test(code)) problems.push(`${name}: ${why}`)
  }
  expect(problems).toEqual([])
})
