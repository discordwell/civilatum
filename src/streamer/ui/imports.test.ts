// What an import anywhere can pull in without its author seeing it. Each test follows the imports from file to file and
// fails with the chain that reaches a forbidden module.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../..', import.meta.url))

/**
 * The modules a file loads at once, and with `lazy` those it loads later by import(); a package as node_modules/<its
 * name>. Type imports load nothing.
 */
function importsOf(file: string, lazy: boolean): string[] {
  const text = readFileSync(file, 'utf8')
  const found = [
    ...text.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^'";]*?\bfrom\s+'([^']+)'/gm),
    ...text.matchAll(/^\s*import\s+'(\.[^']+)'/gm),
    ...(lazy ? text.matchAll(/\bimport\(\s*'(\.[^']+)'\s*\)/g) : []),
  ]
  return found.flatMap((m) => {
    if (!m[1]!.startsWith('.')) return [join(SRC, 'node_modules', m[1]!)]
    const base = resolve(dirname(file), m[1]!)
    const at = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]
    return at.filter((p) => /\.tsx?$/.test(p) && existsSync(p) && statSync(p).isFile()).slice(0, 1)
  })
}

/** Every chain of imports from `roots` (paths under src/) that ends in a module `banned` names. */
function chains(roots: string[], banned: RegExp, lazy: boolean): string[] {
  const from = new Map<string, string | null>(roots.map((r) => [join(SRC, r), null]))
  const out: string[] = []
  for (const file of from.keys()) {
    if (banned.test(relative(SRC, file))) {
      const chain: string[] = []
      for (let at: string | null = file; at; at = from.get(at) ?? null) chain.unshift(relative(SRC, at))
      out.push(chain.join(' -> '))
    } else if (existsSync(file)) for (const next of importsOf(file, lazy)) if (!from.has(next)) from.set(next, file)
  }
  expect(from.size).toBeGreaterThan(roots.length) // it did follow them
  return out
}

it("nothing in Streamer Mode imports a module that starts Civilatum: its store, sound, shell, screens or sim", () => {
  const all = readdirSync(join(SRC, 'streamer'), { recursive: true, encoding: 'utf8' })
  const roots = all.filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f)).map((f) => join('streamer', f))
  const starts = /^(ui\/store\.ts|ui\/audio\/index\.ts|ui\/shell\/|ui\/screens\/|sim\/core\.ts)/
  expect(chains(roots, starts, true)).toEqual([])
})

it('Civilatum loads nothing of Streamer Mode', () => {
  expect(chains(['main.tsx'], /^streamer\//, true)).toEqual([])
})

it('the page loads the voice, speech and camera libraries only once a sense is turned on', () => {
  // The gear section is a root of its own: the bench finds its sections by glob, not by import.
  const roots = ['streamer/ui/App.tsx', 'streamer/ui/bench/sections/gear/section.tsx']
  expect(chains(roots, /^streamer\/senses\/(voice|speech|camera)\/|^node_modules\/@mediapipe\//, false)).toEqual([])
})
