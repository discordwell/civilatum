import { add, atIn, box, hex, mul, turned, unit, within, type Sink } from '../../deadwatch/ending/mesh'
import { at, block, gold, ink, line, metal, puff, red, sides, tri, white } from '../../roll/props/kit'
import { write } from '../signs'
import { newWheel } from '../ride/state'
import { say } from '../ride/moments'
import { spin } from '../../roll/cheese'
import { drawWheel } from '../hero/wheel'
import type { Actor, Eye, Frame, RGB, Site, State, V3, World } from '../types'
import { STUFF } from '../types'
import { HIGH, paintOf, screenOf, WIDE } from './screens'

// The arcade machine: a deleted game that still runs. Two rails lead into a slot at its foot, INSERT COIN, and the cheese is
// the coin. It rattles down inside, he is left standing on the buttons, the picture goes past his shoulder into the glass, and
// the moment `machine` is said, `what` the game, and Arcade.tsx plays it over all of the picture. Back again: clonk, the cheese falls out below.
//
//   machine(site, 'trailWest', x, z, yaw)      yaw: the way its screen looks

export type Deleted = 'trailWest' | 'carGame' | 'coneRally' | 'flipLot' | 'lastExit'
/** In this one is no other game, but the beach it stands on, the other way round (places/coast/mice.ts). */
type Coin = Deleted | 'flamingo'
interface Coat { side: RGB; trim: RGB; name: string }
const COATS: Record<Coin, Coat> = {
  trailWest: { side: hex(0xb5432f), trim: hex(0xf5c257), name: 'Trail West' },
  carGame: { side: hex(0xcb824d), trim: hex(0x1dc471), name: 'CAR GAME' },
  coneRally: { side: hex(0x2374de), trim: hex(0xff6018), name: 'Cone Rally' },
  flipLot: { side: hex(0x8247b5), trim: hex(0xff6018), name: 'Flip Lot' },
  lastExit: { side: hex(0x0a7f8f), trim: hex(0xffbd17), name: 'Last Exit' },
  flamingo: { side: hex(0xff4594), trim: hex(0x35d3cb), name: 'FLAMINGO' },
}
/** `in`: the cheese goes in, he climbs up; `plays`: said, and waiting for the window to come back; `out`. */
export interface MachineMe {
  does: 'waits' | 'in' | 'plays' | 'out'
  since: number
  coins: number
  near: number
  shake: number
  /** Where the cheese was when it found the slot. */
  from: V3
  /** How often its game was won in there: the next one is another round, and its lamp stays on. */
  wins: number
  /** How much higher the ground is where the cheese comes out. */
  rise: number
  /** Somebody plays in it (Arcade.tsx); and the game's picture lies over all of the island. */
  open: boolean
  covers: boolean
  /** The game he plays in there, as far as it is, so that it is saved and waits with everything else; and the keys pressed for it since its last picture. */
  round: State | null
  typed: string[]
}
const idOf = (game: Coin): string => `machine-${game}`
const GAMES: readonly Deleted[] = ['trailWest', 'carGame', 'coneRally', 'flipLot', 'lastExit']
/** The machine he is in, if he is in one. */
export function played(s: State): { game: Deleted; me: MachineMe } | null {
  for (const game of GAMES) {
    const me = s.cast[idOf(game)] as MachineMe | undefined
    if (me?.does === 'plays' && s.held === idOf(game)) return { game, me }
  }
  return null
}
/** A key that went down is the machine's while he plays in it, and Esc his way out. False: he is not in one. */
export function typeInside(s: State, key: string): boolean {
  const at = s.inside && played(s)
  if (!at) return false
  if (key === 'Escape') stepOut(s)
  else at.me.typed.push(key)
  return true
}
/** He stands on the buttons again, and the round is over. */
export function stepOut(s: State, won = false): void {
  const me = played(s)?.me
  // Once: its last picture is still there for a frame, and would win again.
  if (!me?.open) return
  s.inside = false
  Object.assign(me, { open: false, covers: false, wins: me.wins + Number(won), round: null, typed: [] })
}

/** On the ledge before the screen, where he stands; the slot's mouth; and where the cheese comes out, along the way it looks. */
const LEDGE = 2.62, STAND = 1.5, MOUTH = 1.35, OUT = 4.6
const T = { in: 1.5, zoom: 0.7, rests: 1.1, out: 0.9 }

export function machine(site: Site, game: Coin, x: number, z: number, yaw: number): void {
  const y = site.land(x, z) || 0
  const base = turned([x, y, z], yaw)
  const id = idOf(game)
  site.draw((s) => shape(s, base), { solid: 'only', floor: 'metal' })
  const actor: Actor<MachineMe> & { machine: { game: Coin; base: Frame } } = {
    id, at: [x, y, z], wakes: 90, seen: 240, machine: { game, base },
    begin: () => ({ does: 'waits', since: 0, coins: 0, near: 0, shake: 0, from: [0, 0, 0], wins: 0, rise: 0, open: false, covers: false, round: null, typed: [] }),
    step(me, s, w) {
      const r = s.ride
      if (r.kind !== 'wheel') return
      const t = (s.tick - me.since) / 60
      const p = at3In(base, r.at)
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
        me.from = r.at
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
        hold(me, s, 9)
        if (t < T.rests || me.open) return
        me.does = 'out'
        me.since = s.tick
        me.shake = 1.4
        return say(s, 'coin-out', 3, at3([1.4, 0.6, 0]), 1, game)
      }
      // Clonk. It rolls out below, he hops down onto it, and the ground there may be higher than the one the machine stands on.
      const [x1, y1, z1] = at3([OUT, 0, 0])
      const out: V3 = [x1, w.solid.under(x1, y1 + 2, z1)?.y ?? y1, z1]
      me.rise = out[1] - y
      hold(me, s, 9, Math.max(0.001, t / T.out))
      if (t < T.out) return
      s.foot = s.act = null
      s.held = null
      me.does = 'waits'
      me.since = s.tick
      s.ride = { ...newWheel({ at: out, yaw }), radius: r.radius, v: 2, help: 90 }
      say(s, 'up', 1, out)
    },
    draw(me, s, st, shot) {
      const far = Math.hypot(x - shot.at[0], y + 2 - shot.at[1], z - shot.at[2])
      const k = me.shake * Math.sin(st.tick * 1.9)
      const f = me.shake > 0.02 ? within(base, turned([0, me.shake * 0.05, 0], k * 0.012, 0, k * 0.02)) : base
      cabinet(s, f, COATS[game], game, st.tick / 60 + x, far, me)
      if (me.does !== 'waits') drawCheese(me, s, st)
    },
  }
  site.actor(actor)

  const at3 = (p: V3): V3 => atIn(base, p)
  /** He hops up onto the buttons and stands there with his back to us; `down` 0 to 1: on his way back to the cheese. */
  function hold(me: MachineMe, s: State, t: number, down = 0): void {
    const u = Math.min(1, t / 0.42)
    const from = add(me.from, [0, 1, 0], 1.7)
    const stand = at3([STAND, LEDGE + 0.06, -0.5])
    const way = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.9 * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]
    let [him, facing] = [way(from, stand, u), yaw + Math.PI]
    if (down > 0) {
      const d = Math.max(0, (down - 0.45) / 0.55)
      him = way(stand, add(cheeseAt(me, 0, down), [0, 1, 0], 0.95), d)
      facing = yaw + Math.PI * (1 - d)
    }
    s.foot = turned(him, facing)
    if (u >= 1 && !down && s.act?.kind !== 'buttons') s.act = { kind: 'buttons', tick: s.tick }
    if (down && s.act?.kind === 'buttons') s.act = null
    // Whatever goes by where he is finds him there: his hats, whoever sits on them.
    s.ride.at = add(him, [0, 1, 0], -1.8)
  }
  /** The cheese rolls into the slot, and out again below. */
  function cheeseAt(me: MachineMe, t: number, down: number): V3 {
    const k = Math.min(1, down * 1.2)
    return down > 0 ? at3([0.4 + (OUT - 0.4) * k, 1 + me.rise * k, 0]) : at3([MOUTH + 0.9 - Math.min(1, t / 0.3) * 1.9, 1, 0])
  }
  function drawCheese(me: MachineMe, sink: Sink, s: State): void {
    const t = (s.tick - me.since) / 60
    if (me.does === 'plays' || (me.does === 'in' && t > 0.5)) return
    const down = me.does === 'out' ? Math.min(1, t / T.out) : 0
    const r = s.ride
    if (r.kind === 'wheel') drawWheel(sink, s, within(turned(cheeseAt(me, t, down), yaw + (down ? 0 : Math.PI)), spin(down ? down * 3 : t * 6)), r.radius)
  }
}

/** While he stands on the buttons: over his shoulder, and then into the glass. */
export function machineEye(w: World, s: State): Eye | null {
  if (!s.held?.startsWith('machine-')) return leaves(w, s)
  const a = w.actors.find((b) => b.id === s.held) as unknown as { machine: { base: Frame } } | undefined
  const me = s.cast[s.held] as MachineMe | undefined
  if (!a || !me) return null
  const f = a.machine.base
  const t = (s.tick - me.since) / 60
  const zoom = me.does === 'in' ? smooth((t - T.in + 0.15) / (T.zoom + 0.1)) : me.does === 'plays' ? 1 : 0
  const [from, to]: [V3, V3] = [[7.2, 5.2, 3.3], [1.0, 3.92, 0.3]]
  const [aim, glass]: [V3, V3] = [[0.6, 3.2, -0.2], [0.2, 3.92, 0.3]]
  const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * zoom, a[1] + (b[1] - a[1]) * zoom, a[2] + (b[2] - a[2]) * zoom]
  return { at: atIn(f, mix(from, to)), aim: atIn(f, mix(aim, glass)), up: [0, 1, 0], wide: 0.86 }
}
/** He is on his cheese again with his back to the machine: at once from behind him, past the machine, or his own eye would come round to there
 * through the middle of it. */
function leaves(w: World, s: State): Eye | null {
  const r = s.ride
  if (s.held || s.fall) return null
  const a = (w.actors as readonly { id: string; machine?: { base: Frame } }[]).find(({ id, machine }) => {
    const me = machine && (s.cast[id] as MachineMe | undefined)
    return me?.does === 'waits' && me.coins > 0 && s.tick - me.since < 55
  })
  if (!a) return null
  const f = a.machine!.base
  const out = at3In(f, r.at)
  for (const side of [1, -1]) {
    const eye = atIn(f, [out[0] - 10, out[1] + 5.4, out[2] + side * 6])
    const on: V3 = [r.at[0], r.at[1] + 2.3, r.at[2]]
    if (!w.solid.ray(on, eye)) return { at: eye, aim: atIn(f, [out[0] + 3.4, out[1] + 2.3, out[2] + side * 1.6]), up: [0, 1, 0], wide: 0.82, on }
  }
  return null
}
/** A point as the machine has it: along the way it looks, up, and to its right. */
const at3In = (f: Frame, p: V3): V3 => {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return [d[0] * f.x[0] + d[2] * f.x[2], d[1], d[0] * f.z[0] + d[2] * f.z[2]]
}
const smooth = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

// ---- how it looks: 3.2 m wide, 5.3 high, 2.4 deep, looking along +x

/** What one bumps into: two sides, a back, the ledge, all that is over it, and the rails. */
function shape(s: Sink, f: Frame): void {
  const c: RGB = [1, 1, 1]
  for (const k of sides) {
    box(s, at(f, [0.1, 2.6, k * 1.2]), [1.25, 2.6, 0.5], c)
    const [a, b] = rail(k)
    const way = Math.atan2(a[2] - b[2], b[0] - a[0])
    box(s, at(f, [(a[0] + b[0]) / 2, 0.25, (a[2] + b[2]) / 2], way), [Math.hypot(b[0] - a[0], b[2] - a[2]) / 2, 0.3, 0.09], c)
    plinth(s, f, k, 0.55, c, c)
  }
  box(s, at(f, [-0.95, 2.6, 0]), [0.2, 2.6, 1.6], c)
  box(s, at(f, [0.75, LEDGE - 0.12, 0]), [1.0, 0.12, 1.6], c)
  // It is not hollow, behind the glass and in the slot: backwards he had rolled in under the ledge, and the eye behind him had stood in there and seen a brown wall (2026-12-31).
  // Whoever rolls in forwards is taken before he touches that.
  box(s, at(f, [-0.25, (LEDGE + 5.2) / 2, 0]), [0.7, (5.2 - LEDGE) / 2, 1.3], c)
  box(s, at(f, [0.25, LEDGE / 2 - 0.12, 0]), [1.05, LEDGE / 2 - 0.12, 0.72], c)
}
const rail = (k: number): [V3, V3] => [[MOUTH, 0.42, k * 0.72], [6.2, 0.42, k * 2.05]]
/**
 * Outside each rail lies a plinth of metal, from the cabinet's back to the rail's end: whoever came from the side got into the corner between
 * the two and not out again. It stands out a little, so that no wheel leans over it as far as the cabinet.
 */
function plinth(s: Sink, f: Frame, k: number, high: number, top: RGB, edge: RGB, stuff = 0): void {
  const [a, b] = rail(k)
  const round = [[-1.15, 1.7], [MOUTH, 2.05], [b[0], 2.25], [b[0], Math.abs(b[2])]] as const
  const p = (x: number, z: number, y = high): V3 => atIn(f, [x, y, k * z])
  const up = (q: V3, r: V3, t: V3): void => (k > 0 ? tri(s, q, r, t, f.y, top, stuff) : tri(s, q, t, r, f.y, top, stuff))
  up(p(MOUTH, 1.7), p(-1.15, 1.7), p(MOUTH, 2.05))
  up(p(MOUTH, Math.abs(a[2])), p(MOUTH, 2.05), p(b[0], 2.25))
  up(p(MOUTH, Math.abs(a[2])), p(b[0], 2.25), p(b[0], Math.abs(b[2])))
  for (let i = 1; i < round.length; i++) {
    const [[x0, z0], [x1, z1]] = [round[i - 1], round[i]]
    const n = add(mul(f.x, -(z1 - z0)), f.z, (x1 - x0) * k)
    const q = [p(x0, z0, -0.1), p(x1, z1, -0.1), p(x1, z1), p(x0, z0)] as const
    if (k > 0) s.quad(q[0], q[1], q[2], q[3], unit(n), edge, stuff)
    else s.quad(q[1], q[0], q[3], q[2], unit(n), edge, stuff)
  }
}

function cabinet(s: Sink, f: Frame, { side, trim, name }: Coat, game: Coin, t: number, far: number, me: MachineMe): void {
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
  if (far < 130) squares(s, lean, screenOf(game, t))
  else s.quad(atIn(lean, [-1.36, -0.85, 0]), atIn(lean, [1.36, -0.85, 0]), atIn(lean, [1.36, 0.85, 0]), atIn(lean, [-1.36, 0.85, 0]), lean.z, trim, STUFF.glow)
  // The board over it is lit from behind.
  const board = at(f, [1.2, 5.24, 0], Math.PI / 2)
  s.quad(atIn(board, [-1.5, -0.34, 0]), atIn(board, [1.5, -0.34, 0]), atIn(board, [1.5, 0.34, 0]), atIn(board, [-1.5, 0.34, 0]), board.z, me.wins ? hex(0xfff0a8) : white, STUFF.glow)
  if (far < 110) {
    write(s, board, name, { high: 0.46, wide: 2.8, lines: 1, colour: dark, fat: 0.62 })
    write(s, at(f, [1.35, 2.62, 0], Math.PI / 2, 0), 'INSERT COIN', { high: 0.17, colour: white, fat: 0.7 })
  }
  // A lamp on its head: it stays on when its game was played to the end.
  puff(s, at(f, [0.3, 5.66, 0]), [0.24, 0.26, 0.24], me.wins ? hex(0x6bff8c) : hex(0x9aa3b8), 10, me.wins ? STUFF.glow : 1)
  for (const k of sides) {
    const [a, b] = rail(k)
    plinth(s, f, k, 0.36, dark, side, STUFF.gloss)
    line(s, f, a, b, 0.07, gold, 7)
    for (const u of [0.02, 0.5, 0.98]) line(s, f, [a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u], [a[0] + (b[0] - a[0]) * u, 0.42, a[2] + (b[2] - a[2]) * u], 0.05, metal, 5)
    puff(s, at(f, b), [0.13, 0.13, 0.13], red, 8, 1)
  }
}

/** The picture as squares that shine, those of one colour in a row as one. */
function squares(s: Sink, f: Frame, p: Uint8Array): void {
  const [w, h] = [2.72 / WIDE, 1.7 / HIGH]
  for (let j = 0; j < HIGH; j++) for (let i = 0; i < WIDE;) {
    const c = p[j * WIDE + i]
    let e = i + 1
    while (e < WIDE && p[j * WIDE + e] === c) e++
    const [x0, x1, y0, y1] = [i * w - 1.36, e * w - 1.36, 0.85 - (j + 1) * h, 0.85 - j * h]
    s.quad(atIn(f, [x0, y0, 0]), atIn(f, [x1, y0, 0]), atIn(f, [x1, y1, 0]), atIn(f, [x0, y1, 0]), f.z, mul(paintOf(c), 0.84), STUFF.glow)
    i = e
  }
}
