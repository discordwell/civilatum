// The senses' libraries load only once the player turns a sense on (SPEC 11): the game reaches voice, speech and
// camera by import() alone. This follows every static import from the game's entry and the gear section, and fails
// with the chain that reaches one of them.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const STREAMER = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const LAZY = /^senses\/(voice|speech|camera)\//

/** The modules a file loads as it loads: type-only imports and import() load nothing then. */
function staticImports(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const out: string[] = []
  for (const m of text.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^'";]*?\bfrom\s+'([^']+)'/gm)) out.push(m[1]!)
  for (const m of text.matchAll(/^\s*import\s+'([^']+)'/gm)) out.push(m[1]!)
  return out.filter((x) => x.startsWith('.'))
}

function resolveFrom(file: string, spec: string): string | null {
  const base = resolve(dirname(file), spec)
  for (const p of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')])
    if (existsSync(p) && statSync(p).isFile() && /\.tsx?$/.test(p)) return p
  return null
}

it('reaches the voice, speech and camera libraries from the game and the gear check only by import()', () => {
  const roots = ['ui/App.tsx', 'ui/bench/sections/gear/section.tsx'].map((f) => join(STREAMER, f))
  const from = new Map<string, string | null>(roots.map((r) => [r, null]))
  const queue = [...roots]
  const problems: string[] = []
  while (queue.length > 0) {
    const file = queue.shift()!
    for (const spec of staticImports(file)) {
      const target = resolveFrom(file, spec)
      if (!target || from.has(target)) continue
      from.set(target, file)
      if (LAZY.test(relative(STREAMER, target))) {
        const chain: string[] = []
        for (let at: string | null = target; at; at = from.get(at) ?? null) chain.unshift(relative(STREAMER, at))
        problems.push(chain.join(' -> '))
        continue
      }
      queue.push(target)
    }
  }
  expect(problems).toEqual([])
})
