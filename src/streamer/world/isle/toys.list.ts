import { CANNON, CANVAS, F, LOOP, PINS, PINS_LATER, PIPE, SEESAW, SEESAWS, UP } from '../places/flips/plan'
import { JETTY, plankAt, PLANKS } from '../places/rally/jetty'
import { HOUSES_AT } from '../places/plate/plan'
import { BILLBOARD } from '../places/exit/desert'
import { by } from '../places/exit/ground'
import { board as BOARD } from '../places/exit/line'
import { trackAt, trackNear, TUNNEL } from '../places/rally/line'
import { LINE } from '../places/rally/gate'
import { racersOf } from '../places/rally/racers'
import { along } from '../places/ring/road'
import type { Moment, State, World } from '../types'

// What a stranger sees on the island and wants to be in, on, over or through, for toys.check.ts: whoever builds a new toy adds a line.

type P = readonly [x: number, z: number]
export interface Toy {
  id: string
  place: string
  /** What he looks at and rolls at. */
  at: P
  /** The sides one comes from: a point there, further away than he begins or as far. */
  from: Readonly<Record<string, P>>
  /** So far before it he begins, if 25 m is not to be had there. `y`: he begins on the first ground below that. */
  far?: number
  y?: number
  before?(s: State, w: World): void
  /** He is on it already and has only to roll on, which he sees: a plank, a bridge. */
  on?(s: State): boolean
  /** He is in it. */
  in(s: State, w: World): boolean
  /** What he gets of it, in a few words. */
  gives: string
}
const says = (kind: string, more: (m: Moment, s: State) => boolean = () => true) => (s: State): boolean => s.moments.some((m) => m.kind === kind && m.tick >= s.tick - 1 && more(m, s))
const rail = (id: string) => (s: State): boolean => s.rail?.id === id
const on = (x0: number, x1: number, z0: number, z1: number, y0: number, y1 = 99) => (s: State): boolean => {
  const [x, y, z] = s.ride.at
  return !s.fall && x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1
}
const dry = (s: State): boolean => s.ride.kind === 'wheel' && s.ride.wet < 0.2
const near = (m: Moment, s: State, far = 9): boolean => Math.hypot(m.at[0] - s.ride.at[0], m.at[2] - s.ride.at[2]) < far
const flat = (s: number, side = 0): P => { const { at } = trackAt(s, side); return [at[0], at[2]] }
const ring = (s: number, side = 0): P => { const p = along(s, side); return [p.x, p.z] }
const onRing = (s: number, side = 0): Record<string, P> => ({ 'the road': ring(s - 40, 0), 'the road back': ring(s + 40, 0) })
const GATE: P = [143, -111]
const onPlanks = (s: State): boolean => !s.fall && s.ride.at[1] > 4 && Math.hypot(s.ride.at[0] - 272.5, s.ride.at[2] - 136.5) < 26 && Math.abs((s.ride.at[0] - 288.6) * Math.sin(JETTY.yaw) + (s.ride.at[2] - 158.4) * Math.cos(JETTY.yaw)) < 2

export const TOYS: readonly Toy[] = [
  // ---- fliplot final FINAL 2
  { id: 'loop', place: 'flips', at: [LOOP.x, (LOOP.z0 + LOOP.z1) / 2], from: { 'the gate': GATE, 'the slide': [150, LOOP.z0], 'the canvas': [205, -160], 'the back': [240, LOOP.z1] }, in: rail('flips.loop'), gives: 'once round, upside down' },
  { id: 'cannon', place: 'flips', at: [CANNON.x, CANNON.z], from: { 'the gate': GATE, 'the pins': [PINS.x, PINS.z], 'the loop': [LOOP.x, LOOP.z0], 'the back': [246, -186] }, in: says('loaded'), gives: 'shot over the island to another place' },
  { id: 'pins', place: 'flips', at: [PINS_LATER.x + 5, PINS_LATER.z], from: { 'the canvas': [208, PINS.z], 'the gate': GATE, 'the seesaws': [205, SEESAW.z], 'the rim': [254, -132] }, in: says('strike', (m) => m.weight >= 4), gives: 'ten pins as big as cars fly' },
  { id: 'canvas', place: 'flips', at: [CANVAS.x, CANVAS.z], from: { 'the ramp': [165, CANVAS.z - 8], 'the gate': GATE, 'the pins': [PINS.x, PINS.z], 'the loop': [LOOP.x, LOOP.z0] }, in: (s) => s.moments.some((m) => ['trampoline', 'boing'].includes(m.kind) && m.tick >= s.tick - 1 && m.what === 'flips.canvas' && near(m, s)), gives: 'thrown up, higher each time' },
  { id: 'seesaws', place: 'flips', at: [SEESAWS[0].x, SEESAW.z], from: { 'the gate': GATE, 'the west': [160, SEESAW.z] }, in: on(186, 234, SEESAW.z - 1.3, SEESAW.z + 1.3, F + 0.5), gives: 'planks that clap down, the anvil' },
  { id: 'pipe', place: 'flips', at: [PIPE.x0 + 8, PIPE.z], from: { 'the gate': GATE, 'the west': [150, PIPE.z - 6] }, in: on(PIPE.x0 + 3, PIPE.x1, PIPE.z - 9, PIPE.z + 9, F - 0.5), gives: 'to and fro, the jack in the box' },
  { id: 'deck', place: 'flips', at: [(UP.x0 + UP.x1) / 2, UP.z0 - 4], from: { 'the lot': [168, -128], 'the door': [149, -112] }, in: on(UP.x0 - 0.5, UP.x1 + 0.5, UP.z1, UP.z0, F + 2), gives: 'up to the slides' },
  // ---- cone rally
  { id: 'race', place: 'rally', at: flat(LINE), far: 48, from: { 'the grid': flat(6), 'the folder': [150, 79] }, in: (s) => ['count', 'on'].includes(racersOf(s)?.race.is ?? ''), gives: 'a lap against five ducks' },
  { id: 'pit', place: 'rally', at: flat(34, 25.5), from: { 'the lane': flat(14, 19), 'the track': flat(8, 2) }, in: says('pitstop'), gives: 'a new wheel in 1.80 s' },
  { id: 'cone', place: 'rally', at: flat(TUNNEL.mouth), from: { 'the track': flat(105) }, y: 60, in: (s) => { const t = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]); return t.s > TUNNEL.mouth + 8 && t.s < TUNNEL.tip && Math.abs(t.side) < 7 }, gives: 'through the giant cone and over the gap' },
  { id: 'closed', place: 'rally', at: [plankAt(0)[0], plankAt(0)[2]], from: { 'the track': flat(330), 'the track back': flat(374, -1), 'the verge': flat(334, -7) }, on: onPlanks, in: (s) => { const p = plankAt(Math.floor(PLANKS / 2) + 5); return !s.fall && s.ride.at[1] > 4 && Math.hypot(s.ride.at[0] - p[0], s.ride.at[2] - p[2]) < 3 }, gives: 'over the pond, over the hole, barely' },
  { id: 'slide', place: 'rally', at: [220.5, 82], from: { 'the pit': flat(50, 22), 'the meadow': [216, 110] }, y: 40, on: (s) => s.ride.at[1] > 11 && s.ride.at[0] > 220, in: (s) => s.ride.at[1] > 16.4 && s.ride.at[0] > 219 && s.ride.at[0] < 265 && s.ride.at[2] > 74 && s.ride.at[2] < 92, gives: 'onto the giant cone, down the blue slide' },
  // ---- the ring road
  { id: 'rainbow', place: 'ring', at: [-14, 143], from: { 'the road': [6, 160], 'the road back': [-40, 160], 'the meadow': [-20, 120] }, in: rail('ring.rainbow'), gives: 'over the meadow, seven stripes, seven tones' },
  { id: 'bell', place: 'ring', at: ring(1012, 3.6), from: onRing(1012), in: says('board', (m) => m.what === 'bell'), gives: 'the can goes up; whoever jumps on it rings the bell' },
  { id: 'wash', place: 'ring', at: ring(448), from: onRing(455), in: says('wash'), gives: 'a clean cheese, foam' },
  { id: 'pins', place: 'ring', at: ring(826, -4.2), from: onRing(826), in: says('pins', (m) => m.weight >= 3), gives: 'pins on the road' },
  { id: 'cartons', place: 'ring', at: ring(628), from: onRing(628), in: says('burst'), gives: 'a wall of cartons bursts' },
  { id: 'ox', place: 'ring', at: ring(246, 1.6), from: onRing(246), in: says('toss'), gives: 'tossed high by an ox' },
  { id: 'belt', place: 'ring', at: [-102.2, 171.4], from: { 'the road': [-86, 151], 'the meadow': [-86, 178] }, in: rail('runner.belt'), gives: 'up to the rag road' },
  // ---- the plate
  { id: 'water', place: 'plate', at: [0, 222], from: { 'the start': [0, 250], 'the side': [18, 240] }, in: (s) => s.ride.at[2] < 210 && Math.abs(s.ride.at[0]) < 4 && !s.fall && s.ride.air < 1, gives: 'a leap over WATER' },
  { id: 'stairs', place: 'plate', at: [-14, 226], from: { 'the start': [10, 240], 'the road': [10, 212] }, in: on(-34, -18, 222, 230, 6), gives: 'up onto the bricks' },
  { id: 'town', place: 'plate', at: [HOUSES_AT[0]!.x, HOUSES_AT[0]!.z], from: { 'the start': [4, 256], 'the letters': [-2, 246] }, in: says('creak', (m, s) => near(m, s, 12)), gives: 'eleven houses fall, one after the other' },
  { id: 'shark', place: 'plate', at: [-10, 214.5], from: { 'the road': [2, 196], 'the south': [-6, 240] }, in: says('boing', (m) => m.what === 'shark'), gives: 'a cardboard shark folds round him' },
  // ---- the old west
  { id: 'plank', place: 'trail', at: [-215.9, 82.2], from: { 'the town': [-222, 98], 'the beach': [-229, 86], 'the river': [-226, 70] }, y: 20, in: on(-217, -210, 66, 80, 1.2), gives: 'onto the logs in the river' },
  { id: 'bridge', place: 'trail', at: [-236, 78], from: { 'the road': [-226, 93], 'the beach': [-224, 80] }, in: on(-238.5, -233.5, 38, 72, 1.2), gives: 'the footbridge to THE WEST' },
  { id: 'backs', place: 'trail', at: [-184, 112], from: { 'the street': [-172, 106], 'the prairie': [-176, 124] }, far: 14, in: on(-212, -183, 109, 115, 8.4), gives: 'over the backs of eight oxen' },
  { id: 'river', place: 'trail', at: [-214.5, 77], from: { 'the water': [-203, 72], 'the far bank': [-222, 62] }, y: 1, in: (s) => dry(s) && !s.fall && s.ride.at[1] > 1.4, gives: 'out of the river, up to the town' },
  // ---- flamingos
  { id: 'pier', place: 'coast', at: [10, -256], from: { 'the sand': [-3, -237], 'the chairs': [24, -236] }, in: on(4, 16, -320, -268, 2.4), gives: 'the pier with the holes, the giant' },
  { id: 'chairs', place: 'coast', at: [24, -236], from: { 'the boards': [2, -238], 'the hotel': [8, -224] }, in: says('boing', (m, s) => m.weight >= 3 && near(m, s)), gives: 'thrown from chair to chair' },
  { id: 'row', place: 'coast', at: [-2.4, -217], from: { 'the gate': [0, -190], 'the boards': [14, -212] }, in: says('plastic', (m, s) => near(m, s, 12)), gives: 'a hundred flamingos fall in a row' },
  // ---- last exit
  { id: 'devil', place: 'exit', at: [-204, -135], from: { 'the road': [-186, -147], 'the side': [-190, -118] }, in: says('whirl'), gives: 'round and round, onto the roof' },
  { id: 'billboard', place: 'exit', at: [BOARD.o[0], BOARD.o[2]], from: { 'the road': by(BILLBOARD.along - 22, 0), 'the other lane': by(BILLBOARD.along - 20, -4) }, in: (s) => !s.fall && s.ride.at[1] > BOARD.o[1] + 2, gives: 'up to the wires, and a tune begins' },
  { id: 'spring', place: 'exit', at: [-234.3, -153], from: { 'the road': [-214, -166], 'the side': [-226, -136] }, in: says('boing', (m, s) => near(m, s, 5)), gives: 'thrown into the tree house' },
]
