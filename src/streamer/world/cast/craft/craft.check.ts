// tsx src/streamer/world/cast/craft/craft.check.ts: how long it takes to make each figure, and how many triangles its nets have, the coarsest first.
import '../figures'
import { NUMBERS } from './clay'
import { AFAR, FIGURES, sculpt } from './figure'

let sum = 0, longest = 0, bytes = 0
for (const it of FIGURES) {
  const nets: string[] = []
  for (const level of it.afar ? [AFAR, 0, 1, 2] : [0, 1, 2]) {
    const work = sculpt(it, level)
    let from = performance.now(), took = 0
    for (;;) {
      const step = work.next(), ms = performance.now() - from
      longest = Math.max(longest, ms)
      took += ms
      if (step.done) {
        const { data, ix } = step.value
        nets.push(`${ix.length / 3} triangles, ${data.length / NUMBERS} corners, ${took.toFixed(1)} ms`)
        bytes += data.byteLength + ix.byteLength
        if (!data.every(Number.isFinite)) nets.push('NOT A NUMBER IN IT')
        break
      }
      from = performance.now()
    }
    sum += took
  }
  console.log(`${it.id.padEnd(10)} ${it.names.length} bones | ${nets.join(' | ')}`)
}
console.log(`all of them ${sum.toFixed(0)} ms, never longer than ${longest.toFixed(1)} at a time, ${(bytes / 1e6).toFixed(1)} MB on the card`)
