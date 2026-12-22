// Every balance number of both games in one view, and what changed since a commit. A balance number lives in the
// tuning.ts of its system and nowhere else, so this reads those files and there is no second copy to keep in step.
//
//   pnpm numbers                      all of them, by game and system
//   pnpm numbers agents money         those systems only
//   pnpm numbers --since <commit>     what changed since then, old -> new, ready for docs/balance-log.md
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const git = (...args: string[]): string => execFileSync('git', args, { maxBuffer: 1 << 28 }).toString()
const isTuning = (f: string): boolean => /^src\/.*\/tuning\.ts$/.test(f)
const list = (out: string): string[] => out.trim().split('\n').filter(isTuning)

/** 'src/streamer/sim/systems/agents/tuning.ts' -> 'Streamer Mode: agents'. */
const systemOf = (f: string): string =>
  `${f.startsWith('src/streamer/') ? 'Streamer Mode' : 'Civilatum'}: ${f.split('/').at(-2)}`

/** A module's numbers by path (stageSec.build), an array of numbers as one value; words and functions are left out. */
function numbersOf(value: unknown, path: string, out: Map<string, string>): Map<string, string> {
  if (typeof value === 'number') out.set(path, String(+value.toPrecision(6)))
  else if (Array.isArray(value) && value.every((v) => typeof v === 'number')) out.set(path, `[${value.join(', ')}]`)
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) numbersOf(v, path ? `${path}.${k}` : k, out)
  return out
}

/** Every number under `root`, by system. A file's one big object (AGENTS, CLOCK) is not repeated in each name. */
async function read(root: string, files: string[]): Promise<Map<string, Map<string, string>>> {
  const all = new Map<string, Map<string, string>>()
  for (const f of files) {
    const module = Object.entries((await import(pathToFileURL(join(root, f)).href)) as Record<string, unknown>)
    const out = new Map<string, string>()
    for (const [name, v] of module) numbersOf(v, module.length === 1 ? '' : name, out)
    all.set(systemOf(f), out)
  }
  return all
}

const args = process.argv.slice(2)
const at = args.indexOf('--since')
const since = at < 0 ? null : args[at + 1]
if (at >= 0 && !since) throw new Error('--since needs a commit')
const wanted = args.filter((_, i) => at < 0 || (i !== at && i !== at + 1))
const shown = (system: string): boolean => wanted.length === 0 || wanted.some((w) => system.endsWith(`: ${w}`))
const now = await read(resolve('.'), list(git('ls-files', '-co', '--exclude-standard')))

if (since) {
  const old = mkdtempSync(join(tmpdir(), 'numbers-'))
  try {
    execFileSync('tar', ['-x', '-C', old], { input: execFileSync('git', ['archive', since, 'src'], { maxBuffer: 1 << 28 }) })
    symlinkSync(resolve('node_modules'), join(old, 'node_modules'))
    const then = await read(old, list(git('ls-tree', '-r', '--name-only', since)))
    for (const system of [...new Set([...then.keys(), ...now.keys()])].filter(shown).sort()) {
      const [a, b] = [then.get(system) ?? new Map<string, string>(), now.get(system) ?? new Map<string, string>()]
      const lines = [...new Set([...a.keys(), ...b.keys()])]
        .filter((k) => a.get(k) !== b.get(k))
        .map((k) => `- ${k}: ${a.get(k) ?? 'new'} -> ${b.get(k) ?? 'gone'}`)
      if (lines.length) console.log(`${system}\n${lines.join('\n')}\n`)
    }
  } finally {
    rmSync(old, { recursive: true, force: true })
  }
} else
  for (const [system, numbers] of [...now].filter(([s]) => shown(s)))
    console.log(`${system}\n${[...numbers].map(([k, v]) => `  ${k}  ${v}`).join('\n')}\n`)
