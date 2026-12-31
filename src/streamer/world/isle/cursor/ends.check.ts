// How the chase ends, wherever on the ring road that is: from where one sees the folder, and whether that is any good. Not a test: numbers to look at, and the places at which a picture is worth taking.
//
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/ends.check.ts [every so many metres]      the folder set down all round the ring, both ways
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/ends.check.ts rides [seeds] [skill]       ridden to the end, tick by tick: the eye in something or under the ground, he not in the picture
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { along, LONG } from '../../places/ring/road'
import { create, eyeOf } from '../../ride'
import type { State } from '../../types'
import { folderAt } from './chase'
import { chased } from './chase.check'
import { HANDS, type Skill } from './riders'
import { cursorOf, secs, type Chase } from './state'
import { clutter, free, ROLLS } from './view'

const [first = '12', seeds = '16', only] = process.argv.slice(2)
if (process.argv[1]?.includes('ends.check')) {
  const w = buildNow(bigCheese.map)
  if (first !== 'rides') {
    const from = new Map<string, number>()
    let [n, all, most, spent] = [0, 0, 0, 0]
    for (let at = 0; at < LONG; at += Number(first)) for (const way of [1, -1] as const) {
      const p = along(at), s = create(w, { seed: 1, ride: 'wheel', at: { at: [p.x, 40, p.z], yaw: p.yaw + (way > 0 ? 0 : Math.PI) }, found: ['boxHat', 'party', 'crown', 'duck', 'bowl'] })
      const t = performance.now(), f = folderAt(w, { s: at, way, got: 0 } as Chase, s), took = performance.now() - t
      const onIt = (f.room ?? 0) > ROLLS
      n++
      spent += took
      most = Math.max(most, took)
      all += Number(f.room === ROLLS)
      const key = onIt ? 'from the road' : `${(f.from[0] / 1).toFixed(0)}, ${f.from[2].toFixed(0)}`
      from.set(key, (from.get(key) ?? 0) + 1)
      if (onIt || f.room! < 4 || f.got > 45) console.log('at', at, way > 0 ? 'clockwise' : 'back', 'folder', f.got, 'm on', f.at.map(Math.round).join(), onIt ? 'FROM THE ROAD' : `eye ${f.from.map((v) => v.toFixed(1)).join()} goes back ${f.room}`)
    }
    console.log('==', n, 'places, the eye free all the way at', all, '|', [...from].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join(' | '), '|', (spent / n).toFixed(1), 'ms each, at most', most.toFixed(1))
  } else for (const skill of (only ? [only] : Object.keys(HANDS)) as Skill[]) {
    let [ends, ticks, bad, out, cuts] = [0, 0, 0, 0, 0]
    for (let k = 0; k < Number(seeds); k++) {
      const says = new Map<string, number[]>()
      let left = 0, last = ''
      chased(w, skill, k, (s: State) => {
        const f = cursorOf(s)!.chase?.folder
        if (!f?.in) return void (left ||= 0)
        const eye = eyeOf(w, s, 16 / 9, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, 16 / 9)), shot = lens(eye, 1920, 1080), t = f.shut ? secs(s, f.shut) : -1
        const say = (what: string): void => void says.set(what, [...(says.get(what) ?? []), t])
        ticks++
        if (f.left) left = f.left
        last = `eye ${f.from.map((v) => v.toFixed(1)).join()} back ${f.room} at ${f.at.map(Math.round).join()}`
        if (s.tick % 3) return
        if (!free(w, clutter(w, s, eye.at, 14).map((c) => ({ ...c, r: c.r - 1 })), eye.at)) say('EYE IN IT')
        const him = shot.see([s.ride.at[0], s.ride.at[1] + 2.4, s.ride.at[2]])
        if (!him || him.x < 40 || him.x > 1880 || him.y < 40 || him.y > 1040) say('HE IS NOT IN IT')
      })
      ends++
      cuts += Number(!left)
      bad += says.get('EYE IN IT')?.length ?? 0
      out += says.get('HE IS NOT IN IT')?.length ?? 0
      console.log(skill, k, last, [...says].map(([what, at]) => `${what} ${at.length * 3} ticks from ${at[0]!.toFixed(1)} s to ${at.at(-1)!.toFixed(1)} s`).join(', '))
    }
    console.log('==', skill, ends, 'ends,', ticks, 'ticks | the eye in something', bad * 3, '| he not in the picture', out * 3, '| no way back round him', cuts)
  }
}
