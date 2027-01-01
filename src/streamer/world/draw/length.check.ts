// tsx src/streamer/world/draw/length.check.ts [style=alp] [names=6]
// How long each program of a style is once every function is written out where it is called, upper half and lower half in thousands of letters, the longest first, and which functions that are. A card's compiler sees it like that, and
// that is how long whoever comes for the first time waits for it: a function that is asked in eleven places stands there eleven times (README.md, "No program of the alp carries the island"). Nothing is drawn.
import { kept, reached, written } from './written'

const [style = 'alp', names = '6'] = process.argv.slice(2)
/** How often each of them stands there: every place in which it is called, in every place in which that one stands. */
function times(bodies: Map<string, string>): Map<string, number> {
  const all = new Map<string, number>()
  const stands = (name: string, deep: number): void => {
    all.set(name, (all.get(name) ?? 0) + 1)
    if (deep < 14) for (const [w] of (bodies.get(name) ?? '').matchAll(/[A-Za-z_]\w*(?=\s*\()/g)) if (w !== name && bodies.has(w)) stands(w, deep + 1)
  }
  stands('main', 0)
  return all
}
const k = (letters: number): string => (letters / 1000).toFixed(1)
const rows = written(style).map((halves) => {
  const both = halves.map(({ src }) => {
    const text = kept(src), bodies = reached(text), all = [...times(bodies)].map(([name, n]) => [name, n, n * bodies.get(name)!.trim().length] as const).sort((a, b) => b[2] - a[2])
    return { all, long: all.reduce((sum, [, , l]) => sum + l, 0) }
  })
  const low = halves[1]!.src, says = [...low.matchAll(/^#define ([A-Z_]+(?: [1-9])?)$/gm)].map((m) => m[1]!).filter((d) => !/^AS_|^FRAGMENT$|^ON_ALP$/.test(d)), of = /uniform sampler2D (pelt|yarn|bed|clouded_|layer)\b/g, reads = new Set([...low.matchAll(of)].map((m) => m[1]!))
  return { name: [reads.has('pelt') ? 'he' : reads.has('yarn') ? 'toys' : reads.has('bed') && low.includes('sward(') ? 'land' : '', ...new Set(says)].filter(Boolean).join(' ') || '-', both }
})
for (const { name, both: [up, low] } of rows.sort((a, b) => b.both[1]!.long + b.both[0]!.long - a.both[1]!.long - a.both[0]!.long))
  console.log(`${k(up!.long).padStart(6)} ${k(low!.long).padStart(6)}  ${name.padEnd(22)} ${low!.all.slice(0, +names).map(([n, c, l]) => `${n}${c > 1 ? ` x${c}` : ''} ${k(l)}`).join(', ')}`)
