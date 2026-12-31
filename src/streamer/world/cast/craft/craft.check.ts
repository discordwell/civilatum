// tsx src/streamer/world/cast/craft/craft.check.ts: how long it takes to make each figure, how many triangles its three nets have, the coarsest first, and what falls to pieces in
// the coarser ones: a lump thinner than two of their meshes is not there any more (make it a `sheet` or a `line`).
import '../figures'
import '../../alp/folk'
import { AT, NUMBERS, type Mesh } from './clay'
import { AFAR, FIGURES, sculpt, STUFFS, type Figure } from './figure'

/** How much skin there is of each stuff in each colour, in square metres. */
function skins(it: Figure, { data: d, ix }: Mesh): Map<string, number> {
  const all = new Map<string, number>()
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i]! * NUMBERS, ix[i + 1]! * NUMBERS, ix[i + 2]! * NUMBERS], to = (p: number) => [0, 1, 2].map((k) => d[p + k]! - d[a + k]!) as [number, number, number]
    const [u, v] = [to(b), to(c)], name = `${STUFFS[d[a + AT.stuff]!]} ${it.colours[d[a + AT.paints]! & 15]}`
    all.set(name, (all.get(name) ?? 0) + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2)
  }
  return all
}

let sum = 0, longest = 0, bytes = 0
for (const it of FIGURES) {
  const nets: string[] = [], has: Map<string, number>[] = []
  for (const level of it.afar ? [0, 1, 2, AFAR] : [0, 1, 2]) {
    const work = sculpt(it, level)
    let from = performance.now(), took = 0
    for (;;) {
      const step = work.next(), ms = performance.now() - from
      longest = Math.max(longest, ms)
      took += ms
      if (step.done) {
        const { data, ix } = step.value
        nets.push(`${ix.length / 3} triangles, ${data.length / NUMBERS} corners, ${took.toFixed(1)} ms`)
        has.push(skins(it, step.value))
        bytes += data.byteLength + ix.byteLength
        if (!data.every(Number.isFinite)) nets.push('NOT A NUMBER IN IT')
        break
      }
      from = performance.now()
    }
    sum += took
  }
  console.log(`${it.id.padEnd(14)} ${it.names.length} bones | ${nets.join(' | ')}`)
  const lost = [...has[2]!].filter(([name, all]) => all > 0.2 && ((has[1]!.get(name) ?? 0) < all * 0.8 || (has[0]!.get(name) ?? 0) < all * 0.4))
  if (lost.length) console.log(`${''.padEnd(14)} thin from afar: ${lost.map(([name, all]) => `${name} ${[0, 1].map((n) => `${Math.round(((has[n]!.get(name) ?? 0) / all) * 100)}%`).join(' ')}`).join(', ')}`)
}
console.log(`all of them ${sum.toFixed(0)} ms, never longer than ${longest.toFixed(1)} at a time, ${(bytes / 1e6).toFixed(1)} MB on the card`)
