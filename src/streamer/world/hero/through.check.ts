// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/through.check.ts [poses|rides] [pose, or seconds]      LIST=1 says at which tick, too
// What goes through what: every corner of his hands and arms, of his ears and of his forehead against the shell of his helmet, his hands against his head, and his arms against his ears. In every pose he has
// (hero/demo.ts), at ten moments and leaning to both sides, and while somebody clumsy rides and falls. In centimetres of his own, of which he is some hundred high: more than one of them is seen.
import { Sink } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import type { Input } from '../types'
import { camera, example, poses, world } from './demo'
import { hero } from './index'
import { deep, none, PAIRS, type Deep } from './through'

const [what = 'poses', which = ''] = process.argv.slice(2), sink = new Sink()
const worst = (a: Deep, b: Deep): void => { for (const k of PAIRS) a[k] = Math.max(a[k], b[k]) }
const row = (name: string, d: Deep): string => `${name.padEnd(24)} ${PAIRS.map((k) => `${k} ${(d[k] * 100).toFixed(1).padStart(5)}`).join('   ')}`

if (what === 'poses') {
  const all = none()
  let [n, bad] = [0, 0]
  for (const pose of poses.filter((p) => !which || p === which)) {
    const d = none()
    let some = false
    for (let i = 0; i < 10; i++) for (const lean of i % 2 ? [-0.35] : [0.35]) for (const yaw of [-0.93, 0.84]) {
      const one = deep(sink, example(pose, 0.12 + i * 0.29, lean, 0), world, camera(yaw, 0.2))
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
    const one = deep(sink, s, w, lens(e, 1600, 900)), name = s.fall ? 'falls' : r.air ? 'in the air' : r.danger ? 'nearly over' : (s.moments.some((m) => m.kind === 'save' && s.tick - m.tick < 70) ? 'saved' : Math.abs(r.lean) > 0.3 ? 'deep in a bend' : 'rolls')
    if (!one) continue
    if (process.env.LIST && Math.max(...Object.values(one)) > 0.01) console.log(s.tick, row(name, one))
    if (!by.has(name)) by.set(name, none())
    worst(by.get(name)!, one)
  }
  for (const [k, d] of by) console.log(row(k, d))
}
process.exit()
