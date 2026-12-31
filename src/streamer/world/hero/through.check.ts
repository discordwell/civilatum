// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/through.check.ts [poses|rides] [pose, or seconds]      LIST=1 says at which tick, too
// What goes through what: every corner of his hands and arms, of his ears and of his forehead against the shell of his helmet, his hands against his head, and his arms against his ears. In every pose he has
// (hero/demo.ts), at ten moments and leaning to both sides, and while somebody clumsy rides and falls. In centimetres of his own, of which he is some hundred high: more than one of them is seen.
import { add, dot, len, mul, sub, type Frame } from '../../deadwatch/ending/mesh'
import { Sink } from '../../deadwatch/ending/mesh'
import { cloth as K } from '../draw/sculpt'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { MAPS } from '../maps'
import { bonesIn, plain, type Plain } from '../places/runner/rival/skinned'
import { create, eyeOf, step } from '../ride'
import type { Input, Shot, State, V3, World } from '../types'
import { framesOf } from './bones'
import { camera, example, poses, world } from './demo'
import { hero } from './index'

const [what = 'poses', which = ''] = process.argv.slice(2)
const PAIRS = ['hand in helmet', 'ear in helmet', 'head out of helmet', 'hand in head', 'arm in ear'] as const
type Deep = Record<(typeof PAIRS)[number], number>
const none = (): Deep => ({ 'hand in helmet': 0, 'ear in helmet': 0, 'head out of helmet': 0, 'hand in head': 0, 'arm in ear': 0 })

const own = (f: Frame, p: V3): V3 => { const d = sub(p, f.o); return [dot(d, f.x) / dot(f.x, f.x), dot(d, f.y) / dot(f.y, f.y), dot(d, f.z) / dot(f.z, f.z)] }
/** How far inside of a ball of these radii, about its middle; below 0 outside. */
const inside = ([x, y, z]: V3, [a, b, c]: V3): number => (1 - Math.hypot(x / a, y / b, z / c)) * Math.min(a, b, c)
/** Shell and brim of the helmet, in its own frame (draw/portrait.ts `helmet`). */
const SHELL: V3 = [0.742, 0.6, 0.7]
const brim = ([x, y, z]: V3): number => 0.037 - Math.hypot((Math.hypot(x / 0.738, z / 0.72) - 1) * 0.72, y)
const LIMBS: ReadonlySet<number> = new Set([K.Paw, K.Finger, K.Wool])

const sink = new Sink()
function deep(s: State, w: World, shot: Shot): Deep | null {
  sink.clear()
  hero(sink, s, w, shot)
  const f = framesOf(sink), him = f && bonesIn(sink).find((b) => b.kind === 'mouse')
  // Pressed flat, or without a helmet, there is nothing to go through.
  if (!f || !him || him.all[2]!.act[0] > 0.5 || Math.max(...[f[0]!.x, f[0]!.y, f[0]!.z].map((a) => Math.abs(len(a) / len(f[0]!.x) - 1))) > 0.05) return null
  const lid = f[1]!, head = f[0]!, out = none(), sits = len(sub(lid.o, add(head.o, mul(head.y, 0.25)))) < 0.4 * len(head.x), arms = [5, 6].map((b) => f[b]!.o)
  // Along each forearm to the tips of its fingers, as thick as it is there.
  const size = len(head.x), along = [10, 13].flatMap((b) => [0.2, 0.5, 0.8, 1, 1.35].map((u) => add(f[b]!.o, sub(f[b + 1]!.o, f[b]!.o), u)))
  for (const p of plain(him) as Plain[]) {
    if (p.k === K.Ear) for (const a of along) out['arm in ear'] = Math.max(out['arm in ear'], 0.085 - len(sub(p.at, a)) / size)
    const v = own(lid, p.at), up = v[1] > 0
    if (LIMBS.has(p.k)) {
      // Legs are wool too: only what is nearer to a hand than to a foot.
      if (Math.min(...arms.map((a) => len(sub(p.at, a)))) > Math.min(...[7, 8].map((b) => len(sub(p.at, f[b]!.o))))) continue
      out['hand in helmet'] = Math.max(out['hand in helmet'], up ? inside(v, SHELL) : 0, brim(v))
      // Where it comes out of his chest an arm lies against his cheek.
      if (arms.every((a, i) => len(sub(p.at, a)) > 0.7 * len(sub(p.at, f[9 + 3 * i]!.o)))) continue
      const h = own(head, p.at)
      out['hand in head'] = Math.max(out['hand in head'], inside([h[0], h[1] + 0.045, h[2]], [0.6, 0.51, 0.64]))
    } else if (sits && (p.k === K.Ear || (p.k === K.Stitch && Math.min(len(sub(p.at, f[2]!.o)), len(sub(p.at, f[3]!.o))) < 0.5 * len(head.x)))) {
      out['ear in helmet'] = Math.max(out['ear in helmet'], v[1] > 0.02 ? inside(v, SHELL) : 0, v[1] > -0.02 ? brim(v) : 0)
    } else if (sits && p.k === K.Face && v[1] > 0.05) out['head out of helmet'] = Math.max(out['head out of helmet'], -inside(v, [0.745, 0.603, 0.728]))
  }
  return out
}
const worst = (a: Deep, b: Deep): void => { for (const k of PAIRS) a[k] = Math.max(a[k], b[k]) }
const row = (name: string, d: Deep): string => `${name.padEnd(24)} ${PAIRS.map((k) => `${k} ${(d[k] * 100).toFixed(1).padStart(5)}`).join('   ')}`

if (what === 'poses') {
  const all = none()
  let [n, bad] = [0, 0]
  for (const pose of poses.filter((p) => !which || p === which)) {
    const d = none()
    let some = false
    for (let i = 0; i < 10; i++) for (const lean of i % 2 ? [-0.35] : [0.35]) for (const yaw of [-0.93, 0.84]) {
      const one = deep(example(pose, 0.12 + i * 0.29, lean, 0), world, camera(yaw, 0.2))
      if (one) [some] = [true, worst(d, one)]
    }
    if (!some) continue
    n++
    worst(all, d)
    if (Math.max(...Object.values(d)) > 0.01) {
      bad++
      console.log(row(pose, d))
    }
  }
  console.log(row(`worst of ${n} poses`, all), `\n${bad} of ${n} poses have something in something by more than 1`)
} else {
  const w = buildNow(MAPS.park!), s = create(w, { seed: 1, ride: 'wheel' }), by = new Map<string, Deep>(), ticks = Number(which || 30) * 60
  let key: Input = {}, left = 0, n = 7932
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  for (let i = 0; i < ticks; i++) {
    if (i % 60 === 0) [key, left] = [[{ lean: 1 }, { lean: -1 }, { jump: true }, { lean: 1, jump: true }, {}][Math.floor(dice() * 5)]!, 8 + dice() * 34]
    step(w, s, left-- > 0 ? { drive: 1, ...key } : { drive: 1 })
    const e = eyeOf(w, s), r = s.ride
    if (r.kind !== 'wheel') continue
    // His springs want every tick, and the corners are counted at every third.
    if (i % 3) { sink.clear(); hero(sink, s, w, lens(e, 1600, 900)); continue }
    const one = deep(s, w, lens(e, 1600, 900)), name = s.fall ? 'falls' : r.air ? 'in the air' : r.danger ? 'nearly over' : (s.moments.some((m) => m.kind === 'save' && s.tick - m.tick < 70) ? 'saved' : Math.abs(r.lean) > 0.3 ? 'deep in a bend' : 'rolls')
    if (!one) continue
    if (process.env.LIST && Math.max(...Object.values(one)) > 0.01) console.log(s.tick, row(name, one))
    if (!by.has(name)) by.set(name, none())
    worst(by.get(name)!, one)
  }
  for (const [k, d] of by) console.log(row(k, d))
}
process.exit()
