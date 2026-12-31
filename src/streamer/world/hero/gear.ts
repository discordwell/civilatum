import { atIn, box, FLOATS, hex, mix3, stamp, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, gold, ink, lathe, line, metal, oak, red, sides, tau, wheat, white } from '../../roll/props/kit'
import { write } from '../../roll/strokes'
import { clamp, ease } from '../../roll/math'
import { lidOf, local, plasters } from '../../roll/head'
import type { Pose } from '../../roll/pose'
import { cone } from '../../roll/props/road'
import { golden } from '../hats/lost'
import type { CarModel, Frame, Gear, Sink, State } from '../types'
import { part, relative, scale, size } from './frame'

const cowboy = part(m => {
  lathe(m, WORLD, [[0.04, 1.06], [0.121, 1.11]], wheat, 20)
  for (let i = 0; i < m.n; i += FLOATS) {
    const z = m.data[i + 2]
    m.data[i + 1] += 0.34 * z ** 4
    m.data[i + 2] *= 0.92
  }
  lathe(m, WORLD, [[0.1, 0.651, oak], [0.3, 0.626], [0.69, 0.52, wheat], [0.745, 0.47]], hex(0xe68d3e), 12)
  box(m, turned([0.633, 0.232, 0], 0), [0.036, 0.105, 0.14], gold)
})

const carton = part(m => {
  const paper = hex(0xd58d4c)
  box(m, turned([-0.09, 0.61, 0], 0), [0.71, 0.048, 0.65], wheat)
  box(m, turned([-0.09, 0.66, 0], 0), [0.71, 0.013, 0.123], white)
  box(m, turned([-0.75, 0.18, 0], 0), [0.049, 0.46, 0.654], paper)
  write(m, turned([-0.803, 0.22, 0], -tau / 4), ['MOUSE'], 0.037, ink)
  for (const d of sides) {
    box(m, turned([-0.07, 0.18, d * 0.618], 0), [0.69, 0.438, 0.049], paper)
    box(m, turned([0.58, 0.027, d * 0.607], 0), [0.043, 0.164, 0.051], paper)
  }
  // Leave two holes right through the front.
  box(m, turned([0.58, 0.38, 0], 0), [0.042, 0.191, 0.628], wheat)
  box(m, turned([0.58, 0.054, 0], 0), [0.042, 0.14, 0.173], paper)
  box(m, turned([0.58, -0.173, 0], 0), [0.045, 0.053, 0.62], paper)
  box(m, turned([0.606, -0.379, 0], 0), [0.125, 0.165, 0.581], ink)
  for (const d of sides) {
    box(m, turned([0.59, -0.364, 0.618 * d], 0), [0.143, 0.182, 0.05], paper)
    box(m, turned([-0.19, 0.48, d * 0.671], 0, 0, 0.09), [0.109, 0.169, 0.009], wheat)
  }
})

function frames(goggles: boolean) {
  return part(m => {
    const r = goggles ? 0.261 : 0.226
    for (const d of sides) {
      const lens = turned([0.546, 0.017, d * 0.425], -d * 0.61, 0, -tau / 4)
      lathe(m, lens, [[-0.06, r], [0.048, r, goggles ? metal : ink], [0.055, r - (goggles ? 0.075 : 0.038)],
        [-0.061, r - 0.04]], ink, 13, 0, 'loop')
      line(m, WORLD, [0.39, 0.05, d * 0.6], [-0.44, 0.22, d * 0.52], goggles ? 0.061 : 0.028, ink)
      if (goggles) box(m, at(lens, [-0.04, 0.079, 0.19 * d]), [0.067, 0.034, 0.067], red)
    }
    line(m, WORLD, [0.665, 0.014, -0.24], [0.665, 0.014, 0.24], goggles ? 0.052 : 0.027, ink)
  })
}
const glasses = frames(false), goggles = frames(true)

const roadCone = part(m => cone(m))
const prize = part(m => golden.draw(m))
const kit: Record<CarModel, NonNullable<Gear['head']>> = {
  card: 'box', family: 'glasses', wagon: 'cowboy', stunt: 'goggles', racer: 'helmet',
}

/** Eight degrees further back than it had sat, and a little behind his brows: both are always free (an art director, 2026-12-31). When it comes down over his eyes it comes as far as ever. */
const BACK = 0.14
/** And when he raises his brows, or his eyes grow, they push it up in front. */
const back = (p: Pose): number => BACK * (1 + 1.5 * clamp(p.wide * 0.75 + p.arch * 0.35 + Math.max(0, p.brow) * 0.15)) * (1 - clamp(-p.slip / 0.3))
export const lidOn = (head: Frame, p: Pose, tips = back(p)): Frame => local(lidOf(head, p), [-0.45 * tips, 0.1 * tips, 0], 0, 0, tips)
/** What stands on it stands upright, so high over its rim. */
const onTop = (lid: Frame, p: Pose, x: number, y: number, tips = back(p)): Frame => at(lid, [x, y, 0], 0, 0, -tips)

export function headgear(s: State) {
  return s.gear?.head ?? (s.ride.kind === 'car' ? kit[s.ride.model] : 'helmet')
}

export function goldenCone(m: Sink, foot: Frame, tick: number) {
  const march = Math.sin(tick / 3)
  const f = at(foot, [0, 0.047 * Math.abs(march), 0], 0.31, march * 0.071, 0.027)
  stamp(m, prize, f, 1.72)
  return scale(at(f, [0, 1.72 * golden.tall, 0]), size)
}

function cardboard(m: Sink, head: Frame, s: State, breath: number, full: number) {
  const { mouth, motor } = s.gear ?? {}
  const rev = clamp(motor ?? Math.abs(s.ride.v) / 13) * (1 - breath)
  const buzz = Math.sin(s.tick * 2.13) * rev
  const open = clamp(mouth ?? (s.input.squeak ? 1 : 0.46 * rev + 0.36 * buzz)) * (1 - breath)
  const swollen = 1 + 0.24 * full + 0.012 * breath * Math.sin(s.tick / 4)
  const f = scale(at(head, [0, 0.037 * buzz, 0], 0, buzz * 0.027), swollen)
  stamp(m, carton, f)
  const flap = at(f, [0.746, -0.207, 0], 0, 0, 0.05 + open * 1.49)
  box(m, at(flap, [0, -0.176, 0]), [0.033, 0.179, 0.595], wheat)
  box(m, at(flap, [0.02, -0.35, 0]), [0.019, 0.013, 0.58], oak)
  box(m, at(flap, [0.034, -0.271, 0.23], 0.03, 0.12), [0.009, 0.11, 0.089], white)
  return at(head, [0, 0.65 * swollen, 0])
}

/** Push the cone up by its corner. The paw follows the actual rim, even when he turns his head. */
function nudge(m: Sink, s: State, lid: Frame, body: Frame, p: Pose) {
  const t = Math.max(0, s.tick - (s.gear?.coneTick ?? 0))
  const push = ease((t - 16) / 14)
  const reach = ease((t - 5) / 11) * (1 - ease((t - 39) / 12))
  const wobble = Math.sin(t * 0.49) * Math.exp(-t * 0.074)
  const f = at(lid, [0.19 - 0.31 * push, 0.26 + push * 0.328, 0], 0.11, wobble * 0.26,
    -0.73 + 0.82 * push + wobble * 0.34)
  stamp(m, roadCone, f, 1.74)
  const corner = relative(body, atIn(f, [0.78, -0.08, 0.81]))
  p.hands[1] = mix3(p.hands[1], corner, reach)
  return at(f, [0, 2.4, 0])
}

/** What the falls of the climb have left on his helmet. */
const patched = [0, 1, 2, 3].map((dents) => part((m) => plasters(m, dents)))

export function gear(m: Sink, s: State, head: Frame, lid: Frame, body: Frame, p: Pose,
  breath: number, full: number) {
  const kind = headgear(s)
  if (kind === 'box') return cardboard(m, head, s, breath, full)
  if (kind === 'cowboy') {
    stamp(m, cowboy, lid)
    return onTop(lid, p, 0, 0.74, 0)
  }
  if (kind === 'bare') return onTop(lid, p, 0.04, 0.26)
  if (s.gear?.dents) stamp(m, patched[Math.min(3, s.gear.dents)]!, lid, 1.02)
  if (kind === 'cone') return nudge(m, s, lid, body, p)
  if (kind === 'glasses' || kind === 'goggles') dadGlasses(m, head, p.cheeks, kind === 'goggles')
  return onTop(lid, p, 0, 0.605)
}

/** His cheeks lift the lower rims when he has his mouth full. */
export function dadGlasses(m: Sink, head: Frame, puff: number, sport = false) {
  const f = at(head, [puff * 0.093, puff * -0.03, 0], 0, 0, puff * 0.114)
  stamp(m, sport ? goggles : glasses, f)
}
