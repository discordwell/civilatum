import { type Frame, type Sink } from './paint'
import * as C from './index'
import { roadTrip, team } from './trip'

const models = { ...C, roadTrip, team }
type Model = Exclude<keyof typeof models, 'carPose'>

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
  return item('Cone Rally', id, name, [['drive', 'Wobble'], ['turn', 'Wheels', 0, 0, 6.28],
    ['steer', 'Steer', 0, -1], look, ['win', 'Win'], ['lose', 'Lose'], ['eject', 'Eject']],
  t => ({ drive: t * 1.18, turn: t * 8, steer: 0.42 * Math.sin(3 * t), win: Math.max(0, Math.sin(2 * t - 2)) }))
}

export const cast = [
  race('bathDuck', 'Bathtub'),
  race('shoeDuck', 'High-top'), race('trolleyDuck', 'Shopping trolley'), race('cabinetDuck', 'Filing cabinet'),
  race('tinyDuck', 'Grand Prix'),
  motor('cardCar', 'Cardboard car'), motor('racer', 'Number two', 0.42), motor('stuntCar', 'Stunt car'),
  motor('familyCar', 'Station wagon'),
  item('Last Exit', 'roadTrip', 'Family trip', [['bend', 'Bend', 0, -1], ['speed', 'Drive'],
    ['shout', 'Shout', 0.49], ['bags', 'Bags', 3, 0, 3, 1]],
    t => ({ bend: 0.71 * Math.sin(t * 3), speed: t, shout: 0.52 + 0.48 * Math.sin(t * 9) }), 0.623, 0.356),
  item('Trail West', 'team', 'Hitched up', [['step', 'Step'], ['refuse', 'Refuse'], ['chew', 'Chew']],
    t => ({ step: t, chew: 0.5 + 0.49 * Math.cos(t * 8) }), 0.351),
  motor('coveredWagon', 'Covered wagon', 0.41),
  item('Motor pool', 'oldCar', 'Ghost driver', [['honk', 'Honk'], ['hit', 'Sag'],
    ['turn', 'Wheels', 0, 0, 6.29]], t => ({ turn: 6 * t, hit: 0.5 + 0.5 * Math.sin(t * 4),
    honk: Math.max(0, Math.sin(5 * t)) }), 0.67),
  family('mom', 'Mom'), family('kid', 'Kid'), family('grandma', 'Grandma'), family('dog', 'Dog'),
  walk('mother', 'Mother duck', 0.82), walk('duckling', 'Duckling', 0.82), walk('duckRow', 'Duck crossing', 0.32),
  item('Flip Lot', 'judge', 'Judge', [['judge', 'Judge', 1, 0, 2, 1], ['score', 'Score', 10, 0, 10, 1],
    ['lift', 'Lift', 1]], t => ({ lift: Math.min(1, 1 + Math.cos(4 * t)) }), 1.62),
  item('Flip Lot', 'jury', 'Jury', [['left', 'Left', 1], ['middle', 'Middle', 1], ['right', 'Right', 1],
    ['a', 'First', 10, 0, 10, 1], ['b', 'Second', 9, 0, 10, 1], ['c', 'Third', 0, 0, 10, 1]],
    t => ({ left: Math.min(1, 1 + Math.cos(4 * t)), middle: Math.min(1, 1 + Math.cos(4 * t - 1)),
      right: Math.min(1, 1 + Math.cos(4 * t - 2)) }), 1.597, 0.194),
  item('Cone Rally', 'cone', 'Spectator', [['jump', 'Jump'], ['roll', 'Eyes'], ['lean', 'Lean', 0, -0.51, 0.51]],
    t => ({ jump: Math.max(0, Math.sin(6 * t)), roll: t, lean: 0.171 * Math.cos(t * 6) }), 1.117),
  item('Cone Rally', 'coneCrowd', 'Grandstand', [['beat', 'Beat'], ['jump', 'Jump', 1]],
    t => ({ beat: 0.69 * t }), 1.38),
  item('Trail West', 'ox', 'Ox', [['step', 'Step'], ['run', 'Run'], ['graze', 'Graze'], ['refuse', 'Refuse'],
    ['chew', 'Chew'], ['toss', 'Toss'], look], t => ({ step: 1.19 * t, run: 0.45, chew: 0.5 + 0.5 * Math.sin(10 * t),
      refuse: Math.max(0, Math.sin(2 * t)), toss: Math.max(0, Math.cos(t * 3)) * 0.68 }), 0.819, 0.22),
  birds('flamingo', 'Flamingo', 0.5), birds('flock', 'Lawn ornaments', 1.268),
  storm('stormCloud', 'Personal storm'), storm('stormWall', 'Storm wall'),
  item('Flip Lot', 'dummy', 'Crash dummy', [['slide', 'Slide', 0, -1], ['spin', 'Spin'], ['bonk', 'Bonk']],
    t => ({ slide: 0.46 * Math.sin(t * 2), bonk: Math.max(0, Math.cos(4 * t)) }), 1.194, 0.177),
  item('Coast', 'seagull', 'Seagull', [['flap', 'Flap', 0.53], look, ['steal', 'Snatch'],
    ['prize', 'Chip', 1, 0, 1, 1]], t => ({ flap: 0.6 + 0.38 * Math.sin(11 * t),
      steal: Math.max(0, Math.cos(t * 3)) ** 6 }), 0.916),
]

function motor(id: Model, name: string, yaw = 0.56) {
  return item('Motor pool', id, name, [['turn', 'Wheels', 0, 0, 6.28], ['steer', 'Steer', 0, -0.54, 0.54],
    ['fl', 'Front L'], ['fr', 'Front R'], ['bl', 'Back L'], ['br', 'Back R'],
    ['roll', 'Roll', 0, -0.27, 0.27], ['pitch', 'Pitch', 0, -0.26, 0.26],
    ['honk', 'Honk'], ['hit', 'Bump'], ['burst', 'Break apart']],
  t => {
    const s = Math.sin(t * 3), a = 0.27 + 0.18 * Math.sin(8 * t)
    return { turn: t * 6, steer: 0.31 * s, fl: a, fr: 0.47 - a, bl: 0.47 - a, br: a,
      roll: 0.083 * s, pitch: 0.046 * Math.cos(t * 4), honk: Math.max(0, Math.sin(t * 4)) ** 5,
      hit: Math.max(0, Math.sin(t * 2 - 2)) ** 9 }
  }, yaw, 0.32)
}

function family(id: Model, name: string) {
  const knobs: Knob[] = [['talk', 'Talk'], ['point', 'Point'], ['wave', 'Wave'], ['sleep', 'Sleep'], look,
    ['lean', 'Lean', 0, -0.86, 0.86], ['out', 'Window', 0, -1], ['sit', 'Sit']]
  if (id === 'kid') knobs.push(['spin', 'Propeller'])
  return item('Last Exit', id, name, knobs,
    t => ({ talk: 0.48 + 0.48 * Math.sin(13 * t), lean: 0.083 * Math.sin(5 * t),
      point: id === 'mom' ? 0.93 : 0, wave: id === 'grandma' || id === 'dog' ? 0.65 + 0.29 * Math.sin(7 * t) : 0,
      spin: t * 1.73, sleep: id === 'kid' ? Math.max(0, Math.sin(t)) : 0 }), 1.12, 0.184)
}

function walk(id: Model, name: string, yaw: number) {
  return item('Crossing', id, name, [['step', 'Step'], ['jump', 'Hop'], ['call', 'Call'], look],
    t => ({ step: t * 1.48, call: Math.max(0, Math.sin(3 * t)), jump: 0.44 * Math.max(0, Math.sin(4 * t)) }),
    yaw, 0.231)
}

function birds(id: Model, name: string, yaw: number) {
  return item('Coast', id, name, [['turn', 'Turn', 0, -3.14, 3.14], ['nod', 'Nod', 0, -1, 1],
    ['wobble', 'Wobble', 0, -0.4, 0.4]], t => ({ turn: -1.21 * (1 + Math.tanh(Math.cos(t * 2) * -6)) }), yaw, 0.181)
}

function storm(id: Model, name: string) {
  return item('Last Exit', id, name, [['flash', 'Lightning'], ['glare', 'Glare', 0, -1, 1], ['chase', 'Chase']],
    t => ({ flash: Math.max(0, Math.cos(4 * t)) ** 8, chase: 0.5 + 0.47 * Math.sin(5 * t) }), 1.361, 0.198)
}
