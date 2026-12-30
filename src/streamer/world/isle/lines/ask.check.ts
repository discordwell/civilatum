// tsx .../ask.check.ts x0 x1 dx z0 z1 dz: how high what one can stand on is, as a table.
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
const w = buildNow(MAPS.island!)
const [x0, x1, dx, z0, z1, dz] = process.argv.slice(2).map(Number) as [number, number, number, number, number, number]
console.log('      ' + Array.from({ length: Math.floor((x1 - x0) / dx) + 1 }, (_, i) => String(x0 + i * dx).padStart(6)).join(''))
for (let z = z0; z <= z1; z += dz) console.log(String(z).padStart(6) + Array.from({ length: Math.floor((x1 - x0) / dx) + 1 }, (_, i) => (w.solid.under(x0 + i * dx, 60, z)?.y ?? NaN).toFixed(1).padStart(6)).join(''))
console.log(w.waters.map((q) => `${q.id} y ${q.y} flow -200,60 ${q.flow?.(-200, 60)} in ${q.inside(-200, 60)}`).join('\n'))
