import { add, atIn, box, hex, mul, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, blue, gold, ink, lathe, line, metal, puff, red, sides, tau, white } from '../../../roll/props/kit'
import { inHisWay } from '../../draw/way'
import { toEye } from '../../isle/bubble'
import { pileOf, seatsOf } from '../../isle/pile'
import { stooped, stoops } from '../../isle/stoop'
import { towerOf } from '../../isle/tower'
import { say } from '../../ride'
import { towerHigh } from '../../ride/hats'
import { narrow } from '../../ride/narrow'
import { write } from '../../signs'
import { STUFF, type Actor, type Eye, type RGB, type Shot, type Site, type State, type V3, type World } from '../../types'
import { washed } from './last/wash'
import { along, whereOn } from './road'

// The car wash, CARS ONLY. Two brushes as high as a house: the first shoves him to the right, the second to the left. He comes out
// with foam on everything he has on his head, and a cheese that sparkles. One sees it from before the way out, looking in: from behind him the eye had been in the brushes, and the joke with it
// (a stranger, 2026-12-31). Whoever sits on his hats ducks under the sign, and comes up again behind it with foam on his head.

const FROM = 447, TO = 463, HALF = 4.3, HIGH = 6.4
/** Where each brush stands along the way and beside its middle, and which way it shoves whoever goes clockwise. */
const BRUSHES = [{ s: 451.5, side: -2.15, shove: 1 }, { s: 457.5, side: 2.15, shove: -1 }] as const
const FOAM = 20 * 60, SHINE = 60 * 60
/** So near to the middle of a brush he does not come, in metres; and so fast it pushes him out, in metres a second. */
const THICK = 1.9, PUSHES = 13
/** So many metres over the road are free under the signs, and a little less, for Grandma holds up her parasol; and so far before the first and behind the last one they duck. */
const LOW = HIGH - 0.8, DUCKS = 3.8
/** What takes him along: so far beside the middle he may be, in metres; how fast it runs; how fast it turns him, in radians a tick, and draws him back, by so many metres at the most. */
const BELT = { wide: 0.9, runs: 6, turns: 0.07, pulls: 1 } as const
/** From there on one looks in at him: so far before the way in, until he is so far out of it again. */
const LOOKS = { from: 2.2, to: 5.5 } as const
/** The eye: so far before him and never nearer to the way out than that; so high; and so far to the side on which the last brush is not. */
const EYE = { before: 9.4, out: 1.8, high: 1.5, side: 0.4 } as const
/** Whoever stops before it reads what it says, and he is none: up at the sign he looks, and then at you. So far before it, in metres, and ticks from one to the next. */
const READS = { from: 14, to: 2.5, sign: 12, you: 62, on: 128 } as const
interface WashMe { /** Since when he stands there and reads; -1: he has. */ reads?: number; foam: number; shine: number; inside: boolean; spin: number; fast: number; /** The way he goes through it, clockwise 1: from just before it until he is out. */ way: 0 | 1 | -1; stoop: number; stoopV: number }

export function wash(site: Site): void {
  const mid = along((FROM + TO) / 2)
  const y = site.land(mid.x, mid.z)
  const ground = (s: number, side: number): Frame => {
    const p = along(s, side)
    return turned([p.x, site.land(p.x, p.z), p.z], p.yaw)
  }
  const ends = [ground(FROM, 0), ground(TO, 0)]
  narrow({ x: mid.x, z: mid.z, yaw: mid.yaw, wide: 8.6, long: TO - FROM + 14, low: 4.4 })
  site.draw((s) => {
    for (const f of ends) for (const k of sides) block(s, at(f, [0, HIGH / 2 - 0.4, k * HALF]), [0.42, HIGH / 2 + 0.4, 0.34], blue, 0.08)
    // Walls of glass to both sides, so that one sees him in there.
    for (const k of sides) {
      const [a, b] = ends.map((f) => atIn(f, [0, 0, k * HALF]))
      line(s, turned([0, 0, 0], 0), add(a, [0, 1, 0], 0.55), add(b, [0, 1, 0], 0.55), 0.3, blue, 6)
      for (const u of [0.33, 0.66]) {
        const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
        line(s, turned([0, 0, 0], 0), p, add(p, [0, 1, 0], HIGH), 0.09, white, 6)
      }
    }
  }, { solid: true, floor: 'metal' })
  site.draw((s) => {
    // The roof in stripes, a big sign to both ends, three drops of water over each.
    const [a, b] = ends
    for (let i = 0; i < 8; i++) {
      const [u, v] = [i / 8, (i + 1) / 8]
      const p = (w: number, k: number): V3 => {
        const [q, r] = [atIn(a, [0, HIGH, k * (HALF + 0.3)]), atIn(b, [0, HIGH, k * (HALF + 0.3)])]
        return [q[0] + (r[0] - q[0]) * w, q[1] + (r[1] - q[1]) * w, q[2] + (r[2] - q[2]) * w]
      }
      s.quad(p(u, -1), p(u, 1), p(v, 1), p(v, -1), [0, 1, 0], i % 2 ? white : blue, STUFF.gloss)
      s.quad(p(u, 1), p(u, -1), p(v, -1), p(v, 1), [0, -1, 0], mul(i % 2 ? white : blue, 0.8), 0)
    }
    for (const [f, k] of [[a, -1], [b, 1]] as const) {
      const face = within(f, turned([k * 0.5, HIGH + 0.75, 0], (k * Math.PI) / 2))
      block(s, face, [4.1, 0.95, 0.1], white, 0.12)
      block(s, at(face, [0, 0, -0.06]), [4.3, 1.12, 0.08], blue, 0.14)
      write(s, at(face, [0, 0, 0.1]), 'CARS ONLY', { high: 1.05, colour: red, fat: 0.75, seed: 5 + k })
    }
  }, { seen: 400 })

  const me: Actor<WashMe> = {
    id: 'wash', at: [mid.x, y, mid.z], wakes: 420, seen: 420,
    begin: () => ({ foam: -1e6, shine: -1e6, inside: false, spin: 0, fast: 0.4, way: 0, stoop: 1, stoopV: 0 }),
    step(m, s) {
      const r = s.ride
      const near = Math.hypot(r.at[0] - mid.x, r.at[2] - mid.z) < 24
      m.fast += ((near ? 6 : 0.4) - m.fast) * 0.03
      m.spin += m.fast / 60
      const { s: here, side } = near ? whereOn(r.at[0], r.at[2]) : { s: 0, side: 0 }, under = near && !s.fall && r.kind === 'wheel' && Math.abs(side) < HALF
      stoops(s, m, under && here > FROM - DUCKS && here < TO + DUCKS * 0.4 + (m.way < 0 ? DUCKS * 0.6 : 0) ? LOW - (r.air ? r.at[1] - y : 0) : null)
      if (!under) m.way = 0
      if (!near || s.fall) {
        m.inside = false
        return
      }
      const goes = Math.cos(along(here).yaw - r.yaw) * r.v
      reads(m, s, Math.cos(along(here).yaw - r.yaw) > 0 ? FROM - here : here - TO, side)
      // How far he is behind the way out if he goes on like that.
      if (!m.way && Math.abs(goes) > 1 && here > FROM - LOOKS.from && here < TO + LOOKS.from) m.way = goes > 0 ? (here < FROM + 2 ? 1 : 0) : here > TO - 2 ? -1 : 0
      if (m.way && (m.way * (here - (m.way > 0 ? TO : FROM)) > LOOKS.to || m.way * (here - (m.way > 0 ? FROM : TO)) < -LOOKS.from - 0.5)) m.way = 0
      const inside = here > FROM && here < TO && Math.abs(side) < HALF
      if (inside && !m.inside) say(s, 'wash', 3, r.at, 1, 'in')
      if (!inside && m.inside) {
        m.foam = s.tick
        m.shine = s.tick
        say(s, 'wash', 3, r.at, 1, 'out')
      }
      m.inside = inside
      if (!inside || r.kind !== 'wheel') return
      // As in every car wash it takes him along, and nobody steers: one looks at him from before, where his left is on the right, and whoever steered was behind a brush at once (a stranger, 2026-12-31).
      if (m.way) {
        const p = along(here), off = p.yaw + (m.way < 0 ? Math.PI : 0) - r.yaw, aside = side - Math.max(-BELT.wide, Math.min(BELT.wide, side)), by = -Math.max(-BELT.pulls, Math.min(BELT.pulls, aside)) / 60 * 6
        r.yaw += Math.max(-BELT.turns, Math.min(BELT.turns, Math.atan2(Math.sin(off), Math.cos(off)) * 0.2))
        r.at = [r.at[0] + Math.sin(p.yaw) * by, r.at[1], r.at[2] + Math.cos(p.yaw) * by]
        if (s.input.drive >= 0 && r.v >= 0 && r.v < BELT.runs) r.v += 0.12
      }
      const forth = Math.cos(along(here).yaw - r.yaw) > 0 ? 1 : -1
      for (const b of BRUSHES) {
        // Nobody gets into one: whoever steered into it had stood there as a ghost behind its bristles (a stranger, 2026-12-31).
        const { o } = ground(b.s, b.side), [x, z] = [r.at[0] - o[0], r.at[2] - o[2]], off = Math.hypot(x, z) || 1, out = Math.min(PUSHES / 60, THICK - off)
        if (out > 0 && r.at[1] < y + 4) r.at = [r.at[0] + (x / off) * out, r.at[1], r.at[2] + (z / off) * out]
        const d = Math.abs(here - b.s)
        if (d > 1.9 || r.at[1] > y + 4) continue
        // A soft big shove, stronger in the middle of it, and the tower nods.
        const u = 1 - (d / 1.9) ** 2
        const p = along(here)
        const by = (b.shove * 1.5 * u) / 60
        r.at = [r.at[0] + Math.sin(p.yaw) * by, r.at[1], r.at[2] + Math.cos(p.yaw) * by]
        r.leanV += b.shove * forth * u * 0.028
        r.v *= 1 - 0.004 * u
        if (s.tick % 7 === 0) say(s, 'brush', 1, r.at, u, 'wash')
      }
    },
    draw(m, sink, s, shot, w) {
      const far = Math.hypot(mid.x - shot.at[0], mid.z - shot.at[2])
      if (far < 260) BRUSHES.forEach((b, i) => { const f = ground(b.s, b.side); if (!inHisWay(f, [0, HIGH / 2, 0], [0.8, HIGH / 2, 0.8], shot, 'lives')) brush(sink, f, m.spin * (i ? -1 : 1), [red, gold][i], far) })
      const r = s.ride, near = far < 60 && m.inside ? whereOn(r.at[0], r.at[2]).s : null
      if (near !== null) for (const b of BRUSHES) splashes(sink, ground(b.s, b.side), s.tick, Math.max(0, 1 - Math.abs(near - b.s) / 5), Math.sign(b.side))
      const foam = 1 - (s.tick - m.foam) / FOAM
      if (m.inside || foam > 0) froth(sink, s, m.inside ? 1 : foam, w)
      const shine = 1 - (s.tick - m.shine) / SHINE
      if (shine > 0 && !s.fall && s.ride.kind === 'wheel') sparkle(sink, s, shine, shot)
    },
  }
  site.actor(me)
  site.lens({
    id: 'wash', at: [mid.x, y + 3, mid.z], half: [17, 9, 17], blend: 0,
    eye(s, shape): Eye | null {
      const way = (s.cast.wash as WashMe | undefined)?.way
      if (!way || s.fall || s.ride.kind !== 'wheel') return null
      const { at: him } = s.ride, { s: here } = whereOn(him[0], him[2]), out = way > 0 ? TO : FROM
      // He comes towards it, and once he is near it goes on before him.
      const from = way > 0 ? Math.max(out + EYE.out, here + EYE.before) : Math.min(out - EYE.out, here - EYE.before), p = along(from, EYE.side * -Math.sign(BRUSHES[way > 0 ? 1 : 0].side))
      const eye: V3 = [p.x, site.land(p.x, p.z) + EYE.high, p.z], tall = towerHigh(s), high = 3.6 + tall * Math.min(1, s.stoop ?? 1)
      // He grows as he comes; the lens opens by a few degrees on the way, so slowly that nothing zooms, until all of them are in it who are up again behind the sign.
      const far = Math.hypot(him[0] - eye[0], him[2] - eye[2]), share = 0.62 - 0.26 * Math.min(1, Math.max(0, far / EYE.before - 1))
      const wide = Math.min(1.25, Math.max(0.5, 2 * Math.atan((3.9 + tall) / 2 / (shape < 1 ? share * 0.84 : share) / far)))
      return { at: eye, aim: [him[0], him[1] + high * 0.52 + 0.2, him[2]], up: [0, 1, 0], wide, near: 1, on: [him[0], him[1] + 1.95, him[2]] }
    },
  })
  washed(site, [mid.x, y, mid.z])
}

/** `gap`: metres to the sign he looks at. */
function reads(m: WashMe, s: State, gap: number, side: number): void {
  const r = s.ride, there = r.kind === 'wheel' && gap < READS.from && gap > READS.to && Math.abs(side) < HALF && Math.abs(r.v) < 0.6 && !s.input.drive && !s.held && !s.hang
  if (!there) {
    if (m.reads! > 0 && (s.act?.kind === 'lookUp' || s.act?.kind === 'shrug')) s.act = null
    // Once is enough, until he has been away.
    m.reads = gap > READS.from + 4 || gap < -4 ? undefined : m.reads === undefined ? undefined : -1
    return
  }
  if (m.reads === -1) return
  const t = s.tick - (m.reads ??= s.tick)
  if (t === READS.sign && !s.act) s.act = { kind: 'lookUp', tick: s.tick }
  if (t === READS.you && s.act?.kind === 'lookUp') s.act = { kind: 'shrug', tick: s.tick }
  if (t === READS.on && s.act?.kind === 'shrug') s.act = null
}

/** Bristles in rings, a little crooked, so that one sees it turn. */
function brush(s: Sink, f: Frame, spin: number, c: RGB, far: number): void {
  line(s, f, [0, 0, 0], [0, HIGH, 0], 0.14, metal, 7)
  const n = far > 80 ? 8 : 14
  for (let j = 0; j < 6; j++) {
    const g = at(f, [0, 0.25 + j * 0.98, 0], spin + j * 0.5)
    const c1 = j % 2 ? c : white
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau
      const leaf = at(g, [Math.cos(a) * 0.62, 0.45, Math.sin(a) * 0.62], -a + 0.35, 0, 0.14 * Math.sin(spin * 3 + i))
      box(s, leaf, [0.58, 0.44, 0.045], i % 2 ? c1 : mul(c1, 0.86))
    }
  }
  lathe(s, at(f, [0, 0, 0]), [[0, 0.5], [0.2, 0.42]], ink, 10)
}

/** Whiter than white: in the shade of the roof it had been grey balls (a stranger, 2026-12-31). */
const FOAM_ = mul(hex(0xf4fbff), 1.7)
/** A lump of it: where it lies on what it lies on, beside its middle and over it, and how large it is. */
type Lump = readonly [aside: number, round: number, up: number, size: number]
/** The heap on whoever is on top, as if out of a can; and what sticks to the rim of each hat below. */
const HEAP: readonly Lump[] = [[0, 0, 0.16, 0.46], ...[0, 1, 2, 3, 4, 5].map((i): Lump => [0.48, i * 1.05, 0.02, 0.34 + 0.05 * (i % 2)]), [0.18, 0.6, 0.54, 0.32], [0.2, 2.9, 0.58, 0.28], [0.1, 5, 0.84, 0.23], [0.03, 1, 1.08, 0.13]]
const RIM: readonly Lump[] = [0, 1, 2, 3, 4].map((i): Lump => [0.72, i * 1.26, -0.04 + 0.08 * (i % 3), 0.27 + 0.06 * (i % 2)])

/** Foam on all he has on his head, most of it on whoever is on top. */
function froth(s: Sink, st: State, k: number, w: World): void {
  const seats = seatsOf(w, st), pile = (st.load ? pileOf(w, st) : []).filter(({ me }) => me.does === 'rides').flatMap(({ a }): Frame[] => { const f = seats.get(a.id); return f ? [{ ...f, o: add(f.o, f.y, a.lift.tall - 0.15) }] : [] })
  // Between two hats, on the last of them, and on every head above that. (On the card at the end of a film nobody sits up there: a lump of it had hung over the title.)
  const all = [...towerOf(st), ...pile], wobble = st.tick * 0.05
  all.forEach((f, i) => {
    // On his bare helmet it lies higher and closer together, or it hung over his eyes.
    const top = i === all.length - 1, bare = all.length === 1, o = add(stooped(st, f.o), f.y, bare ? 0.2 : 0), close = bare ? 0.68 : 1
    ;(top ? HEAP : RIM).forEach(([aside_, round, up, size], j) => {
      const aside = aside_ * close
      // It goes lump by lump, the smallest first, and trembles.
      const left = Math.min(1, Math.max(0, k * 1.35 - (j % 5) * 0.07) * 3), r = size * left * (1 + 0.06 * Math.sin(j * 5 + i + wobble))
      if (r > 0.02) puff(s, turned(add(add(add(o, f.y, up * left), f.x, Math.cos(round + i) * aside), f.z, Math.sin(round + i) * aside), round), [r, r * 0.88, r], FOAM_, 8)
    })
  })
  // Bubbles that come off.
  const o = stooped(st, all.at(-1)!.o)
  for (let i = 0; i < 6; i++) {
    const t = ((st.tick / 60) * 0.7 + i / 6) % 1, r = 0.12 * (1 - t) * k + 0.02
    puff(s, turned(add(o, [Math.sin(i * 9 + st.tick * 0.03) * (0.5 + t), 0.4 + t * 2.4, Math.cos(i * 7) * (0.5 + t)]), 0), [r, r, r], FOAM_, 12, 1)
  }
}
/** What a brush throws about while he is at it: `much` of it. */
function splashes(s: Sink, f: Frame, tick: number, much: number, side: number): void {
  for (let i = 0; i < 16; i++) {
    const t = (tick / 34 + i * 0.381) % 1, n = Math.floor(tick / 34 + i * 0.381), a = (n * 2.4 + i * 1.9) % tau, r = 1 + t * 1.9, size = (0.1 + 0.09 * ((i * 7 + n) % 3)) * (1 - t * 0.7) * much
    if (size > 0.02) puff(s, turned(atIn(f, [Math.cos(a) * r, 0.7 + ((i * 5 + n) % 9) * 0.42 + t * 1.5 - t * t * 3.2, Math.sin(a) * r - side * t * 0.6]), a), [size, size, size], FOAM_, 12)
  }
}

/** Stars with four points that come and go round the cheese. */
function sparkle(s: Sink, st: State, k: number, shot: Shot): void {
  const o = st.ride.at
  for (let i = 0; i < 5; i++) {
    const t = (st.tick / 60) * 1.3 + i * 0.37
    const [n, u] = [Math.floor(t), t % 1]
    const a = (n * 2.4 + i * 1.7) % tau
    const p: V3 = [o[0] + Math.cos(a) * 0.95, o[1] + 1 + Math.sin(n * 3.1 + i) * 0.9, o[2] + Math.sin(a) * 0.95]
    const f = toEye(p, shot)
    const r = Math.sin(u * Math.PI) * 0.34 * Math.min(1, k * 4)
    const q = (b: number, l: number): V3 => add(add(add(p, f.z, 0.3), f.x, Math.cos(b) * l), f.y, Math.sin(b) * l)
    s.room(24)
    for (let j = 0; j < 8; j++) {
      const [l1, l2] = j % 2 ? [r * 0.2, r] : [r, r * 0.2]
      for (const v of [add(p, f.z, 0.3), q((j * tau) / 8, l1), q(((j + 1) * tau) / 8, l2)]) s.corner(v[0], v[1], v[2], f.z[0], f.z[1], f.z[2], hex(0xffffe6), STUFF.glow)
    }
  }
}
