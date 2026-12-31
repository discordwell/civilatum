import { kraft, seal } from '../../things/packing'
import { atIn, box, dice, hex, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, line, red, sides, white } from '../../../roll/props/kit'
import { confetti } from '../../isle/finds'
import { sized } from '../../cast/paint'
import { say } from '../../ride'
import { room } from '../../ride/careye'
import { CONE } from '../../ride/things'
import { toFrame } from '../../ride/turns'
import { write } from '../../signs'
import { STUFF, type Actor, type LooseKind, type Site, type State, type V3, type World } from '../../types'
import { along } from './road'

// ROAD CLOSED: a wall of forty cartons across the whole road. Whoever is fast goes through it, and it bursts. When nobody looks
// somebody puts it up again, and gets the letters mixed up.

export const AT = 628
const WIDE = 8, HIGH = 5, SIZE = 0.75
const WORDS = [['ROAD', 'CLOSED'], ['DOOR', 'SCALED'], ['LOAD', 'CODERS']]
const pale = hex(0xe9b77f)

const CARTON: LooseKind = {
  id: 'wall carton', shape: 'box', half: [SIZE, SIZE, SIZE], mass: 0.07, bounce: 0.15, noise: 'card', back: 40,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    const r = SIZE - 0.012
    block(s, f, [r, r, r], kraft, 0.03, STUFF.card)
    seal(s, f, [r, r, r])
  },
}

/** From so many metres a second on he goes through. */
const FAST = 6.6
/** How often it has been put up again; the tick at which it came down, 0 while it stands; and how fast he was. */
interface WallMe { times: number; broken: number; how: number; push: { v: number; aside: number } | null }
/** Whether it stands there now. For whoever looks at him from the other side of it (isle/cursor/eye.ts). */
export const walled = (s: State): boolean => !(s.cast.cartons as WallMe | undefined)?.broken
/** Somebody else goes through it: so fast along the ring, so far to the right of its middle. */
export function breakThrough(s: State, v: number, aside: number): void {
  const me = s.cast.cartons as WallMe | undefined
  if (me && !me.broken) me.push = { v, aside }
}

export function cartons(site: Site): void {
  const mid = along(AT)
  const y = site.land(mid.x, mid.z) - 0.05
  const f = turned([mid.x, y, mid.z], mid.yaw)
  const place: { row: number; col: number }[] = []
  for (let row = 0; row < HIGH; row++) for (let col = 0; col < WIDE; col++) {
    const o = atIn(f, [(row % 2 ? 0.05 : -0.04) * (col % 2 ? 1 : -1), SIZE + row * SIZE * 2, (col - (WIDE - 1) / 2) * SIZE * 2.01])
    site.loose(CARTON, o[0], o[2], { y: o[1], abs: true, yaw: mid.yaw + (((row * 7 + col * 5) % 5) - 2) * 0.012 })
    place.push({ row, col })
  }
  // Barriers and cones before it, so that nobody can say he had not been told.
  for (const [k, d] of [[1, 13], [-1, -13]]) for (const side of [-3.1, 0, 3.1]) {
    const p = along(AT + d + Math.abs(side) * 0.25 * k, side)
    site.loose(CONE, p.x, p.z, { yaw: side })
  }
  site.spot('cartons', along(AT - 40).x, along(AT - 40).z, along(AT - 40).yaw)
  /** Its numbers among all the loose things of the map, found once, and how each stands. */
  let first = -1
  let homes: World['loose'] = []
  const wall: Actor<WallMe> = {
    id: 'cartons', at: [mid.x, y, mid.z], wakes: 230, seen: 230,
    begin: () => ({ times: 0, broken: 0, how: 0, push: null }),
    step(me, s, w) {
      if (first < 0) {
        first = w.loose.findIndex((l) => l.kind === CARTON)
        homes = w.loose.slice(first, first + place.length)
      }
      if (!me.broken && me.push) {
        me.how = 0
        burst(me, s, me.push.v, me.push.aside)
      }
      me.push = null
      if (!me.broken) through(me, s)
      else if (s.tick - me.broken < 26 && !s.fall && me.how > FAST) s.ride.v = Math.sign(s.ride.v || 1) * Math.max(Math.abs(s.ride.v), me.how * 0.88)
      let gone = 0
      for (const l of s.loose) if (l.i >= first && l.i < first + place.length && Math.hypot(l.at[0] - w.loose[l.i].at[0], l.at[1] - w.loose[l.i].at[1], l.at[2] - w.loose[l.i].at[2]) > 0.8) gone++
      if (gone > 9 && !me.broken) {
        me.broken = s.tick
        me.how = 0
        say(s, 'topple', 3, [mid.x, y + 2, mid.z], Math.min(1, gone / 24), 'cartons')
      }
      if (me.broken && gone === 0 && s.tick - me.broken > 60) {
        me.broken = 0
        me.times++
      }
    },
    draw(me, sink, s, shot) {
      if (first < 0) return
      const far = Math.hypot(mid.x - shot.at[0], mid.z - shot.at[2])
      if (far > 200) return
      const [top, low] = WORDS[me.times % WORDS.length]
      const moved = new Map(s.loose.map((l) => [l.i, l]))
      place.forEach(({ row, col }, k) => {
        const word = row === 3 ? top : row === 2 ? low : ''
        if (!word) return
        const { at: o, q } = moved.get(first + k) ?? homes[k]
        // A carton between the eye and him makes itself small (draw/still.ts), and its letter with it: else that hangs there alone, a plate as large as the picture.
        const small = room(shot.at, s, o, CARTON.half)
        if (small < 0.04) return
        const g = sized(toFrame(q, o), small)
        const from = (WIDE - word.length) / 2
        for (const side of sides) {
          const i = (side < 0 ? WIDE - 1 - col : col) - from
          const c = word[i]
          if (!c) continue
            letter(sink, g, side, c, k + me.times * 40, far)
        }
      })
      if (me.broken && s.tick - me.broken < 50) confetti(sink, [mid.x, y + 3, mid.z], (s.tick - me.broken) / 50, me.broken, 30)
    },
  }
  site.actor(wall)

  /** Fast enough, and it does not topple: it bursts, and he is through before it has come down. */
  function through(me: WallMe, s: State): void {
    const r = s.ride
    const d: V3 = [r.at[0] - mid.x, r.at[1] - y, r.at[2] - mid.z]
    const [ahead, aside] = [d[0] * f.x[0] + d[2] * f.x[2], d[0] * f.z[0] + d[2] * f.z[2]]
    const v = r.v * Math.cos(r.yaw - mid.yaw)
    if (s.fall || Math.abs(v) < FAST || ahead * v > 0 || Math.abs(ahead) > 1.9 + Math.abs(v) / 40 || Math.abs(aside) > WIDE * SIZE || d[1] > HIGH * SIZE * 2) return
    me.how = Math.abs(r.v)
    burst(me, s, v, aside)
  }
  function burst(me: WallMe, s: State, v: number, aside: number): void {
    me.broken = s.tick
    const moved = new Map(s.loose.map((l) => [l.i, l]))
    place.forEach(({ row, col }, k) => {
      const [u, up] = [(col - (WIDE - 1) / 2) * SIZE * 2 - aside, row * SIZE * 2 - 0.6]
      const near = 1 / (1 + (u * u + up * up) / 9)
      const roll = (n: number): number => dice(k * 7 + n * 31 + s.tick) * 2 - 1
      const [go, lift, away] = [v * (0.35 + 0.75 * near) + roll(1) * 1.5, 2.5 + 6.5 * near + roll(2) * 2, Math.sign(u || roll(3)) * (1.5 + 4 * near) + roll(4)]
      const one = { i: first + k, at: homes[k].at, q: homes[k].q, quiet: 0, w: [roll(5) * 7, roll(6) * 5, roll(7) * 7] as V3,
        v: [f.x[0] * go + f.z[0] * away, lift, f.x[2] * go + f.z[2] * away] as V3 }
      const old = moved.get(first + k)
      if (old) Object.assign(old, one)
      else s.loose.push(one)
    })
    say(s, 'burst', 4, [mid.x, y + 2, mid.z], Math.min(1, Math.abs(v) / 12), 'cartons')
  }
  // Two boards with stripes to its sides, and a lamp on each.
  site.draw((s) => {
    for (const k of sides) for (const d of [-1.6, 1.6]) barrier(s, at(f, [d, 0, k * 7.1]))
  }, { solid: true, floor: 'wood' })
}

/** One letter on one face: `side` 1 is read by whoever comes along the ring clockwise... from behind the wall's x. */
function letter(s: Sink, f: Frame, side: number, c: string, seed: number, far: number): void {
  const face = within(f, turned([-(SIZE + 0.004) * side, -0.02, 0], (-side * Math.PI) / 2))
  const p = (u: number, v: number): V3 => atIn(face, [u, v, 0.004])
  s.quad(p(-0.56, -0.58), p(0.56, -0.58), p(0.56, 0.58), p(-0.56, 0.58), face.z, pale, STUFF.paper)
  write(s, face, c, { high: 0.98, fat: 0.78, seed, far: far > 90 ? 1 : 0, colour: ink })
}

function barrier(s: Sink, f: Frame): void {
  for (const k of [-0.7, 0.7]) box(s, at(f, [0, 0.55, k]), [0.07, 0.75, 0.07], white)
  for (let i = 0; i < 6; i++) box(s, at(f, [0, 1, (i - 2.5) * 0.36]), [0.06, 0.2, 0.18], i % 2 ? white : red)
  line(s, f, [0, 1.3, 0], [0, 1.45, 0], 0.05, ink, 5)
  block(s, at(f, [0, 1.58, 0]), [0.12, 0.14, 0.14], gold, 0.04, STUFF.glow)
}
