import { at, atIn, stamp, type Frame, type Sink, type V3 } from './paint'
import { Sink as Buffer } from '../../deadwatch/ending/mesh'
import * as C from './index'
import * as O from './oddities'
import { roadTrip, team, river, mirror } from './trip'
import { hatOf } from '../hero/hats'
import { hats } from '../hats'
import { finch } from './figures/finch'
import { hamster } from './figures/hamster'
import { peg, PEG_HATS } from './figures/peg'
import { NECK, twin } from './figures/twin'
import { weasel as weaselOf } from './figures/weasel'
import { granny } from '../isle/people'
import { mole } from './figures/mole'
import { alone } from '../isle/pocket/draw'
import type { Does } from '../isle/pose'
import { ox as herdOx } from '../places/trail/oxen'

const DOES: readonly Does[] = ['waits', 'rides', 'hops', 'flies', 'sits', 'runs', 'cross', 'there', 'leaves', 'walks']
/** One and the same from picture to picture: so several of him in a row are a film of him. */
const SAME = {}
/** She who waits by the road (isle/people): `him` is where he stands whom she looks at, before her. */
function passenger(s: Sink, f: Frame, p: Record<string, number>): void {
  const one = new Buffer()
  granny(one, { does: DOES[p.does ?? 0]!, t: p.now ?? 0, now: p.now ?? 0, wave: p.wave ?? 0, point: p.does === 1 && !p.wrong ? 0 : null, wrong: p.wrong ?? 0, danger: p.danger ?? 0, v: 6, lean: 0, high: p.high ?? 0, squash: 0, nth: 0, falls: 0,
    asleep: p.asleep, far: 5, him: [p.x ?? 6, p.y ?? 2.4, p.z ?? 0], me: SAME })
  stamp(s, one, f)
}
/** Alive, at second `now`: how he looks after somebody at (x, y, z), and what he does when nothing else is going on. */
const alive = (s: Sink, f: Frame, p: Record<string, number>): unknown => C.duck(s, f, { ...p, mien: p.shut === undefined ? undefined : { shut: p.shut }, live: { now: p.now ?? 0, seed: p.seed ?? p.style ?? 0, him: p.far ? null : [p.x ?? 6, p.y ?? 2.4, p.z ?? 0], me: SAME } })
const gap = (s: Sink, f: Frame): void => { const one = new Buffer(); alone(one, 'duck'); stamp(s, one, f) }
const hat = (s: Sink, f: Frame, p: Record<string, number>): void => { const one = new Buffer(); hatOf('duck').draw(one, p.now ?? 0, { squeak: p.squeak ?? 0, thunk: p.thunk ?? 0 }); stamp(s, one, f, 2) }
/** Any of them, by its number in the list (hats/index.ts); one more is the beetle's. */
const lid = (s: Sink, f: Frame, p: Record<string, number>): void => { const one = new Buffer(); (hats[p.which ?? 0] ?? hatOf('top')).draw(one, p.now ?? 0, { speed: p.speed, lean: p.lean, turn: p.turn, thunk: p.thunk, squeak: p.squeak, works: p.works || undefined }); stamp(s, one, f, 2) }
const greg = (s: Sink, f: Frame, p: Record<string, number>): void => herdOx(s, f, { ...p, daisy: !p.coat, scarf: !p.coat, straw: !!p.coat, gaze: p.now ? undefined : [p.left ?? 0, p.up ?? 0], live: p.now ? { now: p.now, seed: p.coat ?? 0, him: [p.x ?? 9, 3, p.z ?? 0], me: SAME } : undefined })
const viewer = (s: Sink, f: Frame, p: Record<string, number>): void => peg(s, f, { colour: p.colour, hat: PEG_HATS[p.hat ?? 8], squash: p.squash, gaze: p.now ? undefined : [p.left ?? 0, p.up ?? 0], lids: p.lids, moustache: !!p.moustache, plaster: !!p.plaster, suitcase: !!p.suitcase, bubbles: !!p.bubbles, live: watched(p, p.colour) })
const watched = (p: Record<string, number>, seed = 0) => (p.now ? { now: p.now, seed, him: [p.x ?? 6, p.y ?? 2.4, p.z ?? 0], me: SAME } as const : undefined)
const runner = (s: Sink, f: Frame, p: Record<string, number>): void => {
  const t = (p.step ?? 0) * Math.PI * 2, run = p.speed ?? 0, foot = (x: number, ph: number, k: number) => [x + Math.cos(t + ph + (k > 0 ? 0.5 : 0)) * 0.32 * run, 0.13 + Math.max(0, Math.sin(t + ph + (k > 0 ? 0.5 : 0))) * 0.22 * run, 0.36 * k] as const
  hamster(s, { body: f, head: at(f, [0.62, 1.12, 0], p.look ?? 0), fore: [foot(0.42, 0, 1), foot(0.42, 0, -1)], hind: [foot(-0.5, Math.PI, 1), foot(-0.5, Math.PI, -1)], speed: run, wide: p.wide, shut: p.sleep, live: { now: p.now ?? 0, seed: 0, him: null, me: SAME } })
}
const beachMouse = (s: Sink, f: Frame, p: Record<string, number>): void => twin(s, f, at(f, NECK, p.look ?? 0), { now: p.now ?? 0, seed: 0, him: p.now ? [p.x ?? 6, p.y ?? 2.4, p.z ?? 0] : null, me: SAME })
/** Those of Last Exit and of the road, alive when there is a time. */
const seen = <P extends object>(draw: (s: Sink, f: Frame, p: P) => unknown, seed: number) => (s: Sink, f: Frame, p: Record<string, number>): unknown => draw(s, f, { ...p, live: watched(p, seed) } as unknown as P)
/** The old car, awake: it looks after somebody at (x, y, z). */
const oldCar = (s: Sink, f: Frame, p: Record<string, number>): void => C.oldCar(s, f, { ...p, live: p.now ? { now: p.now, seed: 0, him: [p.x ?? 9, p.y ?? 2.4, p.z ?? 0], me: SAME } : undefined })
/** She lies on a line that rises at its front: `rears` 1 is upright. */
const weasel = (s: Sink, f: Frame, p: Record<string, number>): void => {
  const a = (p.rears ?? 0) * 1.45, l = 1.45, o: V3 = [f.o[0], f.o[1] + 0.42, f.o[2]], up = Math.sin(a), along = Math.cos(a)
  weaselOf(s, { line: (d) => atIn({ ...f, o }, d < l ? [0.7 + (l - d) * along, (l - d) * up, 0] : [0.7 - (d - l), -0.25 * Math.min(1, (d - l) / 1.2) * (p.rears ?? 0), 0]), up: atIn({ ...f, o: [0, 0, 0] }, [-up, along, 0]), long: p.long ?? 1, looks: atIn({ ...f, o: [0, 0, 0] }, [Math.cos(p.turn ?? 0), p.nod ?? 0, -Math.sin(p.turn ?? 0)]),
    tips: p.tips, fore: p.fore, hind: p.hind, step: p.step, gape: p.gape, mien: { shut: p.shut } })
}
const models = { ...C, ...O, mole: seen(mole, 0), mom: seen(C.mom, 0), kid: seen(C.kid, 0), dog: seen(C.dog, 0), cone: seen(C.cone, 0), dummy: seen(C.dummy, 0), viewer, runner, beachMouse, junior: C.duckling, pet: C.stormWall,
  chair: C.grandma, hammer: C.grandma, knit: C.grandma, ring: C.grandma, atSea: C.bathDuck, roadTrip, team, river, mirror, passenger, greg, alive, gap, hat, lid, oldCar, finch, weasel }
type Model = Exclude<keyof typeof models, 'carPose' | 'headOf'>

export type Pose = Record<string, number>
type Knob = [key: string, label: string, value?: number, min?: number, max?: number, step?: number]
type Action = (t: number, p: Pose) => Pose
export interface Item {
  id: string
  name: string
  group: string
  draw(s: Sink, f: Frame, p: Pose): void
  knobs: Knob[]
  act: Action
  yaw: number
  pitch: number
}
const item = (group: string, id: Model, name: string, knobs: Knob[], act: Action,
  yaw = 0.71, pitch = 0.28): Item => ({ group, id, name, draw: models[id], knobs, act, yaw, pitch })

const look: Knob = ['look', 'Look', -0.23, -2.6, 2.6]
function race(id: Model, name: string) {
  const cargo: Knob[] = id === 'trolleyDuck' ? [['cones', 'Cones', 4, 0, 9, 1]] : []
  return item('Cone Rally', id, name, [['drive', 'Wobble'], ['turn', 'Wheels', 0, 0, 6.28],
    ['steer', 'Steer', 0, -1], look, ['win', 'Win'], ['lose', 'Lose'], ['eject', 'Eject'],
    ['squeeze', 'Squeeze'], ['air', 'Air'], ['wave', 'Wave'], ['stop', 'Stop'], ...cargo],
  t => ({ drive: t * 1.18, turn: t * 8, steer: 0.42 * Math.sin(3 * t), squeeze: Math.max(0, Math.sin(2 * t)) ** 4,
    air: Math.max(0, -Math.sin(2 * t)) }))
}

export const cast = [
  race('bathDuck', 'Bathtub'),
  race('shoeDuck', 'High-top'), race('trolleyDuck', 'Shopping trolley'), race('cabinetDuck', 'Filing cabinet'),
  race('tinyDuck', 'Grand Prix'),
  item('Motor pool', 'cardWheel', 'Paper wheel', [['turn', 'Turn', 0, 0, 6.28]],
    t => ({ turn: t * 5 }), 0.394),
  motor('cardCar', 'Cardboard car', -0.63), motor('racer', 'Number two', 0.42), motor('stuntCar', 'Stunt car'),
  motor('familyCar', 'Station wagon'),
  item('Last Exit', 'mirror', 'Rear view', [['shout', 'Scream', 1], ['speed', 'Spin'], ['sleep', 'Sleep']],
    t => ({ speed: t, shout: 0.48 + 0.48 * Math.sin(8 * t) }), 1.577, 0.091),
  item('Last Exit', 'roadTrip', 'Family trip', [['bend', 'Bend', 0, -1], ['speed', 'Drive'],
    ['closed', 'Roof', 1, 0, 1, 1], ['shout', 'Shout', 0.49], ['bags', 'Bags', 3, 0, 3, 1]],
    t => ({ bend: 0.71 * Math.sin(t * 3), speed: t, shout: 0.52 + 0.48 * Math.sin(t * 9) }), 0.623, 0.356),
  item('Trail West', 'team', 'Hitched up', [['step', 'Step'], ['refuse', 'Refuse'], ['chew', 'Chew']],
    t => ({ step: t, chew: 0.5 + 0.49 * Math.cos(t * 8) }), 0.351),
  item('Trail West', 'river', 'Seven oxen', [['count', 'Oxen', 7, 1, 7, 1], ['sway', 'Sway', 0, -1],
    ['step', 'Current'], ['flat', 'Flat']], t => ({ sway: Math.sin(t * 2), step: t,
      flat: Math.max(0, -Math.cos(t * 1.2)) ** 4 }), 0.791, 0.144),
  motor('coveredWagon', 'Covered wagon', 0.41),
  item('Motor pool', 'oldCar', 'Ghost driver', [['now', 'Time', 0, 0, 20], ['honk', 'Honk'], ['hit', 'Sag'],
    ['turn', 'Wheels', 0, 0, 6.29]], t => ({ turn: 6 * t, hit: 0.5 + 0.5 * Math.sin(t * 4),
    honk: Math.max(0, Math.sin(5 * t)) }), 0.67),
  family('mom', 'Mom'), family('kid', 'Kid'), family('grandma', 'Grandma'), family('dog', 'Dog'),
  item('Cone Rally', 'duck', 'Rubber duck', [['style', 'Style', 0, 0, 5, 1], ['flap', 'Flap'], ['wave', 'Wave'], ['quack', 'Quack'], ['nod', 'Nod', 0, -1], look,
    ['sleep', 'Sleep']], t => ({ quack: Math.max(0, Math.sin(4 * t)) ** 3, look: Math.sin(t) }), 0.7),
  item('Cone Rally', 'alive', 'What he does all day', [['style', 'Style', 1, 0, 5, 1], ['now', 'Time', 0, 0, 20]], t => ({ now: t }), 0.7),
  item('Island', 'gap', 'In the gap', [], () => ({}), 0.7),
  item('Island', 'hat', 'On his head', [['now', 'Time', 0, 0, 20], ['squeak', 'Squeak'], ['thunk', 'Thunk']], t => ({ now: t, squeak: Math.max(0, Math.sin(t * 3)) }), 0.7),
  item('Island', 'lid', 'Hats', [['which', 'Which', 0, 0, 31, 1], ['now', 'Time', 0, 0, 20], ['speed', 'Speed', 0, 0, 12], ['lean', 'Lean', 0, -1, 1], ['turn', 'Turn', 0, 0, 40], ['thunk', 'Thunk'], ['squeak', 'Squeak'], ['works', 'Works']],
    t => ({ now: t, speed: 6, turn: t * 6, lean: 0.4 * Math.sin(t * 2) }), 0.7),
  item('Cone Rally', 'starterDuck', 'Starter', [['push', 'Push'], look],
    t => ({ push: Math.max(0, Math.sin(6 * t)) ** 3 }), 0.572),
  walk('mother', 'Mother duck', 0.82), walk('duckling', 'Duckling', 0.82), walk('duckRow', 'Duck crossing', 0.32),
  item('Flip Lot', 'junior', 'Junior judge', [['score', 'Score', 10, -1, 10, 1],
    ['lift', 'Lift', 1], ['step', 'Step']], t => ({ step: t, lift: Math.min(1, 1 + Math.cos(t * 3)) }), 1.38),
  item('Flip Lot', 'judge', 'Judge', [['judge', 'Judge', 1, 0, 2, 1], ['score', 'Score', 10, -1, 10, 1],
    ['lift', 'Lift', 1], ['flip', 'Flip'], ['wish', 'Drawing', 0, 0, 4, 1], ['away', 'Away'], ['brow', 'Eyebrow'],
    ['blown', 'Blown off'], ['ears', 'Ears'], look], t => ({ lift: Math.min(1, 1 + Math.cos(4 * t)) }), 1.62),
  item('Flip Lot', 'jury', 'Jury', [['left', 'Left', 1], ['middle', 'Middle', 1], ['right', 'Right', 1],
    ['a', 'First', 10, 0, 10, 1], ['b', 'Second', 9, 0, 10, 1], ['c', 'Third', 0, -1, 10, 1],
    ['flip', 'Flip'], ['wish', 'Drawing', 0, 0, 4, 1], ['away', 'Away'], ['hold', 'Hold'], ['brow', 'Eyebrow'],
    ['blown', 'Blown off'], ['ears', 'Ears'], look],
    t => ({ left: Math.min(1, 1 + Math.cos(4 * t)), middle: Math.min(1, 1 + Math.cos(4 * t - 1)),
      right: Math.min(1, 1 + Math.cos(4 * t - 2)) }), 1.597, 0.194),
  item('Cone Rally', 'cone', 'Spectator', [['jump', 'Jump'], ['roll', 'Eyes'], ['lean', 'Lean', 0, -0.51, 0.51], ['now', 'Time', 0, 0, 20]],
    t => ({ jump: Math.max(0, Math.sin(6 * t)), roll: t, lean: 0.171 * Math.cos(t * 6) }), 1.117),
  item('Cone Rally', 'coneCrowd', 'Grandstand', [['beat', 'Beat'], ['jump', 'Jump', 1],
    ['count', 'Crowd', 32, 32, 64, 32], ['rain', 'Rain', 1, 0, 1, 1], look],
    t => ({ beat: 0.69 * t, look: 1.28 * Math.sin(t * 2) }), 1.19),
  item('Trail West', 'ox', 'Ox', [['step', 'Step'], ['run', 'Run'], ['graze', 'Graze'], ['refuse', 'Refuse'],
    ['chew', 'Chew'], ['toss', 'Toss'], look, ['sit', 'Loaf'], ['flat', 'Flat'], ['leap', 'Leap'],
    ['ears', 'Ears'], ['sleep', 'Sleep'], ['eat', 'Eat'], ['sneeze', 'Sneeze'], ['swell', 'Swell', 1, 1, 2.2],
    ['daisy', 'Daisy', 1, 0, 1, 1]], t => ({ step: 1.19 * t, run: 0.45, chew: 0.5 + 0.5 * Math.sin(10 * t),
      refuse: Math.max(0, Math.sin(2 * t)), toss: Math.max(0, Math.cos(t * 3)) * 0.68 }), 0.819, 0.22),
  item('Trail West', 'greg', 'Greg and his herd', [['coat', 'Which', 0, 0, 6, 1], ['sit', 'Loaf'], ['flat', 'Flat', 0, 0, 1, 1], ['stride', 'Stride'], ['step', 'Step', 0, 0, 6.28], look, ['nod', 'Nod', 0, -1, 1],
    ['graze', 'Graze'], ['lids', 'Lids', 0.42], ['ears', 'Ears', 0, -1, 1], ['chew', 'Chew'], ['fat', 'Fat', 1, 1, 2], ['tail', 'Tail', 0, -1, 1]], t => ({ step: t * 8, chew: 0.5 - 0.5 * Math.cos(t * 5), tail: 0.5 * Math.sin(t * 2) }), 0.8),
  item('Trail West', 'viewer', 'Clothes peg', [['colour', 'Colour', 0, 0, 7, 1], ['hat', 'Hat', 0, 0, 8, 1], ['squash', 'Squash', 0, -0.4, 0.7], ['left', 'Left', 0, -1, 1], ['up', 'Up', 0, -1, 1], ['lids', 'Lids'], ['now', 'Time', 0, 0, 20],
    ['moustache', 'Moustache', 0, 0, 1, 1], ['plaster', 'Plaster', 0, 0, 1, 1], ['suitcase', 'Suitcase', 0, 0, 1, 1], ['bubbles', 'Bubbles', 0, 0, 1, 1]], t => ({ now: t })),
  item('Island', 'runner', 'Must not stop', [['speed', 'Speed', 1, 0, 2], ['step', 'Step'], look, ['wide', 'Wide'], ['sleep', 'Sleep'], ['now', 'Time', 0, 0, 20]], t => ({ now: t, step: t * 3.3 }), 0.9),
  item('Coast', 'beachMouse', 'The other way round', [look, ['now', 'Time', 0, 0, 20]], t => ({ now: t }), 0.9),
  item('Coast', 'chair', 'Off duty', [['chair', 'Chair', 1, 0, 1, 1], ['kick', 'Foot'], ['sleep', 'Sleep', 1]],
    t => ({ kick: Math.max(0, Math.cos(2 * t)) ** 6 }), 0.783),
  item('Coast', 'hammer', 'No flamingos', [['hammer', 'Hammer', 0.35]], t => ({ hammer: 0.5 - 0.5 * Math.cos(t * 6) })),
  item('Coast', 'atSea', 'Wrong turn', [['sea', 'At sea', 1, 0, 1, 1], ['drive', 'Wake']], t => ({ drive: t })),
  item('Island', 'passenger', 'Grandma wants a lift', [['does', 'Does', 0, 0, 9, 1], ['now', 'Time', 0, 0, 20], ['wave', 'Wave'], ['danger', 'Danger'], ['wrong', 'Wrong', 0, 0, 1, 1], ['high', 'High'], ['asleep', 'Sleep']],
    t => ({ now: t }), 0.5),
  item('Island', 'knit', 'Passenger', [['knit', 'Knit'], ['backwards', 'Backwards', 1, 0, 1, 1], look],
    t => ({ knit: t * 2, look: Math.sin(t) * 0.5 }), -2.173),
  item('Island', 'ring', 'At the bus stop', [['ring', 'Ring', 1], ['wave', 'Wave'], look],
    t => ({ wave: 0.77 + 0.17 * Math.sin(7 * t) })),
  item('Island', 'duckStack', 'Five passengers', [['count', 'Ducks', 5, 1, 5, 1], ['lean', 'Lean', 0, -1],
    ['call', 'Call'], ['step', 'Step']], t => ({ step: t, call: 1, lean: Math.sin(t * 3) }), 0.78, 0.126),
  item('Island', 'cake', 'Do not shake', [['bottom', 'Bottom', 0.1, -0.4, 0.4], ['middle', 'Middle', -0.26, -0.5, 0.5],
    ['top', 'Top', 0.44, -0.5, 0.5], ['point', 'Flame', 0, -3.14, 3.14]],
    t => ({ middle: -0.29 * Math.sin(t * 3), top: 0.42 * Math.sin(t * 3 - 0.8) })),
  item('Island', 'packedDummy', '1x HUMAN', [['bonk', 'Look']], t => ({ bonk: 0.22 * Math.sin(t * 2) }), 1.162),
  item('Odd ones', 'beetle', 'Beetle', [['now', 'Time', 0, 0, 20], ['beat', 'Legs', 0, 0, 6.28], ['nod', 'Nod', 0, -1], ['look', 'Look', 0, -1], ['tip', 'Hat off'], ['feelers', 'Feelers', 0.4], ['holds', 'Holds it', 0, 0, 1, 1], ['cone', 'Cone', 0, 0, 1, 1]], t => ({ now: t }), 0.7),
  item('Odd ones', 'paper', 'His ball', [], () => ({})),
  item('Odd ones', 'smallStorm', 'Small storm', [['now', 'Time', 0, 0, 20], ['glad', 'Glad', 1], ['flash', 'Lightning'], ['sleeps', 'Sleep'], ['ah', 'Ah'], ['choo', 'Choo']], t => ({ now: t }), 0.7),
  item('Odd ones', 'scowl', 'Over him alone', [['now', 'Time', 0, 0, 20], ['flash', 'Lightning']], t => ({ now: t, flash: Math.max(0, Math.cos(4 * t)) ** 8 }), 1.4),
  item('Odd ones', 'bigStorm', 'The big one, asleep', [['now', 'Time', 0, 0, 20], ['full', 'Breath'], ['open', 'Eye'], ['brow', 'Brow', 0, -1], ['bubble', 'Bubble', 0, 0, 2.7], ['turns', 'Comes round']], t => ({ now: t, full: 0.5 + 0.5 * Math.sin(t) }), 0.5),
  item('Odd ones', 'painted', 'Shark', [['mouth', 'Mouth'], ['bend', 'Bend', 0, -1]], t => ({ mouth: 0.5 + 0.5 * Math.sin(t * 5) }), 0.6),
  item('Odd ones', 'green', 'Afraid of heights', [['squash', 'Squash', 0, -0.4, 0.4]], t => ({ squash: 0.2 * Math.sin(t * 6) }), 0.6),
  item('Odd ones', 'whirl', 'Dust devil', [['now', 'Time', 0, 0, 20]], t => ({ now: t }), 0.6, 0.12),
  item('Odd ones', 'jack', 'Jack in his box', [['now', 'Time', 0, 0, 20]], t => ({ now: t }), 0.7),
  birds('flamingo', 'Flamingo', 0.5), birds('flock', 'Lawn ornaments', 1.268),
  item('Last Exit', 'pet', 'Storm (1)', [['small', 'Small', 1, 0, 1, 1], ['shut', 'Shut'], ['belch', 'Belch']],
    t => ({ shut: Math.max(0, Math.cos(t * 2)) ** 22 }), 1.314, 0.212),
  storm('stormWall', 'Storm wall'),
  item('Last Exit', 'mole', 'Dad', [['now', 'Time', 0, 0, 20], ['wave', 'Waves'], ['scratch', 'Scratches his head'], ['x', 'Him, x', 6, -9, 9], ['y', 'Him, y', 2.4, 0, 9], ['z', 'Him, z', 0, -9, 9]], t => ({ now: t, wave: 0.5 + 0.5 * Math.cos(t), scratch: Math.max(0, -Math.cos(t)) }), 0.7),
  item('Flip Lot', 'dummy', 'Crash dummy', [['slide', 'Slide', 0, -1], ['spin', 'Spin'], ['bonk', 'Bonk'], ['now', 'Time', 0, 0, 20]],
    t => ({ slide: 0.46 * Math.sin(t * 2), bonk: Math.max(0, Math.cos(4 * t)) }), 1.194, 0.177),
  item('Alp', 'finch', 'Goldfinch', [['flies', 'Flies'], ['open', 'Wings'], ['lift', 'Lifts them', 0, -1.2, 1.2], ['bends', 'Bends them', 0, -1.2, 1.2], ['turn', 'Turn', 0, -3, 3], ['nod', 'Nod', 0, -1, 1], ['tips', 'Tips', 0, -1, 1], ['crouch', 'Crouch'],
    ['puff', 'Puff'], ['gape', 'Beak'], ['fans', 'Tail'], ['tail', 'Tail up', 0, -1, 1]], t => ({ turn: 1.1 * Math.sin(t), puff: 0.5 + 0.5 * Math.sin(t * 0.7) }), 0.7),
  item('Alp', 'weasel', 'Weasel', [['rears', 'Upright'], ['long', 'Longer', 1, 1, 2.6], ['turn', 'Turn', 0, -1.6, 1.6], ['nod', 'Nod', 0, -1, 1], ['tips', 'Tips', 0, -1, 1], ['fore', 'Forelegs', 0, -1.6, 1], ['hind', 'Hind legs', 0, -1.6, 1], ['step', 'Step'], ['gape', 'Mouth'], ['shut', 'Lids']],
    t => ({ rears: 0.5 - 0.5 * Math.cos(t), turn: Math.sin(t * 1.7) }), 0.7),
  item('Last Exit', 'pigeon', 'Pigeon', [['step', 'Walk', 0, 0, 6.28], ['flap', 'Flap'], ['scared', 'Fear'], ['shut', 'Lids'], look, ['left', 'Eyes left', 0, -1, 1], ['up', 'Eyes up', 0, -1, 1]], t => ({ step: t * 9 }), 0.7),
  item('Coast', 'seagull', 'Seagull', [['flap', 'Flap', 0.53], look, ['steal', 'Snatch'],
    ['prize', 'Chip', 1, 0, 1, 1], ['shut', 'Lids', 0.42], ['left', 'Eyes left', 0, -1, 1], ['up', 'Eyes up', 0, -1, 1]], t => ({ flap: 0.6 + 0.38 * Math.sin(11 * t),
      steal: Math.max(0, Math.cos(t * 3)) ** 6 }), 0.916),
]

function motor(id: Model, name: string, yaw = 0.56) {
  const extra: Knob[] = id === 'coveredWagon' ? [['barrels', 'Barrels', 1, 0, 1, 1], ['sag', 'Sag'],
    ['sagX', 'Along', -1.57, -3.6, 0.5], ['sagZ', 'Across', 0, -1.3, 1.3], ['coupled', 'Train', 0, 0, 1, 1]] : []
  if (id === 'cardCar') extra.push(['bites', 'Bites', 0, 0, 3, 1], ['flat', 'Paper'], ['peel', 'Peel'],
    ['loose', 'No wheels', 0, 0, 1, 1])
  if (id === 'familyCar') extra.push(['closed', 'Roof', 1, 0, 1, 1], ['hatch', 'Hatch'], ['open', 'Doors'],
    ['door', 'Door', 2, 0, 4, 1], ['off', 'Off'], ['tape', 'Tape'], ['gone', 'Delete', 0, 0, 16, 1])
  return item('Motor pool', id, name, [['turn', 'Wheels', 0, 0, 6.28], ['steer', 'Steer', 0, -0.54, 0.54],
    ['fl', 'Front L'], ['fr', 'Front R'], ['bl', 'Back L'], ['br', 'Back R'],
    ['roll', 'Roll', 0, -0.27, 0.27], ['pitch', 'Pitch', 0, -0.26, 0.26],
    ['honk', 'Honk'], ['hit', 'Bump'], ['burst', 'Break apart'], ...extra],
  t => {
    const s = Math.sin(t * 3), a = 0.27 + 0.18 * Math.sin(8 * t)
    return { turn: t * 6, steer: 0.31 * s, fl: a, fr: 0.47 - a, bl: 0.47 - a, br: a,
      roll: 0.083 * s, pitch: 0.046 * Math.cos(t * 4), honk: Math.max(0, Math.sin(t * 4)) ** 5,
      hit: Math.max(0, Math.sin(t * 2 - 2)) ** 9 }
  }, yaw, 0.32)
}

function family(id: Model, name: string) {
  const knobs: Knob[] = [['talk', 'Talk'], ['point', 'Point'], ['wave', 'Wave'], ['sleep', 'Sleep'], look,
    ['lean', 'Lean', 0, -0.86, 0.86], ['out', 'Window', 0, -1], ['sit', 'Sit'], ['scream', 'Scream'],
    ['run', 'Run'], ['step', 'Step'], ['carry', 'Carry'], ['getOut', 'Get out', 0, -1], ['now', 'Time', 0, 0, 20]]
  if (id === 'mom') knobs.push(['map', 'Map'])
  if (id === 'grandma') knobs.push(['swing', 'Handbag'])
  if (id === 'kid') knobs.push(['spin', 'Propeller'])
  return item('Last Exit', id, name, knobs,
    t => ({ talk: 0.48 + 0.48 * Math.sin(13 * t), lean: 0.083 * Math.sin(5 * t),
      point: id === 'mom' ? 0.93 : 0, wave: id === 'grandma' || id === 'dog' ? 0.65 + 0.29 * Math.sin(7 * t) : 0,
      spin: t * 1.73, sleep: id === 'kid' ? Math.max(0, Math.sin(t)) : 0 }), 1.12, 0.184)
}

function walk(id: Model, name: string, yaw: number) {
  return item('Crossing', id, name, [['step', 'Step'], ['jump', 'Hop'], ['call', 'Call'], look, ['flat', 'Flat']],
    t => ({ step: t * 1.48, call: Math.max(0, Math.sin(3 * t)), jump: 0.44 * Math.max(0, Math.sin(4 * t)) }),
    yaw, 0.231)
}

function birds(id: Model, name: string, yaw: number) {
  return item('Coast', id, name, [['turn', 'Turn', 0, -3.14, 3.14], ['nod', 'Nod', 0, -1, 1],
    ['wobble', 'Wobble', 0, -0.4, 0.4], ['mould', 'Mould', 0, 0, 2, 1], ['seed', 'Which', 0, 0, 40, 1], ['left', 'Eyes left', 0, -1, 1], ['up', 'Eyes up', 0, -1, 1]], t => ({ turn: -1.21 * (1 + Math.tanh(Math.cos(t * 2) * -6)) }), yaw, 0.181)
}

function storm(id: Model, name: string) {
  const extra: Knob[] = id === 'stormWall' ? [['shut', 'Shut'], ['suck', 'Wire'], ['sneeze', 'Sneeze'],
    ['belch', 'Belch']] : []
  return item('Last Exit', id, name, [['flash', 'Lightning'], ['glare', 'Glare', 0, -1, 1], ['chase', 'Chase'], ...extra],
    t => ({ flash: Math.max(0, Math.cos(4 * t)) ** 8, chase: 0.5 + 0.47 * Math.sin(5 * t) }), 1.361, 0.198)
}
