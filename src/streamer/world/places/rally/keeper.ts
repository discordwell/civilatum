import { add, mul, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { block, box, white } from '../../cast/paint'
import { duck } from '../../cast'
import { lives, type Live } from '../../cast/craft/alive'
import { clamp, mix } from '../../land/noise'
import { INK, write } from '../../signs'
import { home, loosen } from '../../ride/loose'
import { STUFF, type Actor, type LooseKind, type Site, type State, type World } from '../../types'
import { RALLY_CONE } from './cones'
import { BEAM, FINISH, LINE, sheet } from './gate'
import { LAP, trackNear } from './line'
import { FALLS, PUSHED } from './race'
import { placeOf, racersOf } from './racers'

// The duck on the beam. The lights were not ready, so it starts a race by pushing three cones off, one after the other. Beside
// it hangs the board that has counted the laps since the game was deleted.

/** Where the three cones stand on the beam, to the right of its middle. They are things like all others: whoever comes by rolls into them, and they fly. As long as they were only drawn, one of them had stood in the middle
 * of his cheese (an art director's picture 30, 2026-12-31). */
const LIGHTS = [-3.2, 0.2, 3.6] as const
const LIGHT: LooseKind = { ...RALLY_CONE, id: 'rally.light', mass: 0.2 }
/** How the duck pushes one: metres a second against the way one drives, and down, so that it is on the road when it is counted; and it turns over once on its way and comes down on its side. */
const PUSH = 1.5, DOWN = 4, OVER = 9
/** So far away nobody sees one of them stand up there again. */
const UNSEEN = 45

/** The duck itself. `count`: how far it has come with a start, in ticks, below 0 when there is none. */
function drawKeeper(s: Sink, count: number, look: number, t: number, live?: Live): void {
  const at = (x: number, y: number, z: number, g: Frame = turned([0, 0, 0], 0)): Frame => within(FINISH, { ...g, o: [x, y, z] })
  // It walks up to the next one, and leans into it.
  let z = -5.4
  let push = 0
  if (count >= 0) for (const [i, p] of PUSHED.entries()) {
    const from = i ? LIGHTS[i - 1] - 0.4 : -5.4, to = LIGHTS[i] - 0.4
    const before = i ? PUSHED[i - 1] + 16 : 0
    if (count >= before) z = mix(from, to, clamp((count - before) / (p - 8 - before)))
    push = Math.max(push, 1 - Math.abs(count - p) / 9)
  }
  const walks = count >= 0 && count < PUSHED[2] ? Math.sin(t * 22) : 0
  duck(s, at(0.5 - push * 0.55, BEAM.top + Math.abs(walks) * 0.08, z, turned([0, 0, 0], push > 0 || count >= 0 ? Math.PI : Math.PI + look, walks * 0.1, -push * 0.5)),
    { style: 0, look: 0, nod: push * 0.5, flap: push * 0.6, live })
}

const lights = new WeakMap<World, number[]>()
function lightsOf(w: World): number[] {
  let all = lights.get(w)
  if (!all) lights.set(w, all = w.loose.flatMap(({ kind }, i) => (kind === LIGHT ? [i] : [])))
  return all
}
/** One after the other goes off the beam, and when the race is over they stand up there again. */
function pushes(me: KeeperMe, s: State, w: World): void {
  const r = racersOf(s)?.race
  if (!r) return
  const all = lightsOf(w), t = r.is === 'count' ? s.tick - r.since : -1
  // A new start, or none any more: behind his back they are put up again, and at the start whoever is there or not.
  if (me.off && (t === 0 || (r.is === 'none' && Math.hypot(s.ride.at[0] - FINISH.o[0], s.ride.at[2] - FINISH.o[2]) > UNSEEN))) {
    for (const i of all) home(s, i)
    me.off = 0
  }
  const next = all[me.off]
  if (next === undefined || t < PUSHED[me.off]!) return
  const { x, z } = FINISH, { at, q } = w.loose[next]!
  loosen(w, s, next, { at: add(at, x, -BEAM.deep - 0.1), q, v: add(mul(x, -PUSH), [0, -DOWN, 0]), w: mul(z, OVER) })
  me.off++
}

/** `off`: so many of the cones it has pushed. */
interface KeeperMe { look: number; off: number }
const keeper: Actor<KeeperMe> = {
  id: 'rally.keeper', at: FINISH.o, wakes: 130, seen: 230,
  begin: () => ({ look: 0, off: 0 }),
  step(me, s, w) {
    pushes(me, s, w)
    // It looks after whoever drives through below.
    const all = racersOf(s)?.all ?? []
    let best: { off: number; d: number } = { off: 0, d: 30 }
    for (const r of all) {
      const d = ((placeOf(r) - LINE + LAP * 1.5) % LAP) - LAP / 2
      if (Math.abs(d) < best.d) best = { off: r.side, d: Math.abs(d) }
      if (Math.abs(d) < 30) me.look += (clamp(d / 9, -1.3, 1.3) - me.look) * 0.02
    }
    const him = trackNear(s.ride.at[0], s.ride.at[2])
    if (Math.abs(him.side) < 12) me.look += (clamp((((him.s - LINE + LAP * 1.5) % LAP) - LAP / 2) / 12, -1.4, 1.4) - me.look) * 0.06
  },
  draw(me, sink, s, shot) {
    const m = racersOf(s)
    if (!m) return
    const far = Math.hypot(shot.at[0] - FINISH.o[0], shot.at[2] - FINISH.o[2])
    const t = s.tick - m.race.since
    const count = m.race.is === 'count' ? t : m.race.is === 'on' ? PUSHED[2] + FALLS + t : m.race.is === 'after' && t < 400 ? 9999 : -1
    drawKeeper(sink, count, me.look, s.tick / 60, lives(s, me, 11))
    board(sink, wordsOf(s), far)
    counts(sink, m.race.is === 'count' ? t : m.race.is === 'on' && t < 70 ? 9999 + t : -1)
  },
}
/** Three, two, one, as each cone lands, and off: on a sheet that stands behind the name and looks out over it, as high as he is, and goes down behind it again. It had hung before the name, and of CONE RALLY one read the C and LLY. */
function counts(s: Sink, t: number): void {
  if (t < 0) return
  const go = t >= 9999, k = go ? 3 : PUSHED.filter((p) => t >= p + FALLS).length, since = go ? t - 9999 : t - (k ? PUSHED[k - 1]! + FALLS : 0)
  const pops = 1 + 0.45 * Math.exp(-since / 5) * Math.cos(since * 0.55), down = go ? clamp((since - 50) / 20) : 0
  const at = within(FINISH, turned([0.62, BEAM.top + 5.35 - down * 4.4, 0], 0))
  block(s, at, [0.08, 2.35, go ? 5 : 2.5], [1, 0.97, 0.9], 0.05, STUFF.card)
  write(s, sheet({ ...at, o: within(at, turned([-0.12, 0, 0], 0)).o }, -1), go ? 'GO!' : String(3 - k), { high: 3.4 * pops, middle: true, colour: go ? [0.1, 0.62, 0.3] : [0.94, 0.15, 0.2], fat: 1.2, wobble: 0.3 })
}
/** What the board says. */
export function wordsOf(s: State): string {
  const m = racersOf(s)
  if (!m) return ''
  if (m.race.is === 'on' || m.race.is === 'count') return m.race.is === 'count' ? 'LAP 1/1' : `${m.race.place}. MOUSE`
  return m.race.is === 'after' ? (m.race.won ? '1. MOUSE' : '1. DUCK') : `LAP ${m.lap}/3`
}
/** It stands on the beam, at its right end: hung under it, it would be in the way of the eye behind him. */
function board(s: Sink, text: string, far: number): void {
  const at = (x: number): Frame => within(FINISH, turned([x, BEAM.top + 0.72, 6.9], 0))
  block(s, at(0), [0.09, 0.52, 2.45], INK, 0.05, STUFF.card)
  for (const z of [-1.6, 1.6]) box(s, within(at(0.12), turned([0, -0.2, z], 0)), [0.05, 0.6, 0.07], [0.6, 0.36, 0.22], STUFF.wood)
  write(s, sheet(at(-0.1), -1), text, { high: 0.64, colour: white, wobble: 0.5, seed: 11, far: far > 110 ? 2 : far > 45 ? 1 : 0 })
}

/** The duck on its beam, and its three cones. */
export function starter(site: Site): void {
  for (const z of LIGHTS) {
    const { o } = within(FINISH, turned([0, BEAM.top, z], 0))
    site.loose(LIGHT, o[0], o[2], { y: o[1] + LIGHT.half[1], abs: true, yaw: z })
  }
  site.actor(keeper)
}
