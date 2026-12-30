import { add, atIn, hex, Sink, stamp, turned, within, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, line, oak, puff, red, sides, wheat } from '../../../roll/props/kit'
import { duck, dummy, mother } from '../../cast'
import { crook, JOINT, trunk } from '../../places/coast/bird'
import { cube } from '../../places/plate/green'
import { bake, clamp, wrap } from './sums'
import { ox } from '../../places/trail/oxen'
import { say } from '../../ride/moments'
import { pigeon } from '../../things'
import { STUFF, type State } from '../../types'
import { chick } from '../duckling'
import { GRANNY, grannySits } from '../people'
import type { Guest, HomeMe } from './out'
import { SEATS } from './seats'
import { CHAIR, HIGH, perch, seatOf } from './set'
import { ducklings, headOx, TABLE } from './who'

// Those who sit at the long table. They talk, one at a time, and the others look at him who talks; a bowl goes round; whoever comes by is looked at; whoever falls off his cheese close by is
// laughed at, by all of them, the mouse himself too. What nobody says is that they look at the cheese.

/** The bowl goes from one to the next in this order, and he is one of them. */
const ROUND: readonly (Guest | 'him')[] = ['flamingo', 'one', 'grandma', 'ducks', 'ox', 'green', 'him', 'pigeon', 'dummy']
const STAYS = 84, FLIES = 30
/** So long somebody talks; and from so far away they notice who comes, for so long. */
const TALKS = 176, SEES = 24, STARES = 170
const LAUGHS = 190
const dice = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

/** Where each has his head, and what he can look at, from the middle of the table. */
const HEADS: Readonly<Record<Guest, V3>> = {
  flamingo: [-4.7, 2.2, -1.9], one: [-3.15, 1.75, -1.9], grandma: [-1.3, 2.15, -1.9], cake: [0.35, 2, 0], ducks: [1.8, 1.9, -1.9], ox: [6.3, 1.9, -0.2], green: [4.05, 1.1, 2], pigeon: [-3.35, 1.5, 1.7], dummy: [-6.7, 2.4, 0],
}
const HIS: V3 = [CHAIR.x, CHAIR.high + 0.75, CHAIR.z]
/** Where the cheese leans while he sits. */
export const CHEESE = { x: 1.15, z: 2.06, tilt: 0.42 } as const
const RIND: V3 = [CHEESE.x, 1, CHEESE.z - 0.3]

export const joyOf = (me: HomeMe, tick: number): number => { const t = tick - me.laughs; return t < 0 ? 0 : Math.min(1, t / 12) * clamp((LAUGHS - t) / 50) }
/** While he sits there: all look at the cheese, until he looks up. Ticks since he sat down. */
export const temptation = (t: number): 'cheese' | 'caught' | null => { const u = (t - 1000) % 1500; return t < 1000 ? null : u < 260 ? 'cheese' : u < 330 ? 'caught' : null }

const talker = (me: HomeMe, tick: number): Guest | undefined => {
  const all = me.there.filter((g) => g !== 'cake' && g !== 'green')
  return all[Math.floor(dice(Math.floor(tick / TALKS) + 3) * all.length)]
}

/** Every tick while somebody could see it. `him`: where he is, as the table sees it. */
export function minds(me: HomeMe, s: State, him: V3): void {
  const t = s.tick, far = Math.hypot(him[0], him[2])
  if (far > SEES + 6) me.met = 0
  else if (!me.met && far < SEES) me.met = t
  // Whoever is thrown off by somebody else has fallen between two ticks.
  if (me.there.length > 1 && far < 40 && t - me.laughs > 30 && s.moments.some((m) => m.tick >= t - 1 && m.kind === 'fall')) {
    me.laughs = t + 14
    for (const g of me.there) {
      const [kind, what] = LAUGH[g] ?? []
      if (kind) say(s, kind, 2, [TABLE.x + SEATS[g].x, s.ride.at[1] + 1.6, TABLE.z + SEATS[g].z], 0.8, what)
    }
  }
  const joy = joyOf(me, t), sat = me.sits ? t - me.sits.since : -1, sees = me.sits ? HIS : him
  const wants = sat >= 0 ? temptation(sat) : null, says = talker(me, t)
  for (const g of me.there) {
    const [hx, hy, hz] = HEADS[g]
    let to: V3 = says && says !== g ? HEADS[says] : HEADS[me.there[(Math.floor(t / 70) + g.length) % me.there.length]!]
    if (wants === 'cheese') to = RIND
    // He has looked up: nobody has looked at anything.
    else if (wants === 'caught') to = [hx + (g.length % 2 ? 6 : -6), 7, hz + 5]
    else if (joy > 0.1 || (sat >= 0 && (sat < 330 || (sat > 560 && sat < 900) || Math.floor(t / TALKS) % 3 === 0)) || (sat < 0 && me.met && t - me.met < STARES)) to = sees
    const eye = (me.eyes[g] ??= [0, 0])
    const left = clamp(wrap(Math.atan2(hz - to[2], to[0] - hx) - SEATS[g].yaw), -1.35, 1.35), up = clamp(Math.atan2(to[1] - hy, Math.hypot(to[0] - hx, to[2] - hz)), -0.5, 0.5)
    const k = wants === 'caught' ? 0.3 : 0.085
    me.eyes[g] = [round(eye[0] + (left - eye[0]) * k), round(eye[1] + (up - eye[1]) * k)]
  }
}
const round = (v: number): number => Math.round(v * 1000) / 1000
/** How each of them laughs. */
const LAUGH: Partial<Record<Guest, readonly [kind: string, what: string]>> = { grandma: ['say', 'grandma: hee hee hee hee'], ox: ['moo', 'ox'], ducks: ['say', 'ducks: ha ha ha ha ha'], one: ['quack', 'one'], pigeon: ['pigeon', ''] }

export interface Table { f: Frame; me: HomeMe; tick: number; night: boolean; far: number }
/** All of them, the bowl and all. */
export function drawGuests(s: Sink, { f, me, tick, night, far }: Table): void {
  const now = tick / 60, joy = joyOf(me, tick), says = talker(me, tick), plain = far > 48
  const bowl = passes(me, tick)
  for (const g of me.there) {
    if (g === 'cake') continue
    const u = clamp((tick - (me.came[g] ?? -1e6)) / 34), seat = within(f, seatOf(g))
    if (u <= 0) continue
    // He comes from outside, over the back of his own chair.
    const from = 1 - u, o = add(add(seat.o, seat.x, -5.5 * from), seat.y, 2.6 * 4 * u * from)
    const [look, up] = me.eyes[g] ?? [0, 0]
    DRAWS[g](s, { ...seat, o }, { look, up, joy, now, talks: says === g ? 1 : 0, takes: bowl?.at === g ? bowl.near : 0, plain, night, me })
  }
  if (bowl) stamp(s, bake('home bowl', drawBowl), turned(atIn(f, bowl.o), now * 0.7))
}

interface Bowl { at: Guest | 'him'; near: number; o: V3 }
/** Where the bowl stands or flies now: nobody passes anything to himself. */
function passes(me: HomeMe, tick: number): Bowl | null {
  const round = ROUND.filter((g) => (g === 'him' ? me.sits : me.there.includes(g)))
  if (round.length < 2) return null
  const leg = Math.floor(tick / (STAYS + FLIES)), t = tick % (STAYS + FLIES)
  const [a, b] = [round[leg % round.length]!, round[(leg + 1) % round.length]!], [p, q] = [rests(a), rests(b)]
  const u = clamp((t - STAYS) / FLIES)
  return { at: u < 0.5 ? a : b, near: u ? 1 : Math.min(1, t / 10, (STAYS - t + 20) / 20), o: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + 2.2 * u * (1 - u), p[2] + (q[2] - p[2]) * u] }
}
const rests = (g: Guest | 'him'): V3 => {
  if (g === 'him') return [CHAIR.x - 0.42, TABLE.high, 0.62]
  const { x, z } = SEATS[g]
  return [clamp(x + 0.42, -4.9, 4.6), TABLE.high, z < -1 ? -0.36 : z > 1 ? 0.4 : 0.55]
}
function drawBowl(s: Sink): void {
  lathe(s, WORLD, [[0, 0.12], [0.03, 0.13], [0.15, 0.27, wheat], [0.16, 0.23], [0.09, 0.2]], oak, 12, STUFF.wood, 'top')
  for (let i = 0; i < 8; i++) puff(s, turned([Math.cos(i * 2.4) * 0.05 * (i % 4), 0.15 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.05 * (i % 4)], 0), [0.055, 0.055, 0.055], red, 6, 1)
}

interface Mood { look: number; up: number; joy: number; now: number; talks: number; takes: number; plain: boolean; night: boolean; me: HomeMe }
const step = (v: number, by: number): number => Math.round(v / by)
const DRAWS: Readonly<Record<Exclude<Guest, 'cake'>, (s: Sink, f: Frame, m: Mood) => void>> = {
  flamingo(s, f, { look, joy, now, takes }) {
    // It stands stiff in its bucket: only its head goes round. When it laughs all of it does.
    const g = at(f, [0, 0.42, 0], 0, 0, joy * 0.13 * Math.sin(now * 19) - takes * 0.16), k = 0.68
    stamp(s, bake('home trunk', trunk), g, k)
    stamp(s, bake('home crook', (b) => crook(b)), at(g, [JOINT[0] * k, JOINT[1] * k, JOINT[2] * k], look), k)
  },
  one(s, f, { look, up, joy, now, talks, plain }) {
    // He protests: that takes both wings.
    const flap = talks * Math.max(0, Math.sin(now * 9)) * 0.45 + joy * 0.3, quack = Math.max(talks * Math.max(0, Math.sin(now * 13)), joy * Math.max(0, Math.sin(now * 17)))
    const [a, b, c, d] = [step(look, 0.12), step(up - joy * 0.2, 0.15), step(flap, 0.12), step(quack, 0.34)]
    stamp(s, bake(`home one ${a} ${b} ${c} ${d} ${plain}`, (k) => { duck(k, WORLD, { style: 5, look: a * 0.12, nod: b * 0.15, flap: c * 0.12, quack: d * 0.34, far: +plain }) }), at(f, [0, HIGH.one, 0]), 0.78)
  },
  grandma(s, f, { look, up, joy, now, talks, takes }) {
    const w = Math.sin(now * 7), sips = !talks && !joy && !takes && now % 9 > 7 ? Math.sin(((now % 9) - 7) * 1.571) : 0
    const rest: [V3, V3] = [[-0.42, 0.18, 0.78], [0.42, 0.18, 0.78]]
    const hands: [V3, V3] = joy > 0.2 ? [[-0.2, 0.62, 0.56], [0.55, 0.12 + 0.12 * Math.abs(w), 0.8]]
      : talks ? [[-0.62, 0.62 + 0.24 * w, 0.72], [0.62, 0.7 - 0.24 * w, 0.72]]
        : [rest[0], [0.42 - 0.12 * sips + 0.25 * takes, 0.18 + 0.86 * sips + 0.1 * takes, 0.78 + 0.2 * takes - 0.12 * sips]]
    const g = at(f, [0.02, HIGH.grandma, 0])
    const k = GRANNY
    grannySits(s, { o: g.o, x: scaled(g.x, k), y: scaled(g.y, k), z: scaled(g.z, k) }, { look, nod: up, hands, joy, now })
  },
  ducks(s, f, { look, joy, now, talks, plain, me }) {
    const quack = Math.max(talks * Math.max(0, Math.sin(now * 11)), joy * 0.8), [a, b] = [step(look, 0.12), step(quack, 0.4)]
    stamp(s, bake(`home mother ${a} ${b} ${plain}`, (k) => { mother(k, WORLD, { look: a * 0.12, call: b * 0.4, far: +plain }) }), at(f, [0, HIGH.mother - 0.42, 0]), 0.86)
    // As far as they are home yet: five heads over the edge of the table, and none of them still.
    ducklings(me).forEach((_, i) => {
      const [x, y, z] = perch(i), t = now * (1.1 + i * 0.13) + i * 1.7
      const hop = joy ? Math.abs(Math.sin(now * 9 + i)) * 0.2 * joy : Math.max(0, Math.sin(t * 1.3) - 0.93) * 2.4
      const g = turned(at(f, [z - SEATS.ducks.z, y + hop, -(x - SEATS.ducks.x)]).o, SEATS.ducks.yaw + look * 0.9 + 0.35 * Math.sin(t * 0.9))
      const open = joy > 0.3 || Math.sin(t * 2.1) > 0.8 ? 1 : 0
      stamp(s, bake(`home chick ${i} ${open}`, (k) => chick(k, { ...STILL, wave: open, now: 0.17 + i, nth: i })), g, 1.12)
    })
  },
  ox(s, f, { look, up, joy, now, takes, plain, me }) {
    // On a bale of straw, as a loaf, with his chin on the table.
    const n = headOx(me), eats = now % 13 > 10.4 ? 1 : 0
    stamp(s, bake('home bale', bale), f)
    ox(s, at(f, [0, 0.5, 0]), { coat: n, daisy: n === 0, scarf: n === 0, sit: 1, look: look * 0.8, nod: 0.06 + up * 0.4 + joy * 0.3 - eats * 0.24, chew: joy ? 0.5 + 0.5 * Math.sin(now * 18) : 0.5 - 0.5 * Math.cos(now * 4), lids: joy ? 0.75 : takes ? 0.2 : 0.42,
      ears: joy * 0.8, tail: Math.sin(now * 1.7) * 0.5, fat: 1 + joy * 0.05 * Math.abs(Math.sin(now * 9)) }, plain)
  },
  green(s, f, { joy, now, talks }) {
    const k = 0.62, flat = 0.03 * Math.sin(now * 2.2) + joy * 0.16 * Math.sin(now * 18) + talks * 0.05, g = at(f, [0, HIGH.green + joy * 0.24 * Math.abs(Math.sin(now * 9)), 0], 0.06 * Math.sin(now * 0.7), 0, 0.03 * Math.sin(now * 1.3))
    stamp(s, bake('home cube', (b) => cube(b, WORLD)), g, [k * (1 + flat * 0.45), k * (1 - flat), k * (1 + flat * 0.45)])
  },
  pigeon(s, f, { look, joy, now, takes }) {
    // It looks in jerks, as they all do, and pecks.
    const a = step(look, 0.4) * 0.4, pecks = now % 4.2 > 3.5 ? Math.abs(Math.sin(now * 15)) * 0.5 : takes * 0.3
    stamp(s, bake(`home pigeon ${joy > 0.3 ? 1 : 0}`, (k) => pigeon.pose(k, WORLD, { flap: joy > 0.3 ? 0.4 : 0 })), at(f, [0, HIGH.pigeon + joy * 0.12 * Math.abs(Math.sin(now * 13)), 0], a, 0, -pecks), 1.12)
  },
  dummy(s, f, { joy, now, night, plain }) {
    // His arms point both ways, as always: so he holds the lamps.
    const g = at(f, [-0.1, HIGH.dummy, 0], joy * 0.35 * Math.sin(now * 8), 0, 0.012 * Math.sin(now))
    stamp(s, bake(`home dummy ${plain}`, (k) => dummy(k, WORLD, { far: +plain })), g, 0.94)
    for (const k of sides) {
      const o = atIn(g, [0, 1.42, k * 1.5]), swing = 0.1 * Math.sin(now * 1.9 + k) + joy * 0.3 * Math.sin(now * 8 + k)
      stamp(s, bake(`home lantern ${night}`, (b) => lantern(b, night)), turned(o, 0, 0, swing))
    }
  },
}
const scaled = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
const STILL = { does: 'waits', t: 0, now: 0, wave: 0, point: null, wrong: 0, danger: 0, v: 0, lean: 0, high: 0, squash: 0, nth: 0, falls: 0, far: 9 } as const

function lantern(s: Sink, lit: boolean): void {
  const c: RGB = hex(0xffb53a)
  line(s, WORLD, [0, 0, 0], [0, -0.3, 0], 0.014, ink, 3)
  puff(s, turned([0, -0.62, 0], 0), [0.27, 0.3, 0.27], lit ? [1.6, 1.0, 0.36] : c, 10, lit ? STUFF.glow : STUFF.paper)
  for (const y of [-0.34, -0.9]) lathe(s, turned([0, y, 0], 0), [[-0.03, 0.12], [0.03, 0.12]], ink, 8)
}
function bale(s: Sink): void {
  const straw = hex(0xe9b94c), pale = hex(0xf6d47c)
  for (const [x, c] of [[-1, straw], [0.72, pale]] as const) lathe(s, turned([x, 0.26, -1.05], 0, Math.PI / 2), [[0, 0.24], [0.04, 0.28], [2.06, 0.28], [2.1, 0.24]], c, 8, STUFF.cloth)
  for (let i = 0; i < 12; i++) line(s, turned([-1.6 + i * 0.27, 0.3, ((i % 3) - 1) * 0.6], i * 1.9), [-0.4, 0, 0], [0.4, 0.08 * (i % 3), 0.1], 0.05, i % 2 ? pale : straw, 4)
}
