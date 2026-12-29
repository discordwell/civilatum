import { dice } from '../../deadwatch/ending/mesh'
import { say } from '../ride'
import type { Actor, Car, Loose, LooseKind, Site, State, V3, Wheel, World } from '../types'

// Whoever runs into a title goes through it, and a sign he hits flies over his head. Left to themselves big light things are pushed
// along before him like snow before a plough: the first touch sends them off faster than he comes.

/** For so many ticks nobody is sent off again. */
const AGAIN = 45
/** Slower than this he only shoves. */
const SLOW = 2.5

const ways = (r: Wheel | Car) => ({ c: Math.cos(r.yaw), n: Math.sin(r.yaw), way: Math.sign(r.v) || 1 })
const touches = (r: Wheel | Car, at: V3, { half }: LooseKind) =>
  Math.hypot(at[0] - r.at[0], at[2] - r.at[2]) < Math.max(half[2], half[0]) + (r.kind === 'car' ? 4 : 1.8) && Math.abs(at[1] - r.at[1] - 1.6) < half[1] + 2
/** Which loose thing of the map each of these is. */
const numbers = (w: World, things: readonly { kind: LooseKind; at: V3 }[]) =>
  things.map(({ kind, at }) => w.loose.findIndex((l) => l.kind === kind && l.at.every((v, k) => Math.abs(v - at[k]) < 1e-6)))

/** Up, aside and ahead, the nearer to his way the more. `came`: how fast he was. Says how near, 0 to 1. */
function send(l: Loose, s: State, came: number, more = 0): number {
  const { c, n, way } = ways(s.ride)
  const aside = (l.at[0] - s.ride.at[0]) * n + (l.at[2] - s.ride.at[2]) * c
  const [a, b, e] = [1, 2, 3].map((k) => dice(l.i * 11 + s.tick + k * 17) * 2 - 1)
  const side = Math.abs(aside) > 0.5 ? Math.sign(aside) : a > 0 ? 1 : -1
  const near = Math.max(0.25, 1 - Math.max(0, Math.abs(aside) - 3) / 14)
  const [on, out, up] = [came * (1.05 * near + 0.22 + a * 0.08), side * (7.2 + came * 0.26 * near + b), 5 + near * (3.4 + came * 0.24) + e * 0.6 + more]
  l.v = [c * way * on + n * out, up, -n * way * on + c * out]
  l.w = [a * 3 + c * side * 2.6, b * 2.6, e * 3 - n * side * 2.6]
  l.quiet = 0
  return near
}

interface Kick {
  /** The tick at which each was sent off last. */
  hit: number[]
  /** How fast he came, where, and when. */
  came: number
  at: V3
  since: number
}
/** Metres a second a title costs at most, and for how many ticks that holds. */
const COSTS = 2.5, HOLDS = 75
/** Of a title in very many pieces only those go that are so near. */
const NEAR = 8

/** A title: one touch and all of it goes, a moment later the farther away it stands. Says 'letter' for each, and `what` is its place in the word: one could make a note of it. */
export function kicked(id: string, letters: readonly { kind: LooseKind; at: V3; char: string }[]): Actor<Kick> {
  const mid = [0, 1, 2].map((k) => letters.reduce((m, l) => m + l.at[k] / letters.length, 0)) as unknown as V3
  const all = letters.length <= 40
  let known: World | null = null, ids: number[] = []
  return {
    id, at: mid, wakes: 160, seen: 0,
    begin: () => ({ hit: letters.map(() => -999), came: 0, at: mid, since: -999 }),
    step(me, s, w) {
      const r = s.ride
      if (known !== w) [known, ids] = [w, numbers(w, letters)]
      const { c, n, way } = ways(r), fast = Math.abs(r.v)
      if (s.tick - me.since > HOLDS) me.came = fast
      const moved = new Map(s.loose.map((l) => [l.i, l]))
      if (s.tick - me.since > HOLDS && me.came > SLOW && letters.some(({ kind }, i) => {
        const l = moved.get(ids[i])
        return l && !l.quiet && touches(r, l.at, kind)
      })) {
        me.since = s.tick
        me.at = r.at
      }
      const gone = s.tick - me.since
      letters.forEach(({ kind, char }, i) => {
        let l = moved.get(ids[i])
        const at = l?.at ?? letters[i].at
        const far = Math.hypot(at[0] - me.at[0], at[2] - me.at[2])
        const first = gone < 60 && s.tick - me.hit[i] > HOLDS && gone >= (far - 5) * 1.4 && (all || far < NEAR)
        const again = l && !l.quiet && s.tick - me.hit[i] > AGAIN && me.came > SLOW && ((at[0] - r.at[0]) * c - (at[2] - r.at[2]) * n) * way > 0 && touches(r, at, kind)
        if (!first && !again) return
        if (!l) s.loose.push(l = { i: ids[i], at, q: w.loose[ids[i]].q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
        // Who stands on another goes faster, or he would hold him down.
        const near = send(l, s, me.came, Math.max(0, at[1] - r.at[1] - kind.half[1]) * 0.7)
        me.hit[i] = s.tick
        say(s, 'letter', near > 0.9 ? 2 : 1, at, Math.min(1, (me.came / 14) * near), char ? String(i) : 'sticker')
      })
      if (gone > HOLDS || s.fall) return
      if (fast < me.came - COSTS) r.v += way * Math.min(0.5, me.came - COSTS - fast)
      if (r.kind === 'wheel') r.help = Math.max(r.help, 20)
    },
    draw() {},
  }
}

interface Whack { fast: number; hit: Record<string, number> }
const lists = new WeakMap<Site, { kind: LooseKind; at: V3 }[]>()
/** One that stands by itself and can be knocked over: what is hit goes over his head and hardly slows him. One actor sees to all of a place's. */
export function whacked(site: Site, id: string, kind: LooseKind, at: V3) {
  const old = lists.get(site)
  if (old) return void old.push({ kind, at })
  const all = [{ kind, at }]
  lists.set(site, all)
  let known: World | null = null, mine = new Set<number>()
  site.actor<Whack>({
    id: `signs of ${id}`, at, wakes: 400, seen: 0,
    begin: () => ({ fast: 0, hit: {} }),
    step(me, s, w) {
      if (known !== w) [known, mine] = [w, new Set(numbers(w, all))]
      const { c, n, way } = ways(s.ride)
      for (const l of s.loose) {
        if (l.quiet || !mine.has(l.i) || me.fast < SLOW || s.tick - (me.hit[l.i] ?? -999) < AGAIN || s.fall) continue
        const { kind } = w.loose[l.i]
        if (((l.at[0] - s.ride.at[0]) * c - (l.at[2] - s.ride.at[2]) * n) * way < 0 || !touches(s.ride, l.at, kind)) continue
        send(l, s, me.fast)
        me.hit[l.i] = s.tick
        s.ride.v = way * me.fast * 0.9
        if (s.ride.kind === 'wheel') s.ride.help = Math.max(s.ride.help, 12)
        say(s, 'whack', 2, l.at, Math.min(1, me.fast / 16), kind.noise)
      }
      me.fast = Math.abs(s.ride.v)
    },
    draw() {},
  })
}
