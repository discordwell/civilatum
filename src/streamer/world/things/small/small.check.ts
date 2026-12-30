// node node_modules/tsx/dist/cli.mjs src/streamer/world/things/small/small.check.ts: is each small thing fit to be drawn? What it has of triangles, near and far; and how long all of them take.
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { smalls } from './index'

const MANY = new Set(['headphones', 'spectacles', 'computerMouse', 'crushedCan', 'mug', 'can', 'battery', 'batteryLying'])
let bad = 0
const begun = process.cpuUsage(), took: string[] = []
for (const [name, t] of Object.entries(smalls)) {
  const counts = [t.draw, t.far].map((draw, far) => {
    const s = new Sink(), wrong = new Set<string>(), low = [9, 9, 9], high = [-9, -9, -9]
    draw(s)
    for (let i = 0; i < s.n; i += FLOATS) {
      const c = s.data.subarray(i, i + FLOATS)
      if (!c.every(Number.isFinite)) wrong.add('not a number')
      if (Math.abs(Math.hypot(c[3]!, c[4]!, c[5]!) - 1) > 0.01) wrong.add('a normal that is not one long')
      if (c[6]! > 0.99 && c[7]! > 0.99 && c[8]! > 0.99 || c[6]! + c[7]! + c[8]! < 0.02) wrong.add('pure white or black')
      for (let k = 0; k < 3; k++) [low[k], high[k]] = [Math.min(low[k]!, c[k]!), Math.max(high[k]!, c[k]!)]
    }
    const n = s.n / FLOATS / 3, most = MANY.has(name) ? 6000 : 2600
    if (n > (far ? most / 6 : most)) wrong.add(`${n} triangles are too many`)
    if (Math.abs(low[1]!) > 0.02) wrong.add(`its lowest point is at ${low[1]!.toFixed(3)}, not on the ground`)
    if (!far) for (let k = 0; k < 3; k++) if (Math.abs(high[k]! - low[k]! - t.half[k]! * 2) > t.half[k]! * 0.3 + 0.03) wrong.add(`along ${'xyz'[k]} it is ${(high[k]! - low[k]!).toFixed(2)} and says ${(t.half[k]! * 2).toFixed(2)}`)
    for (const w of wrong) console.log(`${name}${far ? ' from far' : ''}: ${w}`)
    bad += wrong.size
    return n
  })
  took.push(`${name} ${counts.join('/')}`)
}
console.log(`${took.join(', ')}\n${took.length} things, ${Math.round(process.cpuUsage(begun).user / 1000)} ms of a processor, ${bad ? `${bad} faults` : 'no fault'}`)
process.exit(bad ? 1 : 0)
