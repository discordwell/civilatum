import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const front = realpathSync(fileURLToPath(new URL('./', import.meta.url)))
const allowed = new Set(['react', 'react-dom/client', 'react-dom/server', 'vitest', 'node:fs', 'node:path', 'node:url'])

function resolvesWithinFront(file: string, specifier: string) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return false

  const base = resolve(dirname(file), specifier.replace(/[?#].*$/, ''))
  const candidates = [base, `${base}.ts`, `${base}.tsx`, resolve(base, 'index.ts'), resolve(base, 'index.tsx')]
  const target = candidates.find((candidate) => statSync(candidate, { throwIfNoEntry: false })?.isFile())

  return target !== undefined && realpathSync(target).startsWith(front + sep)
}

it('keeps front screen imports inside the front screen and its approved dependencies', () => {
  const staticImports = /\b(?:import|export)\b\s*(?:[^'";()]*?\bfrom\s*)?(['"])([^'"\r\n]+)\1/g
  const dynamicImports = /\bimport\s*\(\s*(['"`])([^'"`\r\n]+)\1/g

  for (const name of readdirSync(front, { encoding: 'utf8', recursive: true })) {
    if (!/\.tsx?$/.test(name)) continue

    const file = resolve(front, name)
    const source = readFileSync(file, 'utf8')
    for (const match of [...source.matchAll(staticImports), ...source.matchAll(dynamicImports)]) {
      const specifier = match[2]
      const permitted = allowed.has(specifier) || specifier.startsWith('@fontsource-variable/')
        || resolvesWithinFront(file, specifier)
      expect(permitted, `${name} imports ${specifier}`).toBe(true)
    }
  }
})
