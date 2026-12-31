import { Sink, stamp, turned } from '../../../deadwatch/ending/mesh'
import { delight } from '../../ride/body'
import { leapUp } from '../../ride/fling'
import { say } from '../../ride/moments'
import { smalls } from '../../things'
import type { Loose, LooseKind, State, World } from '../../types'
import type { Bits } from './index'
import { floats, type Pop } from './pops'

// What everybody has held in a hand, and what it does when a cheese runs into it. Each is a loose thing of the ride (ride/loose.ts), so it flies, bounces and lies about by itself; here is
// what it does besides, and what else the third time.

export interface Hit { b: Bits; l: Loose; s: State; w: World; /** How often this one has been hit, this time too. */ n: number }
export interface BitKind { kind: LooseKind; answers(h: Hit): void }

type Physics = Pick<LooseKind, 'mass' | 'bounce' | 'noise'> & Partial<Pick<LooseKind, 'drag' | 'shape'>>
/** A small thing as a loose one: its middle in the origin, and never thinner than the ride can feel. One sees it as far as the thing itself says (things/small/made.ts): sooner cut off, a can appears 28 pixels high out of nothing. */
function looseOf(name: string, how: Physics): LooseKind {
  const t = smalls[name]!, part = (draw: (s: Sink) => void): Sink => {
    const s = new Sink()
    draw(s)
    s.data = s.data.slice(0, s.n)
    return s
  }
  let near: Sink | undefined, far: Sink | undefined
  const low = turned([0, -Math.max(t.half[1], THIN), 0], 0)
  return {
    shape: 'box', back: 30, ...how, id: `bit ${name}`, half: [Math.max(t.half[0], THIN), Math.max(t.half[1], THIN), Math.max(t.half[2], THIN)], seen: t.seen, plain: t.plain,
    draw: (s) => stamp(s, (near ??= part(t.draw)), low), far: (s) => stamp(s, (far ??= part(t.far!)), low),
  }
}
export const THIN = 0.045
const third = (n: number): boolean => n % 3 === 0
const wheel = ({ s }: Hit) => (s.ride.kind === 'wheel' && !s.fall && !s.held ? s.ride : null)
/** It is one of a scale: whoever runs along a row of them plays. */
const TONES = [72, 74, 76, 79, 81, 84]
/** The how-manieth of them it is, one soon after the other: it begins below again after three seconds. */
function rung({ b, s }: Hit): number {
  b.row = b.row && s.tick - b.row.tick < 180 ? { n: b.row.n + 1, tick: s.tick } : { n: 0, tick: s.tick }
  return b.row.n
}
const pop = (h: Hit, p: Partial<Pop> & Pick<Pop, 'what'>): void => floats(h.b, h.s, h.l.at, p)

/** A key says what is written on it; and in the end a little more than that. */
const typed = (letter: string, more: string): BitKind => ({
  kind: looseOf(`key${letter}`, { mass: 0.03, bounce: 0.42, noise: 'plank' }),
  answers(h) {
    say(h.s, 'tk', 2, h.l.at, 1)
    say(h.s, 'tick', 2, h.l.at, 1)
    pop(h, { what: 'word', text: third(h.n) ? more : letter.toLowerCase() })
  },
})
const plain = (name: string, how: Physics, more?: (h: Hit) => void): BitKind => ({ kind: looseOf(name, how), answers: (h) => more?.(h) })

export const BITS = {
  keyW: typed('W', 'wheee'), keyA: typed('A', 'aaaaa'), keyS: typed('S', 'ssssquashed'), keyD: typed('D', 'duck'),
  /** There is none. */
  keyEsc: typed('Esc', 'no escape'),
  keyZ: {
    kind: looseOf('keyZ', { mass: 0.03, bounce: 0.42, noise: 'plank' }),
    // Undo: whatever small thing lies about near by stands again where it stood.
    answers(h) {
      say(h.s, 'tk', 2, h.l.at, 1)
      pop(h, { what: 'word', text: 'undo' })
      const near = h.s.loose.filter((l) => l !== h.l && !l.held && l.quiet > 8 && Math.hypot(l.at[0] - h.l.at[0], l.at[2] - h.l.at[2]) < 22)
      if (near.length) say(h.s, 'putback', 2, h.l.at, 1)
      for (const l of near.slice(0, 12)) floats(h.b, h.s, l.at, { what: 'ring', big: 0.5 })
      h.s.loose = h.s.loose.filter((l) => !near.includes(l))
    },
  },
  coin: plain('coin', { mass: 0.02, bounce: 0.5, noise: 'bell' }, (h) => {
    say(h.s, 'clink', 2, h.l.at, 1)
    h.l.w = [h.l.w[0] * 0.3, 22, h.l.w[2] * 0.3]
    if (third(h.n)) pop(h, { what: 'word', text: '+1 coin. it buys nothing' })
  }),
  /** It shows a number, and that many crumbs jump for it. */
  die: {
    kind: looseOf('die', { mass: 0.04, bounce: 0.45, noise: 'stone' }),
    answers(h) {
      say(h.s, 'knock', 2, h.l.at, 0.7, 'stone')
      h.b.rolls.push({ i: h.l.i, tick: h.s.tick, n: h.n })
    },
  },
  paperClip: plain('paperClip', { mass: 0.01, bounce: 0.3, noise: 'spring' }, (h) => {
    say(h.s, 'note', 2, h.l.at, 1, `spring:${TONES[rung(h) % TONES.length]! - 12}`)
    // A ring that ran off was a riddle to whoever plays without sound, four times in ten minutes (2026-12-31).
    pop(h, { what: 'word', text: third(h.n) ? 'ting!' : 'ting', big: 0.8 })
    h.l.v = [h.l.v[0], Math.max(h.l.v[1], third(h.n) ? 13 : 7.5), h.l.v[2]]
  }),
  /** Under his wheel it turns like a log, and off he goes. */
  pencil: {
    kind: looseOf('pencil', { mass: 0.12, bounce: 0.2, noise: 'plank' }),
    answers(h) {
      say(h.s, 'plank', 2, h.l.at, 0.8)
      const r = wheel(h)
      if (!r || r.air) return
      r.v = Math.min(14, r.v + (third(h.n) ? 4.5 : 2.4))
      r.leanV += h.n % 2 ? 0.9 : -0.9
      r.help = Math.max(r.help, 25)
      if (third(h.n)) say(h.s, 'whee', 2, h.l.at, 0.7)
    },
  },
  pencilStub: plain('pencilStub', { mass: 0.07, bounce: 0.25, noise: 'plank' }, (h) => third(h.n) && pop(h, { what: 'word', text: 'todo: roads' })),
  /** It is empty, and there is an echo in it. The third time it turns out that it was not quite empty. */
  can: {
    kind: looseOf('can', { mass: 0.14, bounce: 0.35, noise: 'can', shape: 'post' }),
    answers(h) {
      say(h.s, 'can', 2, h.l.at, 1)
      for (const [k, loud] of [[14, 0.6], [30, 0.35], [48, 0.18]] as const) h.b.later.push({ tick: h.s.tick + k, kind: 'tonk', at: h.l.at, power: loud, what: 'echo' })
      if (third(h.n)) {
        h.b.bees = { tick: h.s.tick, at: h.l.at }
        say(h.s, 'sproing', 2, h.l.at, 0.5)
      }
    },
  },
  crushedCan: plain('crushedCan', { mass: 0.12, bounce: 0.2, noise: 'can' }, (h) => h.b.later.push({ tick: h.s.tick + 12, kind: 'can', at: h.l.at, power: 0.4 })),
  ringPull: plain('ringPull', { mass: 0.01, bounce: 0.4, noise: 'bell' }),
  /** Whoever rolls over it is shot off it. */
  elasticBand: {
    kind: looseOf('elasticBand', { mass: 0.02, bounce: 0.75, noise: 'spring', drag: 0.4 }),
    answers(h) {
      say(h.s, 'boing', 2, h.l.at, 0.9)
      const r = wheel(h)
      if (!r || r.air) return
      if (third(h.n)) leapUp(h.s, 1.9)
      else r.v = Math.min(14, r.v + 3.2)
      delight(r, 0.6)
    },
  },
  battery: {
    kind: looseOf('battery', { mass: 0.1, bounce: 0.2, noise: 'can', shape: 'post' }),
    answers(h) {
      pop(h, { what: 'spark', big: third(h.n) ? 1.6 : 1 })
      say(h.s, 'crack', 2, h.l.at, 0.5)
      const r = wheel(h)
      if (r && !r.air && third(h.n)) r.v = Math.min(15, r.v + 5)
    },
  },
  /** One stroke is enough. */
  match: {
    kind: looseOf('match', { mass: 0.02, bounce: 0.25, noise: 'plank' }),
    answers(h) {
      if (h.n > 1) return pop(h, { what: 'puff', big: 0.7 })
      say(h.s, 'strikes', 2, h.l.at, 0.8)
      pop(h, { what: 'flame', on: h.l.i, long: 210 })
    },
  },
  /** It snaps, and goes off like a frog. */
  clothesPeg: plain('clothesPeg', { mass: 0.06, bounce: 0.3, noise: 'plank' }, (h) => {
    for (const k of [0, 34, 62]) h.b.hops.push({ i: h.l.i, tick: h.s.tick + k + 2, up: 6.5 - k / 20 })
    say(h.s, 'clack', 2, h.l.at, 0.7)
  }),
  noteFix: plain('noteFix', { mass: 0.012, bounce: 0.1, noise: 'sack', drag: 2.4 }, (h) => note(h, 'later')),
  noteWhy: plain('noteWhy', { mass: 0.012, bounce: 0.1, noise: 'sack', drag: 2.4 }, (h) => note(h, 'because')),
  noteEggs: plain('noteEggs', { mass: 0.012, bounce: 0.1, noise: 'sack', drag: 2.4 }, (h) => note(h, 'eggs!!')),
  noteClaude: plain('noteClaude', { mass: 0.012, bounce: 0.1, noise: 'sack', drag: 2.4 }, (h) => note(h, 'done. added flamingos.')),
  drawingPin: plain('drawingPin', { mass: 0.01, bounce: 0.4, noise: 'bell' }, (h) => {
    const r = wheel(h)
    if (r && !r.air && third(h.n)) leapUp(h.s, 1.2)
  }),
  screw: plain('screw', { mass: 0.05, bounce: 0.3, noise: 'bell' }), nut: plain('nut', { mass: 0.04, bounce: 0.35, noise: 'bell' }),
  buttonRed: plain('buttonRed', { mass: 0.02, bounce: 0.4, noise: 'plank' }), buttonBlue: plain('buttonBlue', { mass: 0.02, bounce: 0.4, noise: 'plank' }),
  penLid: plain('penLid', { mass: 0.03, bounce: 0.35, noise: 'plank' }), crayon: plain('crayon', { mass: 0.03, bounce: 0.2, noise: 'plank' }), crayonEnd: plain('crayonEnd', { mass: 0.03, bounce: 0.2, noise: 'plank' }),
  stickCap: plain('stickCap', { mass: 0.015, bounce: 0.3, noise: 'plank' }), rubber: plain('rubber', { mass: 0.06, bounce: 0.72, noise: 'ball' }),
  memoryStick: plain('memoryStick', { mass: 0.05, bounce: 0.25, noise: 'plank' }, (h) => third(h.n) && pop(h, { what: 'word', text: 'final_FINAL(3)' })),
  cheeseCrumb: plain('cheeseCrumb', { mass: 0.03, bounce: 0.3, noise: 'sack' }, (h) => {
    const r = wheel(h)
    if (r) delight(r, 0.4)
    say(h.s, 'bite', 1, h.l.at, 0.5)
  }),
  cerealRing: plain('cerealRing', { mass: 0.01, bounce: 0.45, noise: 'plank' }), cracker: plain('cracker', { mass: 0.05, bounce: 0.15, noise: 'plank' }),
  burntMatch: plain('burntMatch', { mass: 0.01, bounce: 0.2, noise: 'plank' }), bentClip: plain('bentClip', { mass: 0.01, bounce: 0.3, noise: 'spring' }),
} as const satisfies Readonly<Record<string, BitKind>>
export type BitName = keyof typeof BITS

function note(h: Hit, more: string): void {
  say(h.s, 'flap', 2, h.l.at, 0.7)
  h.l.v = [h.l.v[0] * 0.8, Math.max(9, h.l.v[1]), h.l.v[2] * 0.8]
  if (third(h.n)) pop(h, { what: 'word', text: more })
}
