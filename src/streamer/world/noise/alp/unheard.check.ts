// tsx src/streamer/world/noise/alp/unheard.check.ts: every word that somebody on the alp says as a moment and that no ear knows. A word that is meant to be silent stands in SILENT.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { heardOf, memory } from '../moments'
import { newStage } from '../stage'
import { alpHeard } from '.'

/** What is seen and not heard, and what the ear knows without a list. */
const SILENT = new Set(['bell', 'bell-small', 'great', 'won', 'out', 'lift-lost', 'lift-there'])
const world = fileURLToPath(new URL('../../', import.meta.url)), files = ['alp', 'games/alp'].flatMap((d) => readdirSync(world + d, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`))
const s = newStage('wheel'), mem = memory(), said = new Map<string, string[]>()
// The word is the second thing it is given: one, or one of two (`fast ? 'hen-stamps' : 'hen-steps'`).
for (const f of files) for (const [i, line] of readFileSync(world + f, 'utf8').split('\n').entries()) for (const [, word] of line.matchAll(/\bsay\(\s*\w+,\s*([^,]+),/g)) for (const [, kind] of word!.matchAll(/(?:^|[?:] ?)'([\w-]+)'/g)) said.set(kind!, [...(said.get(kind!) ?? []), `${f}:${i + 1}`])
const nobody = [...said].filter(([kind]) => { const m = { tick: 0, kind, weight: 2, at: [0, 0, 0] as const, power: 1 }; return !SILENT.has(kind) && !(alpHeard(m as never, mem) ?? heardOf(m as never, s, mem, () => new Float32Array(1))).length })
for (const [kind, where] of nobody) console.log(kind.padEnd(16), where.join('  '))
console.log(`${said.size} words, ${nobody.length} of them heard by nobody`)
