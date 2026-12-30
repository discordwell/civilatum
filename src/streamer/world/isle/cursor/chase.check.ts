// The chase, ridden by three hands: how long it takes, how often each goes through a hole, and where. Not a test: numbers to look at.
//
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/chase.check.ts [seeds] [beginner|average|good] [seed]      with K=1: the keys of that one run
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { along } from '../../places/ring/road'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { ACTS, actOf, hunt } from './chase'
import { hands, HANDS, type Mind, type Skill } from './riders'
import { cursorOf } from './state'

/** One such chase: `each` sees every tick of it, and what he had pressed. The rules of the game are in `s.game`. */
export function chased(w: World, skill: Skill, k: number, each: (s: State, i: Input) => void): { s: State; from: { x: number; z: number; yaw: number }; way: 1 | -1; time: number } {
  const from = along((k * 180 + 60) % 1079), way = k % 2 ? 1 : -1, yaw = way > 0 ? from.yaw : from.yaw + Math.PI
  const s = create(w, { seed: 11 + k, ride: 'wheel', at: { at: [from.x, 40, from.z], yaw }, found: ['boxHat', 'party', 'crown', 'duck', 'bowl'] })
  const r = bigCheese.begin(s, w, 0)
  r.open = null
  s.game = r
  s.tick = 4000
  const m: Mind = { lean: 0, till: 0, space: 0, want: 0 }
  const go = (i: Input): void => {
    const input = bigCheese.input!(r, s, w, i)
    step(w, s, input)
    bigCheese.step(r, s, w, input)
  }
  for (let i = 0; i < 90; i++) go({ drive: 1 })
  // Where there is no room it does not begin.
  for (let i = 0; i < 1200 && !hunt(cursorOf(s)!, s); i++) go({ drive: 1 })
  let t = 0
  for (; cursorOf(s)!.chase && t < 60 * 240; t++) {
    const i = hands(s, skill, m)
    go(i)
    each(s, i)
  }
  return { s, from: { x: from.x, z: from.z, yaw }, way, time: t / 60 }
}

const [seeds = '6', only, one] = process.argv.slice(2)
if (process.argv[1]?.includes('chase.check')) {
  const w = buildNow(bigCheese.map)
  for (const skill of (only ? [only] : Object.keys(HANDS)) as Skill[]) {
    const all: { time: number; caught: number; fell: number }[] = []
    const where = new Map<string, number>()
    for (let k = one ? Number(one) : 0; k < (one ? Number(one) + 1 : Number(seeds)); k++) {
      const keys: string[] = [], took = new Map<string, number>()
      let [caught, fell, got, i, sought, act] = [0, 0, 0, 0, 0, '']
      const { from, way, time } = chased(w, skill, k, (s, i0) => {
        keys.push(`${i0.drive ? 'w' : ''}${i0.lean! < 0 ? 'a' : i0.lean! > 0 ? 'd' : ''}${i0.jump ? ' ' : ''}`)
        const c = cursorOf(s)!.chase
        // The last tick of it: how it ended is in what it has won.
        if (!c) return
        ;[got, i, act, sought] = [c.got, c.i, actOf(c), c.sought]
        const a = `${c.i} ${act}`
        took.set(a, (took.get(a) ?? 0) + 1 / 60)
        if (c.caught > caught) where.set(`${a} hole`, (where.get(`${a} hole`) ?? 0) + 1)
        if (c.fell > fell) where.set(`${a} fell`, (where.get(`${a} fell`) ?? 0) + 1)
        ;[caught, fell] = [c.caught, c.fell]
      })
      all.push({ time, caught, fell })
      console.log(skill, 'seed', k, way > 0 ? 'clockwise' : 'back', `${time.toFixed(1)} s`, `through a hole ${caught}`, `fell ${fell}`, `looked for ${sought}`, `${got.toFixed(0)} m`, i >= ACTS.length - 1 ? 'got away' : `ended in ${act}`)
      if (process.env.T) console.log([...took].map(([a, n]) => `${a} ${n.toFixed(1)}`).join(', '))
      if (process.env.K) console.log(JSON.stringify(from))
      if (process.env.K) console.log(JSON.stringify(keys.reduce<[string, number][]>((q, v) => { const l = q.at(-1); if (l?.[0] === v) l[1]++; else q.push([v, 1]); return q }, [])))
    }
    const mid = (f: (a: (typeof all)[number]) => number): string => (all.reduce((a, b) => a + f(b), 0) / all.length).toFixed(1)
    console.log('==', skill, 'time', mid((a) => a.time), 'holes', mid((a) => a.caught), 'falls', mid((a) => a.fell), '|', [...where].sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(', '))
  }
}
