import { add, atIn, box, hex, mul, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { at, block, gold, ink, line, metal, puff, red, sides, white } from '../../roll/props/kit'
import { write } from '../../roll/strokes'
import { newWheel } from '../ride/state'
import { say } from '../ride/moments'
import { leaning, toQuat } from '../ride/turns'
import type { Actor, Eye, Frame, RGB, Shot, Site, State, V3, World } from '../types'
import { STUFF } from '../types'
import { HIGH, paintOf, screenOf, WIDE } from './screens'

// The arcade machine: a deleted game that still runs. Two rails lead into a slot at its foot, INSERT COIN, and the cheese is
// the coin. It rattles down inside, he is left standing on the buttons, the picture goes past his shoulder into the glass, and
// the moment `machine` is said, `what` the game. The stream's window opens it. Back again: clonk, the cheese falls out below.
//
//   machine(site, 'trailWest', x, z, yaw)      yaw: the way its screen looks

export type Deleted = 'trailWest' | 'carGame' | 'coneRally' | 'flipLot' | 'lastExit'
interface Coat { side: RGB; trim: RGB; name: readonly string[] }
const COATS: Record<Deleted, Coat> = {
  trailWest: { side: hex(0xb5432f), trim: hex(0xf5c257), name: ['Trail West'] },
  carGame: { side: hex(0xcb824d), trim: hex(0x1dc471), name: ['CAR GAME'] },
  coneRally: { side: hex(0x2374de), trim: hex(0xff6018), name: ['Cone Rally'] },
  flipLot: { side: hex(0x8247b5), trim: hex(0xff6018), name: ['Flip Lot'] },
  lastExit: { side: hex(0x0a7f8f), trim: hex(0xffbd17), name: ['Last Exit'] },
}
/** `in`: the cheese goes in, he climbs up; `plays`: said, and waiting for the window to come back; `out`. */
interface MachineMe { does: 'waits' | 'in' | 'plays' | 'out'; since: number; coins: number; near: number; shake: number }

/** On the ledge before the screen, where he stands; the slot's mouth; and where the cheese comes out, along the way it looks. */
const LEDGE = 2.62, STAND = 1.5, MOUTH = 1.35, OUT = 4.6
const T = { in: 1.5, zoom: 0.7, rests: 0.7, out: 0.9 }
const flash = { by: 0 }

export function machine(site: Site, game: Deleted, x: number, z: number, yaw: number): void {
  const y = site.land(x, z) || 0
  const base = turned([x, y, z], yaw)
  const id = `machine-${game}`
  site.draw((s) => shape(s, base), { solid: 'only', floor: 'metal' })
  const local = (p: V3): V3 => {
    const d: V3 = [p[0] - x, p[1] - y, p[2] - z]
    return [d[0] * base.x[0] + d[2] * base.x[2], d[1], d[0] * base.z[0] + d[2] * base.z[2]]
  }
  const actor: Actor<MachineMe> & { machine: { game: Deleted; base: Frame } } = {
    id, at: [x, y, z], wakes: 90, seen: 240, machine: { game, base },
    begin: () => ({ does: 'waits', since: 0, coins: 0, near: 0, shake: 0 }),
    step(me, s) {
      const r = s.ride
      if (r.kind !== 'wheel') return
      const t = (s.tick - me.since) / 60
      const p = local(r.at)
      me.shake *= 0.9
      if (me.does === 'waits') {
        me.near += ((Math.hypot(p[0], p[2]) < 16 ? 1 : 0) - me.near) * 0.08
        if (s.fall || s.held || s.rail || Math.abs(p[1]) > 1.5 || p[0] < 0 || p[0] > 6.5 || Math.abs(p[2]) > 2.4 || s.tick - me.since < 90) return
        const ahead = Math.cos(r.yaw - yaw)
        if (ahead > -0.5 || r.v < 0.4) return
        // Between the rails it finds the slot: that is what they are for.
        const aim = Math.atan2(-p[2] * 1.2, -(p[0] + 0.4))
        const want = yaw - aim
        r.yaw += Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)) * 0.12
        r.lean *= 0.96
        r.at = add(r.at, base.z, -p[2] * 0.06)
        r.v = Math.max(r.v, 3)
        if (p[0] > MOUTH + 1.2 || Math.abs(p[2]) > 0.7) return
        me.does = 'in'
        me.since = s.tick
        s.held = id
        say(s, 'coin-in', 3, r.at, 1, game)
        return hold(me, s, 0)
      }
      if (me.does === 'in') {
        hold(me, s, t)
        if (t > 0.35 && t < 1.1 && s.tick % 9 === 0) me.shake = 1
        if (t < T.in + T.zoom) return
        say(s, 'machine', 5, at3([0.5, 3.8, 0]), 1, game)
        me.does = 'plays'
        me.since = s.tick
        me.coins++
        return
      }
      if (me.does === 'plays') {
        hold(me, s, T.in + T.zoom)
        if (t < T.rests) return
        me.does = 'out'
        me.since = s.tick
        me.shake = 1.4
        return say(s, 'coin-out', 3, at3([1.4, 0.6, 0]), 1, game)
      }
      // Clonk. It rolls out below, he hops down onto it.
      hold(me, s, 0, t / T.out)
      if (t < T.out) return
      s.fall = null
      s.held = null
      me.does = 'waits'
      me.since = s.tick
      const out = at3([OUT, 0, 0])
      s.ride = { ...newWheel({ at: out, yaw }), radius: r.radius, v: 2, help: 90 }
      say(s, 'up', 1, out)
    },
    draw(me, s, st, shot) {
      const far = Math.hypot(x - shot.at[0], y + 2 - shot.at[1], z - shot.at[2])
      const k = me.shake * Math.sin(st.tick * 1.9)
      const f = me.shake > 0.02 ? within(base, turned([0, me.shake * 0.05, 0], k * 0.012, 0, k * 0.02)) : base
      cabinet(s, f, COATS[game], game, st.tick / 60 + x, far, me)
    },
  }
  site.actor(actor)

  const at3 = (p: V3): V3 => atIn(base, p)
  /** He on the buttons and the cheese inside: a fall that somebody else moves. `down` 0 to 1: on his way back to it. */
  function hold(me: MachineMe, s: State, t: number, down = 0): void {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const was = s.fall
    const from = was?.from ?? { at: r.at, yaw: r.yaw }
    const u = Math.min(1, t / 0.42)
    const start = add(from.at, [0, 1, 0], 2.6)
    const stand = at3([STAND, LEDGE + 0.6, 0])
    let him: V3 = [start[0] + (stand[0] - start[0]) * u, start[1] + (stand[1] - start[1]) * u + 0.8 * 4 * u * (1 - u), start[2] + (stand[2] - start[2]) * u]
    let thing = at3([MOUTH + 0.9 - Math.min(1, t / 0.3) * 1.9, 1, 0])
    let facing = yaw + Math.PI
    if (down > 0) {
      thing = at3([0.4 + (OUT - 0.4) * Math.min(1, down * 1.2), 1, 0])
      const d = Math.max(0, (down - 0.45) / 0.55)
      const on = add(thing, [0, 1, 0], 1.6)
      him = [stand[0] + (on[0] - stand[0]) * d, stand[1] + (on[1] - stand[1]) * d + 0.9 * 4 * d * (1 - d), stand[2] + (on[2] - stand[2]) * d]
      facing = yaw + Math.PI * (1 - d)
    }
    const spin = down > 0 ? down * 3 : t * 6
    s.fall = {
      kind: 'bonk', tick: s.tick - 60, still: s.tick - 30, up: s.tick - 1, heave: 1e9, on: 1e9, wet: false, from,
      him: { at: him, q: toQuat(leaning(facing, 0)), v: [0, 0, 0], w: [0, 0, 0] },
      thing: { at: thing, q: toQuat({ ...leaning(yaw, 0), ...rolled(yaw, spin) }), v: [0, 0, 0], w: [0, 0, 0] },
      alone: { yaw, lean: 0.01, turn: spin, v: 0, coin: 1e9 },
    }
    r.at = add(him, [0, 1, 0], -0.6)
    void me
  }
}
const rolled = (yaw: number, a: number): Pick<Frame, 'x' | 'y' | 'z'> => {
  const f = leaning(yaw, 0)
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return { x: add(mul(f.x, c), f.y, -s), y: add(mul(f.y, c), f.x, s), z: f.z }
}

/** While he stands on the buttons: over his shoulder, and then into the glass. */
export function machineEye(w: World, s: State): Eye | null {
  if (!s.held?.startsWith('machine-')) return null
  const a = w.actors.find((b) => b.id === s.held) as unknown as { machine: { base: Frame } } | undefined
  const me = s.cast[s.held] as MachineMe | undefined
  if (!a || !me) return null
  const f = a.machine.base
  const t = (s.tick - me.since) / 60
  const zoom = me.does === 'in' ? smooth((t - T.in + 0.15) / (T.zoom + 0.1)) : me.does === 'plays' ? 1 : 0
  const [from, to]: [V3, V3] = [[7.4, 5.4, 3.1], [1.05, 3.92, 0]]
  const [aim, glass]: [V3, V3] = [[0.6, 3.1, -0.5], [0.2, 3.92, 0]]
  const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * zoom, a[1] + (b[1] - a[1]) * zoom, a[2] + (b[2] - a[2]) * zoom]
  return { at: atIn(f, mix(from, to)), aim: atIn(f, mix(aim, glass)), up: [0, 1, 0], wide: 0.86 }
}
const smooth = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

// ---- how it looks: 3.2 m wide, 5.3 high, 2.4 deep, looking along +x

/** What one bumps into: two sides, a back, the ledge, and the rails. */
function shape(s: Sink, f: Frame): void {
  const c: RGB = [1, 1, 1]
  for (const k of sides) {
    box(s, at(f, [0.1, 2.6, k * 1.2]), [1.25, 2.6, 0.5], c)
    const [a, b] = rail(k)
    const way = Math.atan2(a[2] - b[2], b[0] - a[0])
    box(s, at(f, [(a[0] + b[0]) / 2, 0.25, (a[2] + b[2]) / 2], way), [Math.hypot(b[0] - a[0], b[2] - a[2]) / 2, 0.3, 0.09], c)
  }
  box(s, at(f, [-0.95, 2.6, 0]), [0.2, 2.6, 1.6], c)
  box(s, at(f, [0.75, LEDGE - 0.12, 0]), [1.0, 0.12, 1.6], c)
}
const rail = (k: number): [V3, V3] => [[MOUTH, 0.42, k * 0.72], [6.2, 0.42, k * 2.05]]

function cabinet(s: Sink, f: Frame, { side, trim, name }: Coat, game: Deleted, t: number, far: number, me: MachineMe): void {
  const dark = mul(side, 0.62)
  // The sides: one outline, cut out twice, like a slice of the whole machine.
  const cut: readonly (readonly [number, number])[] = [[-1.15, 0], [1.35, 0], [1.35, 2.3], [2.05, 2.62], [2.05, 2.86], [0.75, 3.06], [0.42, 4.72], [1.18, 4.86], [1.18, 5.62], [-1.15, 5.62]]
  for (const k of sides) {
    const [a, b] = [k * 1.7, k * 1.52]
    const p = (i: number, z: number): V3 => atIn(f, [cut[i % cut.length][0], cut[i % cut.length][1], z])
    // The outline is not convex: three pieces that are.
    for (const piece of [[0, 1, 2, 5, 6, 9], [2, 3, 4, 5], [6, 7, 8, 9]]) for (let i = 2; i < piece.length; i++) for (const [z, way] of [[a, k], [b, -k]]) {
      const n = mul(f.z, way)
      s.room(3)
      for (const j of [piece[0], piece[i - 1], piece[i]]) s.corner(...p(j, z), ...n, side, STUFF.gloss)
    }
    for (let i = 0; i < cut.length; i++) {
      const [q, r] = [p(i, a), p(i + 1, a)]
      const [u, v] = [p(i + 1, b), p(i, b)]
      const e = [cut[(i + 1) % cut.length][0] - cut[i][0], cut[(i + 1) % cut.length][1] - cut[i][1]]
      const l = Math.hypot(e[0], e[1]) || 1
      s.quad(q, r, u, v, add(mul(f.x, e[1] / l), f.y, -e[0] / l), trim, STUFF.gloss)
    }
    // Lightning down its side, as they all have.
    if (far < 90) for (const [x, y, w] of [[-0.2, 1.1, 0.5], [0.15, 2.1, 0.5], [-0.25, 3.1, 0.42]]) {
      const g = at(f, [x, y, k * 1.712], 0, 0, 0.5)
      s.quad(atIn(g, [-w, -0.62, 0]), atIn(g, [w * 0.4, -0.5, 0]), atIn(g, [w, 0.62, 0]), atIn(g, [-w * 0.4, 0.5, 0]), mul(f.z, k), trim, 0)
    }
  }
  box(s, at(f, [-0.95, 2.75, 0]), [0.18, 2.75, 1.53], dark)
  box(s, at(f, [0, 5.52, 0]), [1.12, 0.08, 1.53], dark)
  // The front below, round the slot; its mouth is dark, with a lip of brass that blinks when somebody comes.
  for (const k of sides) box(s, at(f, [1.2, 1.2, k * 1.11]), [0.13, 1.2, 0.43], dark)
  box(s, at(f, [0.28, 1.2, 0]), [0.06, 1.2, 0.7], ink, STUFF.flat)
  const lit = 0.75 + 0.25 * Math.sin(t * (me.near > 0.5 ? 9 : 2.4))
  const lip = mul(gold, lit)
  for (const k of sides) box(s, at(f, [1.36, 1.2, k * 0.71]), [0.06, 1.24, 0.07], lip, STUFF.glow)
  box(s, at(f, [1.36, 2.42, 0]), [0.06, 0.07, 0.78], lip, STUFF.glow)
  // The ledge with a stick and buttons as big as plates.
  const desk = at(f, [1.42, 2.8, 0], 0, 0, -0.16)
  block(s, desk, [0.68, 0.09, 1.52], dark, 0.04)
  line(s, desk, [0.1, 0.08, 1.05], [0.05 + 0.08 * Math.sin(t * 3), 0.62, 1.05 + 0.08 * Math.cos(t * 2.3)], 0.05, metal, 6)
  puff(s, at(desk, [0.05 + 0.08 * Math.sin(t * 3), 0.66, 1.05 + 0.08 * Math.cos(t * 2.3)]), [0.16, 0.16, 0.16], red, 9, 1)
  for (const [i, z] of [-1.1, -0.68, 0.56].entries()) puff(s, at(desk, [0.12 - 0.12 * (i % 2), 0.09, z]), [0.17, 0.09, 0.17], [red, gold, white][i], 9, 1)
  // The glass leans back a little.
  const glass = at(f, [0.56, 3.92, 0], Math.PI / 2, 0, 0)
  const lean = within(glass, turned([0, 0, 0], 0, -0.17))
  box(s, at(lean, [0, 0, -0.09]), [1.53, 0.93, 0.05], ink)
  if (far < 130) squares(s, lean, screenOf(game, t + 0), far < 30 ? 1 : 1)
  else s.quad(atIn(lean, [-1.36, -0.85, 0]), atIn(lean, [1.36, -0.85, 0]), atIn(lean, [1.36, 0.85, 0]), atIn(lean, [-1.36, 0.85, 0]), lean.z, trim, STUFF.glow)
  // The board over it is lit from behind.
  const board = at(f, [1.2, 5.24, 0], Math.PI / 2)
  s.quad(atIn(board, [-1.5, -0.34, 0]), atIn(board, [1.5, -0.34, 0]), atIn(board, [1.5, 0.34, 0]), atIn(board, [-1.5, 0.34, 0]), board.z, me.coins ? hex(0xfff0a8) : white, STUFF.glow)
  if (far < 110) {
    write(s, { ...board, o: atIn(board, [0, 0, 0.012]) }, name, 0.066, dark, 0.52)
    write(s, at(f, [1.46, 2.62, 0], Math.PI / 2, 0.2), ['insert coin'], 0.032, white, 0.5)
  }
  // A lamp on its head: it stays on when its game was played to the end.
  puff(s, at(f, [0.3, 5.66, 0]), [0.24, 0.26, 0.24], me.coins ? hex(0x6bff8c) : hex(0x9aa3b8), 10, me.coins ? STUFF.glow : 1)
  for (const k of sides) {
    const [a, b] = rail(k)
    line(s, f, a, b, 0.07, gold, 7)
    for (const u of [0.02, 0.5, 0.98]) line(s, f, [a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u], [a[0] + (b[0] - a[0]) * u, 0.42, a[2] + (b[2] - a[2]) * u], 0.05, metal, 5)
    puff(s, at(f, b), [0.13, 0.13, 0.13], red, 8, 1)
  }
  void flash
}

/** The picture as squares that shine, those of one colour in a row as one. */
function squares(s: Sink, f: Frame, p: Uint8Array, _k: number): void {
  const [w, h] = [2.72 / WIDE, 1.7 / HIGH]
  for (let j = 0; j < HIGH; j++) for (let i = 0; i < WIDE;) {
    const c = p[j * WIDE + i]
    let e = i + 1
    while (e < WIDE && p[j * WIDE + e] === c) e++
    const [x0, x1, y0, y1] = [i * w - 1.36, e * w - 1.36, 0.85 - (j + 1) * h, 0.85 - j * h]
    s.quad(atIn(f, [x0, y0, 0]), atIn(f, [x1, y0, 0]), atIn(f, [x1, y1, 0]), atIn(f, [x0, y1, 0]), f.z, paintOf(c), STUFF.flat)
    i = e
  }
}
export type { Shot }
