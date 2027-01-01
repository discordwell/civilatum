import { add, clamp, mix3, mul, smooth, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { through } from '../../../cast/craft/clay'
import { BEHIND, weasel as draws, type Weasel } from '../../../cast/figures/weasel'
import { roll } from '../../../ride/dice'
import { say } from '../../../ride/moments'
import type { Site, State } from '../../../types'

// A weasel lives in the wall. A head comes out of a joint, looks to one side and to the other and at him, is gone, and looks out of another one before anybody could have run there. Then it comes out and goes over to
// the next hole, more of it and more of it and still more, and while its tail is still in the first and its nose in the second it looks out of a third. How many there are nobody has found out. When he squeaks he is
// answered, once, from where nobody is; and then the weasel looks there too.

type Does = 'in' | 'peeks' | 'posts' | 'bridges'
export interface Den {
  does: Does
  since: number
  /** So many ticks what it does lasts, and from which tick on it does something again. */
  lasts: number; next: number
  /** The hole it is at, the one it goes to, and the one it cannot be at. */
  a: number; b: number; c: number
  /** How often it still looks out at once, somewhere else; and what comes after all that. */
  more: number; turn: number
  /** Which way its nose points, and how far its head is tipped. */
  nose: V3; tips: number
  /** Which way it looks first. */
  side: 1 | -1
  /** The tick in which he is answered, 0: he is not; and from where. */
  told: number; voice: number
}
/** Metres within which it takes an interest in him, and within which he is too near, if he is fast. */
const SEES = 46, NEAR = 6.5, FAST = 4
/** What comes after what. */
const PLAY: readonly Does[] = ['peeks', 'bridges', 'peeks', 'posts', 'bridges', 'posts']
/** How far its head is out when it looks out of a hole, and when it stands upright. */
const OUT = 0.78, HIGH = 2.05
/** Over a gap: ticks until it sets out, how long it looks at him when it is half across, how long it hangs there with its tail in one hole and its nose in the other, and how long the tail takes. */
const SETS = 40, HALF = 34, HANGS = 104, SNAPS = 22
/** Metres a tick, across. */
const RUNS = 0.085
/** So far into the second hole its head goes: until one sees nothing of it. */
const IN = 1.9

const away = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** A line with its length: `at` so many metres from where it leaves the first hole, less than nothing inside. */
interface Line { at(d: number): V3; long: number }
const N = 72
function measured(points: readonly V3[], hole: number): Line {
  const p = through(points), all = Array.from({ length: N + 1 }, (_, i) => p(i / N)), far = [0]
  for (let i = 1; i <= N; i++) far.push(far[i - 1]! + away(all[i]!, all[i - 1]!))
  const zero = far[Math.round((hole / (points.length - 1)) * N)]!, long = far[N]! - zero
  return {
    long,
    at(d) {
      const x = d + zero
      if (x <= 0) return add(all[0]!, unit(sub(all[1]!, all[0]!)), x)
      if (x >= far[N]!) return add(all[N]!, unit(sub(all[N]!, all[N - 1]!)), x - far[N]!)
      let lo = 0, hi = N
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (far[m]! <= x) lo = m; else hi = m }
      return mix3(all[lo]!, all[hi]!, (x - far[lo]!) / (far[hi]! - far[lo]! || 1))
    },
  }
}

/** A weasel in the wall. `holes`: its doors, as high over the sill as the middle of it is when it lies there (0.3 m), and the way each looks out. */
export function weasel(site: Site, id: string, holes: readonly { at: V3; yaw: number }[]): void {
  const n = holes.length, mid = [0, 1, 2].map((k) => holes.reduce((sum, h) => sum + h.at[k]! / n, 0)) as unknown as V3
  const outOf = holes.map(({ yaw }): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)])
  const by = (i: number, out: number, up = 0): V3 => add(add(holes[i]!.at, outOf[i]!, out), [0, 1, 0], up)
  const lines = new Map<string, Line>(), made = (key: string, make: () => Line): Line => { let l = lines.get(key); if (!l) lines.set(key, (l = make())); return l }
  /** Straight out, and upright on the sill, leaning out a little, for over it there are stones as well. */
  const straight = (i: number): Line => made(`o${i}`, () => measured([by(i, -4), by(i, -2), by(i, 0), by(i, 1, 0.06), by(i, 2, 0.1)], 2))
  const upright = (i: number): Line => made(`u${i}`, () => measured([by(i, -4), by(i, -2), by(i, -0.3, 0.02), by(i, 0.06, 0.28), by(i, 0.22, 0.95), by(i, 0.46, 1.85), by(i, 0.7, 3)], 2))
  /** From one to the other, a little away from the stones, and hanging through. The second hole is 4 m before its end. */
  const over = (a: number, b: number): Line => made(`${a}-${b}`, () => {
    const h = add(mul(add(holes[a]!.at, holes[b]!.at), 0.5), unit(add(outOf[a]!, outOf[b]!)), 1.45)
    return measured([by(a, -4), by(a, -2), by(a, 0), mix3(by(a, 1.05, 0.05), h, 0.2), add(h, [0, 1, 0], -0.75), mix3(by(b, 1.05, 0.1), h, 0.2), by(b, 0), by(b, -2), by(b, -4)], 2)
  })
  const others = (...not: number[]): number[] => holes.map((_, i) => i).filter((i) => !not.includes(i))
  const pick = (s: State, from: readonly number[]): number => from[Math.floor(roll(s) * from.length)] ?? 0
  /** Ticks it takes across. */
  const across = (a: number, b: number): number => Math.round((over(a, b).long - 4 + IN - OUT) / RUNS)

  function begins(me: Den, does: Does, a: number, s: State, lasts: number): void {
    Object.assign(me, { does, a, since: s.tick, lasts, nose: outOf[a], tips: 0, side: roll(s) < 0.5 ? 1 : -1 })
    say(s, 'weasel-out', 1, holes[a]!.at, 0.5)
  }
  function plays(me: Den, s: State): void {
    const what = n < 2 ? 'peeks' : PLAY[me.turn++ % PLAY.length]!, a = pick(s, others(me.a))
    if (what === 'bridges') {
      const b = others(a).sort((p, q) => away(holes[p]!.at, holes[a]!.at) - away(holes[q]!.at, holes[a]!.at))[0]!
      const rest = others(a, b)
      Object.assign(me, { b, c: rest.length ? pick(s, rest) : -1 })
      begins(me, what, a, s, SETS + across(a, b) + HALF + HANGS + SNAPS)
    } else if (what === 'posts') begins(me, what, a, s, 236)
    else { me.more = n > 1 ? 2 : 0; begins(me, what, a, s, 62 + Math.round(roll(s) * 20)) }
  }
  /** Where its head is now, how long it has made itself, whether it is on its way, and how far it hangs through in the middle, in metres, once both its ends have a hold. */
  function goes(me: Den, t: number): { line: Line; head: number; long: number; runs: number; sags: number } {
    const left = me.lasts - t
    if (me.does === 'bridges') {
      const line = over(me.a, me.b), far = line.long - 4 + IN, half = (far + OUT) / 2, first = Math.round((half - OUT) / RUNS), u = t - SETS
      let head = OUT * smooth(t / 7), runs = 0
      if (u > 0) { head = OUT + (half - OUT) * smooth(u / first) ; runs = u < first ? 1 : 0 }
      if (u > first + HALF) { const k = (u - first - HALF) / (across(me.a, me.b) - first); head = half + (far - half) * smooth(k); runs = k < 1 ? 1 : 0 }
      // Its tail stays where it is until its nose has found a hold. Then it comes after, all of it at once.
      const gone = clamp(1 - left / SNAPS), end = -0.4 + (far + 0.6) * gone ** 2.4
      head += 2.6 * smooth(gone * 1.4)
      return { line, head, long: Math.max(1, (head - end) / BEHIND), runs, sags: 0.55 * smooth((SNAPS + HANGS - left) / 46) * (1 - gone) }
    }
    const back = 1 - smooth(1 - left / 5)
    if (me.does === 'posts') {
      // Up like a post; down, for something was there; and up again, higher than before.
      const up = OUT + (HIGH - OUT) * smooth((t - 26) / 22) - 1.0 * smooth((t - 112) / 5) * (1 - smooth((t - 134) / 16)) + 0.62 * smooth((t - 140) / 26)
      const head = up * smooth(t / 7) * (1 - smooth(1 - left / 11))
      return { line: upright(me.a), head, long: 1 + 0.2 * smooth((t - 140) / 26), runs: 0, sags: 0 }
    }
    const v = clamp(t / 6)
    return { line: straight(me.a), head: (OUT + 0.12 * Math.sin(v * Math.PI)) * smooth(v) * back, long: 1, runs: 0, sags: 0 }
  }
  /** What it looks at. */
  function sees(me: Den, t: number, s: State): V3 | null {
    const him = add(s.fall?.him.at ?? s.ride.at, [0, 2.6, 0]), h = holes[me.a]!.at, o = outOf[me.a]!, beside: V3 = [-o[2] * me.side, 0.05, o[0] * me.side]
    if (me.told && s.tick > me.told + 7 && s.tick < me.told + 58) return holes[me.voice]!.at
    if (me.does === 'bridges') {
      const u = t - SETS, first = Math.round(((over(me.a, me.b).long - 4 + IN + OUT) / 2 - OUT) / RUNS)
      return t < 10 ? null : t < 24 ? him : u < first ? (t < SETS ? holes[me.b]!.at : null) : u < first + HALF ? him : null
    }
    return t < 5 ? null : t < 16 ? add(h, add(o, beside, 1.2), 5) : t < 28 ? add(h, add(o, beside, -1.2), 5) : him
  }

  site.actor<Den>({
    id, at: mid, wakes: 90, seen: 120, roams: true, hears: 34, where: () => mid,
    begin: () => ({ does: 'in', since: 0, lasts: 0, next: 0, a: 0, b: 0, c: -1, more: 0, turn: 0, nose: outOf[0]!, tips: 0, side: 1, told: 0, voice: 0 }),
    heard(me, s) {
      if (me.told || n < 2) return
      me.told = s.tick + 34
      if (me.does === 'in') { me.more = 0; begins(me, 'peeks', pick(s, others(me.a)), s, 130) } else if (me.does !== 'bridges') me.lasts = Math.max(me.lasts, s.tick - me.since + 130)
      const from = me.does === 'bridges' ? others(me.a, me.b, me.c) : others(me.a)
      me.voice = (from.length ? from : others(me.a)).sort((p, q) => away(holes[q]!.at, holes[me.a]!.at) - away(holes[p]!.at, holes[me.a]!.at))[0]!
    },
    step(me, s) {
      const him = s.fall?.him.at ?? s.ride.at, far = away(mid, him), fast = s.fall ? 8 : Math.abs(s.ride.v), t = s.tick - me.since
      if (me.told && s.tick === me.told) say(s, 'weasel-squeaks', 3, holes[me.voice]!.at)
      if (me.told && s.tick > me.told + 150) me.told = 0
      if (me.does === 'in') {
        if (far < SEES && s.tick >= me.next) plays(me, s)
        return
      }
      // Too near and too fast: gone, before one has seen it go. Half across there is no way back.
      if (me.does !== 'bridges' && away(holes[me.a]!.at, him) < NEAR && fast > FAST && t < me.lasts - 5) { me.lasts = t + 4; me.more = 0 }
      if (me.does === 'bridges' && t === me.lasts - SNAPS + 6) say(s, 'weasel-snaps', 2, holes[me.b]!.at)
      if (t >= me.lasts) {
        if (me.does === 'bridges') me.a = me.b
        if (me.more > 0 && far < SEES + 10) { me.more--; return begins(me, 'peeks', pick(s, others(me.a)), s, (me.more ? 40 : 84) + Math.round(roll(s) * 16)) }
        Object.assign(me, { does: 'in', next: s.tick + 40 + Math.round(roll(s) * 90) })
        return
      }
      // Its head jerks round, and stands.
      const g = goes(me, t), at = g.line.at(g.head), ahead = unit(sub(g.line.at(g.head + 0.25), g.line.at(g.head - 0.1))), to = sees(me, t, s), way = to ? unit(sub(to, at)) : ahead
      const turned = way[0] * ahead[0] + way[1] * ahead[1] + way[2] * ahead[2], want = turned < -0.25 && me.does !== 'posts' ? unit(add(way, ahead, -turned + 0.05)) : way
      me.nose = unit(mix3(me.nose, want, g.runs ? 0.5 : 0.27))
      me.tips += ((to && t > 40 ? 0.34 * Math.sin(Math.floor((s.tick + me.since) / 46) * 2.4) : 0) - me.tips) * 0.2
    },
    draw(me, sink, s, shot) {
      if (me.does === 'in' || away(mid, shot.at) > 130) return
      const t = s.tick - me.since, { line, head, long, runs, sags } = goes(me, t), o = outOf[me.a]!, shut = blink(s.tick / 60, 5), answered = me.told && s.tick > me.told + 7 && s.tick < me.told + 58
      // It runs in waves; and hangs like a rope on which somebody breathes.
      const lies = (l: Line, h: number, wave = 0, sag = 0) => (d: number): V3 => {
        const p = l.at(h - d), y = wave * Math.sin((d * 2.3) / Math.sqrt(long) + s.tick * 0.42) * smooth(d * 2) - sag * Math.sin(clamp((h - d) / (l.long - 4)) * Math.PI) * (1 + 0.09 * Math.sin(s.tick * 0.11))
        return [p[0], p[1] + y, p[2]]
      }
      const pose: Weasel = { line: lies(line, head, 0.11 * runs, sags), long, looks: me.nose, tips: me.tips, mien: { shut: answered ? 0 : shut } }
      if (me.does === 'bridges') draws(sink, { ...pose, fore: runs ? -0.5 : -1.25, hind: -1.3, step: runs ? s.tick * 0.055 : 0 })
      else if (me.does === 'posts') draws(sink, { ...pose, fore: -1.02 + 0.08 * Math.sin(s.tick * 0.09), hind: 0.55, up: (d) => { const [a, b] = [line.at(head - d - 0.1), line.at(head - d + 0.1)], y = clamp((b[1] - a[1]) / 0.2); return add([0, 1 - y + 0.02, 0], o, -y) } })
      else draws(sink, { ...pose, fore: 0.35 })
      // And there it is once more, where it cannot be.
      const again = t - (me.lasts - SNAPS - HANGS + 20)
      if (me.does === 'bridges' && me.c >= 0 && again > 0 && again < HANGS - 14) {
        const h = OUT * smooth(again / 6) * (1 - smooth((again - HANGS + 20) / 5)), him = add(s.fall?.him.at ?? s.ride.at, [0, 2.6, 0]), at = by(me.c, h), first = add(outOf[me.c]!, unit(sub(holes[me.a]!.at, at)), 1.2)
        const to = unit(sub(him, at)), nose = again < 22 ? unit(mix3(outOf[me.c]!, first, smooth((again - 6) / 5))) : unit(mix3(unit(first), to, smooth((again - 22) / 6)))
        draws(sink, { line: lies(straight(me.c), h), looks: nose, tips: 0.3 * smooth((again - 40) / 6), fore: 0.35, mien: { shut: blink(s.tick / 60 + 1.3, 6) } })
      }
    },
  })
}
