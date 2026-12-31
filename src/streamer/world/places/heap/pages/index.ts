import { add, cross, dice, mul, unit, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp } from '../../../../roll/math'
import { inHisWay } from '../../../draw/way'
import { river } from '../../../land/river'
import { say } from '../../../ride'
import type { Actor, Many, Prop, Site, State } from '../../../types'
import { downOf, WAY } from '../down'
import { bear, bearing, FOOT, hollow, layerAt, outAt, TERRACE } from '../shape'
import { behind, clear, onPaper } from '../rubble'
import { beside, locate } from '../way/route'
import { DRAWN, LAST, type Drawing } from './drawn'
import { HALF, leaf } from './leaf'

// The mountain is what missed the basket: crumpled paper, and on every sheet something he wanted once. Whoever rides past has it open: page after page unrolls before him, turns to him so that he
// can read it, and crumples up again when he has gone. And when he goes down on the paper all of them open at once, from the top of the mountain to its foot.

/** One of them: where it lies, which way it looks when nobody is there, how steeply it leans back, and what is on it. */
export interface Page { at: V3; out: number; lean: number; seed: number; what: Drawing | null; size: number }
/** Awake: number, the tick it begins to open and the one it begins to close (0: not yet), and until when it stays open at least. */
type Awake = [i: number, from: number, shut: number, stays: number]
export interface Pages { awake: Awake[]; now: number; him: V3; /** Where his wheel stands. */ foot: V3; /** The tick of the last wave over the whole mountain; how many have opened since he came. */ wave: number; opened: number }

/** Metres from him at which one opens and at which it closes; ticks that takes; metres a second the wave runs down the mountain, and ticks they stay open then. */
const OPENS = 21, SHUTS = 25, UNROLLS = 34, CRUMPLES = 20, RUNS = 24, STAYS = 60 * 17
/** Metres from the eye, for one of size 1, from which on nobody reads what is on it. */
const PLAIN = 40
/** So long after one wave there is no other. */
const REST = 60 * 40
/** The steps of the scale it plays, going up: whoever rides past them plays it. */
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84] as const

/** How far open, 0 to 1; it goes a little too far and comes back. */
function openness([, from, shut]: Awake, tick: number): number {
  const u = clamp((tick - from) / UNROLLS), v = shut ? 1 - clamp((tick - shut) / CRUMPLES) : 1
  return Math.max(0, (1 - (1 - u) ** 3 * Math.cos(u * 5.5)) * v * v * (3 - 2 * v))
}
/** Whoever stands before his wheel is knocked over, and lies on its back until he is off it: 0 it stands, 1 it lies. */
export function knocked({ at, size }: Page, foot: V3): number {
  if (Math.abs(foot[1] - at[1]) > 3) return 0
  const u = clamp((Math.hypot(foot[0] - at[0], foot[2] - at[2]) - HALF[0] * 1.1 * size - 0.7) / 1.5)
  return 1 - u * u * (3 - 2 * u)
}
/** How steep one leans that lies on its back; past that it has no upper edge any more. */
const FLAT = 1.49
/** Where its middle is, and which way it looks: at `him`, as far as it can turn. */
export function frameOf(p: Page, him: V3, open: number, down = 0): Frame {
  const to = Math.atan2(p.at[2] - him[2], him[0] - p.at[0]), turn = clamp(Math.atan2(Math.sin(to - p.out), Math.cos(to - p.out)), -1.15, 1.15) * Math.min(1, open)
  const yaw = p.out + turn, stands = p.lean + (1 - Math.min(1, open)) * (Math.PI / 2 - p.lean), up = stands + Math.max(0, FLAT - stands) * down
  const z: V3 = [Math.cos(yaw) * Math.cos(up), Math.sin(up), -Math.sin(yaw) * Math.cos(up)], x = up > 1.5 ? ([Math.sin(yaw), 0, Math.cos(yaw)] as V3) : unit(cross([0, 1, 0], z)), y = cross(z, x)
  // As a ball it lies on its back, open it stands on its lower edge; knocked over it is pressed flat, or its corners, which curl up, would be half as high as his wheel.
  return { o: add(p.at, [0, 1, 0], (HALF[1] * y[1] * 0.94 * Math.min(1.1, open) * (1 - down) + 0.1 - 0.06 * down) * p.size), x, y, z: mul(z, 1 - 0.85 * down) }
}

/** Row, metres from the middle of the road at which it begins, and metres between two of them. */
const ROWS = [[0, 5.5, 3.6], [1, 9.6, 3.6], [2, 13.8, 4], [3, 6.8, 5.4]] as const
/** Something stands on it; what, is dealt out when all of them lie there. */
const SOMETHING: Drawing = {}
export type Room = readonly (readonly [x: number, z: number, room: number])[]
/** Along the road, on the mountain's side of it and now and then on the other, where there is room; and all over the slopes. `taken`: by something large, it may lean against it; `alive`: by somebody
 * who has to be seen. */
export function* lay(site: Site, taken: Room, alive: Room): Generator<void, Page[], void> {
  const pages: Page[] = [], free = (x: number, z: number, r: number, apart: number): boolean => taken.every(([a, c, q]) => Math.hypot(a - x, c - z) > q * 0.5 + r) && alive.every(([a, c, q]) => Math.hypot(a - x, c - z) > q + 1.6) && pages.every(({ at }) => Math.hypot(at[0] - x, at[2] - z) > apart)
  // Three rows, one above the other as in a theatre, and a loose one on the side where there is nothing: wherever there is a gap between the large things.
  for (const [row, first, apart] of ROWS) for (let d = 34, k = 0; d < 262; d += 1.3, k++) {
    if (k % 40 === 39) yield
    const right = row === 3, road = beside(d)
    for (const more of [0, 0.7, 1.4, 2.1, 2.8, 3.5]) {
      const [x, , z] = beside(d, right ? first + more : -first - more), y = site.land(x, z)
      if (site.road(x, z) < 1.4 || (right ? !clear(bearing(x, z), y) : behind(bearing(x, z), y) || onPaper(x, z, 2.2, y + 3.4)) || !free(x, z, 1.2, apart) || (hollow(x, z) && road[1] - y > 2.5) || outAt(x, z) < TERRACE.r - 3) continue
      // It looks down the road, at whoever comes up. Up in the third row are empty ones too.
      pages.push({ at: [x, y, z], out: locate(road)!.yaw + Math.PI + (right ? 0.5 : -0.6), lean: right ? 0.75 : 0.4 + row * 0.08, seed: pages.length, what: row === 2 && pages.length % 2 ? null : SOMETHING, size: right ? 0.72 : 0.8 })
      break
    }
  }
  const road = pages.length
  // And on both sides of the paper he comes down on, turned to whoever comes from above.
  for (let i = 4; i < 9; i++) for (let k = 0; k < 4; k++) for (const side of [-1, 1]) for (const off of [5.6, 9.6]) {
    const some = dice(i * 41 + k * 7 + side + off), [p, q] = [WAY[i]!, WAY[i + 1]!], u = (k + some * 0.7) / 4, l = Math.hypot(q[0] - p[0], q[2] - p[2]), [gx, gz] = [(q[0] - p[0]) / l, (q[2] - p[2]) / l]
    const [x, z] = [p[0] + (q[0] - p[0]) * u - gz * side * (off + some * 2.2), p[2] + (q[2] - p[2]) * u + gx * side * (off + some * 2.2)], y = site.land(x, z)
    if (site.road(x, z) < 1.6 || behind(bearing(x, z), y) || onPaper(x, z, 2.1, y + 3) || !free(x, z, 1.2, 3.3) || y > 38) continue
    pages.push({ at: [x, y, z], out: Math.atan2(gz, -gx) - side * (0.1 + 0.5 * some), lean: 0.4 + 0.35 * some, seed: pages.length, what: SOMETHING, size: 0.85 })
  }
  // What stands on them is dealt out up the road, over all rows, so that as many others as can be lie between two that are the same.
  // Beside the paper it goes by the layer they lie in, and so back in time.
  const dealt = new Map<string, number>(), seeds = new Map<Drawing, number>()
  for (const { q, d } of pages.map((q, i) => ({ q, d: i < road ? locate(q.at, 40)?.d ?? 0 : 1e3 + i })).sort((a, b) => a.d - b.d)) if (q.what) {
    const { id } = layerAt(d < 1e3 ? beside(d)[1] : q.at[1]), n = dealt.get(id) ?? 0, list = DRAWN[id]
    dealt.set(id, n + 1)
    q.what = list[n % list.length]!
    // The same drawing is the same sheet, creases and all: opening it is drawn by itself, and open it is a copy.
    q.seed = seeds.get(q.what) ?? q.seed
    seeds.set(q.what, q.seed)
  }
  for (const [i, [b, r]] of ([[236, 25.4], [221, 25.6], [205, 25.6]] as const).entries()) {
    const [x, , z] = bear(b, r, 0)
    pages.push({ at: [x, site.land(x, z), z], out: ((b - 90) * Math.PI) / 180 + 1.9, lean: 0.4, seed: 90 + i, what: LAST[i]!, size: 1 })
  }
  for (let i = 0; i < 2600 && pages.length < 380; i++) {
    if (i % 300 === 299) yield
    const b = dice(i * 3 + 9000) * 360, r = Math.sqrt(TERRACE.r ** 2 + dice(i * 3 + 9001) * (FOOT.r ** 2 - TERRACE.r ** 2)), [x, , z] = bear(b, r + 1, 0), y = site.land(x, z)
    // They are large, for whoever sees the mountain from outside: near the road and beside the paper they would hide those with something on them.
    if (site.road(x, z) < 11 || WAY.some((p) => Math.hypot(p[0] - x, p[2] - z) < 17) || !clear(b, y) || river(x, z).d < 16 || hollow(x, z) || outAt(x, z) < TERRACE.r + 5.5 || !free(x, z, 1.2, 4.6)) continue
    pages.push({ at: [x, y, z], out: ((b - 90) * Math.PI) / 180, lean: 0.75, seed: 100 + i, what: null, size: 1.5 + 0.7 * dice(i * 3 + 9002) })
  }
  return pages
}

const twelve = (f: Frame, k: number): number[] => [...f.o, ...mul(f.x, k), ...mul(f.y, k), ...mul(f.z, k)]
const lies: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }

export function pages(site: Site, all: readonly Page[]): void {
  // Those that look alike are copies of one: four balls, four empty sheets, and each drawing once.
  const seen = 210, balls = [0, 1, 2, 3].map((n): Prop => ({ id: `heap.page.ball.${n}`, draw: (s) => leaf(s, lies, n, 0), seen }))
  const sheets = new Map<string, Prop>(), sheetOf = ({ what, seed }: Page): Prop => {
    const key = what ? JSON.stringify(what) : `${seed % 4}`
    let prop = sheets.get(key)
    if (!prop) sheets.set(key, (prop = { id: `heap.page.${sheets.size}`, draw: (s) => leaf(s, lies, what ? seed : seed % 4, 1, what ?? undefined), seen: 260, plain: PLAIN }))
    return prop
  }
  const kinds = [...balls, ...new Set(all.map(sheetOf))], ballOf = (p: Page): Prop => balls[p.seed % 4]!
  /** Where they are as balls: that never changes. */
  const still = all.map((p) => twelve(frameOf(p, p.at, 0), p.size))
  const many = kinds.map((prop) => ({ prop, at: new Float32Array(all.filter((p) => ballOf(p) === prop || sheetOf(p) === prop).length * 12), n: 0 }))
  const manyOf = new Map(many.map((m) => [m.prop, m]))
  /** When they were last asked where they are: those that only turn after him do that every other tick. */
  let shown: { by: Pages; tick: number } | null = null

  const actor: Actor<Pages> = {
    id: 'heap.pages', at: [0, 20, 0], wakes: 125, seen: 260, roams: true,
    begin: () => ({ awake: [], now: 0, him: [0, 7, 160], foot: [0, 7, 160], wave: -REST, opened: 0 }),
    step(me, s) {
      const him = s.fall?.him.at ?? s.ride.at
      // They look at whoever looks at them, and that is not he but somebody a little behind him.
      me.him = add(him, [-Math.cos(s.ride.yaw), 0.2, Math.sin(s.ride.yaw)], 9)
      me.foot = [...s.ride.at]
      me.now = s.tick
      if (due(me, s)) {
        me.wave = s.tick
        say(s, 'bloom', 4, him)
        // From where he is over the whole mountain.
        const up = new Map(me.awake.map((a) => [a[0], a]))
        all.forEach(({ at }, i) => {
          const from = s.tick + 20 + Math.round((Math.hypot(at[0] - him[0], at[1] - him[1], at[2] - him[2]) / RUNS) * 60), a = up.get(i)
          if (a) [a[2], a[3]] = [0, from + STAYS]
          else me.awake.push([i, from, 0, from + STAYS])
        })
      }
      // A third of them each tick: nobody sees that.
      const up = new Set(me.awake.map(([k]) => k))
      for (let i = s.tick % 3; i < all.length; i += 3) {
        const { at } = all[i]!, far = Math.hypot(at[0] - him[0], (at[1] - him[1]) * 1.6, at[2] - him[2])
        if (far > OPENS || up.has(i)) continue
        me.awake.push([i, s.tick, 0, 0])
        // One plays the next step up; not all of them at once.
        if (all[i]!.what) {
          if (me.opened % 3 === 0) say(s, 'leaf', 1, at, 0.5)
          else say(s, 'note', 1, at, 0.34, `bar:${SCALE[Math.min(SCALE.length - 1, Math.floor((at[1] - 8) / 3.1)) - (me.opened % 2 ? 2 : 0)] ?? SCALE[0]}`)
          me.opened++
        }
      }
      let gone = false
      for (const a of me.awake) {
        const { at } = all[a[0]]!
        if (!a[2] && s.tick > Math.max(a[3], a[1] + UNROLLS) && Math.hypot(at[0] - him[0], (at[1] - him[1]) * 1.6, at[2] - him[2]) > SHUTS) {
          a[2] = s.tick + Math.floor(dice(a[0]) * 14)
          if (a[0] % 5 === 0) say(s, 'crrk', 1, at, 0.4)
        }
        gone ||= !!a[2] && s.tick > a[2] + CRUMPLES
      }
      if (gone) me.awake = me.awake.filter(([, , shut]) => !shut || s.tick <= shut + CRUMPLES)
    },
    draw(me, sink, s, shot) {
      const { at: eye } = shot
      for (const a of me.awake) if (moves(a, s.tick)) {
        const u = openness(a, s.tick), p = all[a[0]]!, f = frameOf(p, me.him, u, knocked(p, me.foot))
        // Open it goes by itself when it is before him (draw/way.ts): while it opens it is drawn by hand.
        if (inHisWay(f, [0, 0, 0], [HALF[0] * p.size, HALF[1] * p.size, 0.5 * p.size], shot)) continue
        leaf(sink, f, p.what ? p.seed : p.seed % 4, u, p.what ?? undefined, p.size, Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]) > PLAIN * p.size)
      }
    },
    copies(me): readonly Many[] {
      const since = shown?.by === me ? me.now - shown.tick : -1
      if ((since === 0 || since === 1) && !me.awake.some((a) => moves(a, me.now) || moves(a, me.now - since))) return many.map((m) => ({ ...m, same: true }))
      shown = { by: me, tick: me.now }
      for (const m of many) m.n = 0
      const put = (prop: Prop, at: readonly number[]): void => { const m = manyOf.get(prop)!; m.at.set(at, m.n++ * 12) }
      const awake = new Map(me.awake.map((a) => [a[0], a]))
      all.forEach((p, i) => {
        const a = awake.get(i)
        // Until it stirs it is a ball, and once it is open a sheet; in between it is drawn as it is.
        if (!a || me.now < a[1]) put(ballOf(p), still[i]!)
        else if (!moves(a, me.now)) put(sheetOf(p), twelve(frameOf(p, me.him, 1, knocked(p, me.foot)), p.size))
      })
      return many
    },
  }
  site.actor(actor)
}
/** It opens or closes just now. */
const moves = ([, from, shut]: Awake, tick: number): boolean => tick >= from && (tick < from + UNROLLS || (shut > 0 && tick >= shut))
/** He goes: round the rim, or down on the paper, and it only begins to unroll. Or he is up: for the first time in a while, or he squeaks up there. */
function due(me: Pages, s: State): boolean {
  const down = downOf(s)
  if (down && (down.phase === 'rim' || down.phase === 'paper') && s.tick - down.tick < 3 && s.tick - me.wave > 60) return true
  if (s.ride.at[1] < TERRACE.y - 0.6 || outAt(s.ride.at[0], s.ride.at[2]) > TERRACE.r + 2 || s.fall || s.held) return false
  const since = s.tick - me.wave
  return since > REST || (since > STAYS + 120 && s.moments.some((m) => m.kind === 'squeak' && m.tick === s.tick))
}
