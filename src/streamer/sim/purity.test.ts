// The sim stays pure: a save must replay, a bot must play it headless, and Streamer Mode must never boot Civilatum.
// This checks every sim source file, so a later system that breaks the rule fails here with the line to fix.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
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
 * A side game's pure engine (SPEC 9: Gacha Gamblor's drops are decided by its engine when the sim spends the money)
 * counts as sim code, and so does written content the rules read (a mail's effects, chat's lines): the sim may import
 * a .ts module of src/streamer/<folder>/, and this test holds it to the same rules.
 */
const SIDE_GAME = /^streamer\/(?!sim\/|ui\/)[\w-]+\/[\w./-]+\.ts$/
const BANNED: [RegExp, string][] = [
  [/\bMath\.random\b/, 'Math.random: use the run dice in sim/rng.ts'],
  [/\bDate\b|\bperformance\b/, 'wall-clock time: use clock.sec'],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\b/, 'a timer: the UI calls step()'],
  [/(?<![.\w])(document|window|localStorage|navigator)\s*\./, 'the browser: the UI turns it into actions'],
]

it('imports nothing outside the sim but Civilatum dice, and touches no clock, dice or device of its own', () => {
  const problems: string[] = []
  const queue = sources(SIM)
  const seen = new Set(queue)
  for (let i = 0; i < queue.length; i++) {
    const file = queue[i]!
    const text = readFileSync(file, 'utf8')
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'|`[^`]*`/g, "''")
    const name = relative(SIM, file)
    // The module's own imports, as TypeScript reads them: a comment or a string that says "from './x'" is not one, and a type
    // is gone before anything runs.
    const runs = text.replace(/^import type [^'"]*from '[^']+'/gm, '')
    for (const { fileName: spec } of ts.preProcessFile(runs, true, true).importedFiles) {
      if (!spec.startsWith('.')) {
        problems.push(`${name}: imports package ${spec}`)
        continue
      }
      const base = resolve(dirname(file), spec)
      const target = spec.endsWith('.ts') ? base : existsSync(`${base}.ts`) ? `${base}.ts` : join(base, 'index.ts')
      const inSim = !relative(SIM, target).startsWith('..')
      const outside = relative(SRC, target)
      if (inSim || ALLOWED_OUTSIDE.has(outside)) continue
      if (SIDE_GAME.test(outside) && existsSync(target)) {
        if (!seen.has(target)) queue.push(target)
        seen.add(target)
      } else problems.push(`${name}: imports ${spec}`)
    }
    for (const [ban, why] of BANNED) if (ban.test(code)) problems.push(`${name}: ${why}`)
  }
  expect(problems).toEqual([])
})
