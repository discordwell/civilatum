// Loading Streamer Mode must never boot Civilatum (SPEC 9): Civilatum's store, its audio engine, its shell and its
// screens start its game the moment they are imported. This follows every import from src/streamer, through any
// shared module it reaches, and fails with the chain that leads to one of them.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const STREAMER = join(SRC, 'streamer')

/** Modules that start Civilatum when imported, as paths under src/. */
const BANNED: [RegExp, string][] = [
  [/^ui\/store\.ts$/, "Civilatum's store builds its game on import"],
  [/^ui\/audio\/index\.ts$/, "Civilatum's audio engine reads its store"],
  [/^ui\/shell\//, "Civilatum's shell"],
  [/^ui\/screens\//, "Civilatum's screens"],
  [/^sim\/core\.ts$/, "Civilatum's whole sim"],
]

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : []
  })
}

/** The modules a file loads at run time: type-only imports and exports load nothing. */
function importsOf(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const out: string[] = []
  for (const m of text.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^'";]*?\bfrom\s+'([^']+)'/gm)) out.push(m[1]!)
  for (const m of text.matchAll(/^\s*import\s+'([^']+)'/gm)) out.push(m[1]!)
  for (const m of text.matchAll(/\bimport\(\s*'([^']+)'\s*\)/g)) out.push(m[1]!)
  return out.filter((x) => x.startsWith('.'))
}

function resolveFrom(file: string, spec: string): string | null {
  const base = resolve(dirname(file), spec)
  for (const p of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')])
    if (existsSync(p) && statSync(p).isFile() && /\.tsx?$/.test(p)) return p
  return null
}

it('reaches none of the modules that start Civilatum', () => {
  const from = new Map<string, string | null>()
  const queue = sources(STREAMER)
  for (const f of queue) from.set(f, null)
  const problems: string[] = []
  while (queue.length > 0) {
    const file = queue.shift()!
    for (const spec of importsOf(file)) {
      const target = resolveFrom(file, spec)
      if (!target || from.has(target)) continue
      from.set(target, file)
      const rel = relative(SRC, target)
      const ban = BANNED.find(([re]) => re.test(rel))
      if (ban) {
        const chain: string[] = []
        for (let at: string | null = target; at; at = from.get(at) ?? null) chain.unshift(relative(SRC, at))
        problems.push(`${chain.join(' -> ')}: ${ban[1]}`)
        continue
      }
      queue.push(target)
    }
  }
  expect(problems).toEqual([])
})
