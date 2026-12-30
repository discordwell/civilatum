import { Sink as Buffer } from '../../deadwatch/ending/mesh'
import { drawDevil, foot } from '../places/exit/devil'
import { ASLEEP, storm } from '../places/exit/storm'
import { crumpled } from '../places/heap/ball'
import { body } from '../places/heap/beetleview'
import { jack as box, jelly, pup, scowl as cross, shark } from './figures'
import { at, mul, stamp, WORLD, type Frame, type Sink } from './paint'

// Whoever is something else than a duck, an ox or a person, as the island poses him: for the page of the cast.

type P = Record<string, number>
const SAME = {}
const him = (p: P) => [p.x ?? 6, p.y ?? 2.4, p.z ?? 0] as const
export const beetle = (s: Sink, f: Frame, p: P): void => body(s, f, { live: p.now ? { now: p.now, seed: 1, him: [...him(p)], me: SAME } : undefined, beat: p.beat ?? 0, nod: p.nod ?? 0, look: p.look ?? 0, tip: p.tip ?? 0, feelers: p.feelers ?? 0.4, hat: p.cone ? 'cone' : 'top', holds: !!p.holds, hind: !!p.hind, kick: p.kick })
export const paper = (s: Sink, f: Frame): void => crumpled(s, at(f, [0, 2.2, 0]))
export const smallStorm = (s: Sink, f: Frame, p: P): void => pup(s, at(f, [0, 1, 0]), { t: p.now ?? 0, target: p.glad ? him(p) : undefined, glad: p.glad ?? 0, flash: p.flash, sleeps: p.sleeps, ah: p.ah, choo: p.choo })
export const scowl = (s: Sink, f: Frame, p: P): void => cross(s, f, { flash: p.flash, live: p.now ? { now: p.now, seed: 1, him: [...him(p)], me: SAME } : undefined })
export const bigStorm = (s: Sink, f: Frame, p: P): void => storm(s, f, { ...ASLEEP, full: p.full ?? 0, open: [p.open ?? 0, 0], brow: p.brow ?? 0, bubble: p.bubble ?? 0 }, 60 * (p.now ?? 0))
export const painted = (s: Sink, f: Frame, p: P): void => shark(s, at(f, [0, 2, 0]), p.mouth ?? 0, p.bend ?? 0, him(p))
export const green = (s: Sink, f: Frame, p: P): void => jelly(s, f, p.squash ?? 0, [p.x ?? 0, p.z ?? 0])
export const whirl = (s: Sink, f: Frame, p: P): void => { const one = new Buffer(); const t = p.now ?? 0; drawDevil(one, t); stamp(s, one, at(f, mul(foot(t), -1))) }
export const jack = (s: Sink, f: Frame, p: P): void => { const one = new Buffer(); box(one, at(WORLD, [0, 0, 0], 0.45), p.now ?? 0); stamp(s, one, f, 1.75) }
