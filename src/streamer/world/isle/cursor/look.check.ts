// What one sees of the chase, tick by tick, without a picture: how much of it the arrow covers, for how long he is not in it or behind the arrow, and when the eye is in a tree. Not a test:
// numbers to look at, and the ticks at which a picture is worth taking.
//
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/look.check.ts [seeds] [beginner|average|good] [seed]      with V=1: where
import { clamp } from '../../../deadwatch/ending/mesh'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { eyeOf } from '../../ride'
import { crownsOf } from '../../ride/crowns'
import { towerHigh } from '../../ride/hats'
import type { Shot, State, V3 } from '../../types'
import { actOf } from './chase'
import { chased } from './chase.check'
import { outline } from './draw'
import { HANDS, type Skill } from './riders'
import { cursorOf } from './state'
import { inCrown } from './view'

const W = 1920, H = 1080
type P = readonly [number, number]
const inside = (p: P, q: readonly P[]): boolean => q.reduce((a, [x, y], i) => {
  const [u, v] = q[(i + 1) % q.length]!
  return y > p[1] !== v > p[1] && p[0] < ((u - x) * (p[1] - y)) / (v - y) + x ? !a : a
}, false)
/** Of the whole picture, 0 to 1. */
function covers(q: readonly P[]): number {
  let n = 0
  for (let i = 0; i < 48; i++) for (let k = 0; k < 27; k++) if (inside([((i + 0.5) * W) / 48, ((k + 0.5) * H) / 27], q)) n++
  return n / (48 * 27)
}
const [seeds = '6', only, one] = process.argv.slice(2)
if (process.argv[1]?.includes('look.check')) {
  const w = buildNow(bigCheese.map), trees = crownsOf(w)
  for (const skill of (only ? [only] : Object.keys(HANDS)) as Skill[]) {
    const sum = new Map<string, { n: number; big: number; most: number; hid: number; out: number; tree: number; jump: number; top: number; none: number }>()
    for (let k = one ? Number(one) : 0; k < (one ? Number(one) + 1 : Number(seeds)); k++) {
      let was: V3 | null = null, before = ''
      chased(w, skill, k, (s: State) => {
        const eye = eyeOf(w, s, W / H, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, W / H)), shot: Shot = lens(eye, W, H)
        const me = cursorOf(s)!, c = me.chase
        if (!c) return
        const act = `${c.i} ${actOf(c)}${s.held ? ' (falls)' : ''}`
        const e = sum.get(act) ?? { n: 0, big: 0, most: 0, hid: 0, out: 0, tree: 0, jump: 0, top: 0, none: 0 }
        sum.set(act, e)
        e.n++
        const him: V3 = s.fall?.him.at ?? [s.ride.at[0], s.ride.at[1] + (s.hang ? -0.8 : 2.4), s.ride.at[2]], at = shot.see(him)
        const says: string[] = []
        const out = !at || at.x < 30 || at.x > W - 30 || at.y < 20 || at.y > H - 20
        if (out) says.push('NOT IN IT')
        const arrow = outline(me, s, shot)
        // Whether any of it is in the picture at all: stuck in the flap it is.
        const none = !c.folder?.shut && !arrow?.points.some(([x, y]) => x > 0 && x < W && y > 0 && y < H)
        const share = arrow ? covers(arrow.points) : 0
        e.most = Math.max(e.most, share)
        if (share > 0.2) says.push(`arrow ${(share * 100).toFixed(0)}%`)
        const hid = !!arrow && !!at && arrow.far < at.far && inside([at.x, at.y], arrow.points)
        if (hid) says.push('BEHIND THE ARROW')
        // The top of his hats: only where the arrow has the eye.
        const top = !s.fall && !!c.round && (shot.see([s.ride.at[0], s.ride.at[1] + 3.7 + towerHigh(s), s.ride.at[2]])?.y ?? -1) < 0
        const tree = trees.some((t) => inCrown(t, eye.at, 0.4))
        if (tree) says.push('IN A TREE')
        const jump = was && act === before ? Math.hypot(...eye.at.map((v, i) => v - was![i]!)) : 0
        if (jump > 1.6) says.push(`eye jumps ${jump.toFixed(1)} m`)
        e.big += Number(share > 0.2)
        e.hid += Number(hid)
        e.out += Number(out)
        e.tree += Number(tree)
        e.top += Number(top)
        e.jump += Number(jump > 1.6)
        e.none += Number(none)
        if (process.env.V && says.length) console.log(skill, k, 'tick', s.tick, act, 't', ((s.tick - c.tick) / 60).toFixed(2), says.join(', '))
        ;[was, before] = [eye.at, act]
      })
    }
    console.log('==', skill, 'ticks: all | arrow over a fifth of the picture (most) | he behind it | not in the picture | eye in a tree | eye jumps | hats cut off | no arrow in it')
    for (const [act, e] of [...sum].sort((a, b) => parseInt(a[0]) - parseInt(b[0]))) console.log(act.padEnd(22), e.n, '|', e.big, `(${(clamp(e.most) * 100).toFixed(0)}%)`, '|', e.hid, '|', e.out, '|', e.tree, '|', e.jump, '|', e.top, '|', e.none)
  }
}
