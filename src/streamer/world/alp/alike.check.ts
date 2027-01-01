// tsx src/streamer/world/alp/alike.check.ts [kind]     what there is many of on the alp, how many shapes it has, and how often two that stand side by side are the same and turned alike: ten seconds
// A kind is what its props have in common in their names: `garden.picket 3` and `garden.picket 7` are one. Neighbours are two of a kind nearer to one another than twice what is usual between them. The same: one shape, and turned
// by less than 15 degrees to one another. With a kind (`garden.picket`): where those stand.
import { game } from '../games/alp'
import { buildNow } from '../land/build'

const ask = process.argv[2], w = buildNow(game.map), ALIKE = Math.cos((15 * Math.PI) / 180)
interface One { id: string; prop: object; at: readonly [number, number, number]; x: readonly [number, number, number]; z: readonly [number, number, number] }
const kinds = new Map<string, One[]>(), unit = (a: number, b: number, c: number): readonly [number, number, number] => { const l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
for (const { prop, at, n } of w.copies) {
  const kind = prop.id.replace(/ .*\{.*$/, '').replace(/[ .]?\d+([ .]\d+)*$/, ''), all = kinds.get(kind) ?? kinds.set(kind, []).get(kind)!, long = at.length / n
  for (let i = 0; i < n; i++) { const d = at.subarray(i * long, (i + 1) * long); all.push({ id: prop.id, prop, at: [d[0]!, d[1]!, d[2]!], x: unit(d[3]!, d[4]!, d[5]!), z: unit(d[9]!, d[10]!, d[11]!) }) }
}
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
const rows = [...kinds].filter(([, all]) => all.length > 2).map(([kind, all]) => {
  const far = (a: One, b: One): number => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2])
  const near = all.map((a) => all.filter((b) => b !== a).map((b) => ({ b, d: far(a, b) })).sort((p, q) => p.d - q.d).slice(0, 6)), usual = near.map((q) => q[0]!.d).sort((a, b) => a - b)[all.length >> 1]!
  let pairs = 0, same = 0
  const where: string[] = []
  near.forEach((q, i) => q.slice(0, 2).filter(({ d }) => d < usual * 2 + 0.5).forEach(({ b }) => {
    pairs++
    const a = all[i]!
    if (a.prop === b.prop && dot(a.x, b.x) > ALIKE && dot(a.z, b.z) > ALIKE) { same++; where.push(`${a.id} at ${a.at.map((v) => v.toFixed(1)).join(' ')}`) }
  }))
  return { kind, many: all.length, shapes: new Set(all.map((o) => o.prop)).size, usual, pairs, same, where }
})
if (ask) for (const r of rows.filter((q) => q.kind.startsWith(ask))) console.log(r.kind, `${r.same} of ${r.pairs}`, '\n  ' + r.where.slice(0, 60).join('\n  '))
else for (const r of rows.sort((a, b) => b.same / (b.pairs || 1) - a.same / (a.pairs || 1) || b.many - a.many)) console.log(`${r.kind.padEnd(26)} ${String(r.many).padStart(5)} there, ${String(r.shapes).padStart(3)} shapes, ${String(Math.round((100 * r.same) / (r.pairs || 1))).padStart(3)} % of ${String(r.pairs).padStart(5)} neighbours the same and turned alike, ${r.usual.toFixed(1)} m apart`)
