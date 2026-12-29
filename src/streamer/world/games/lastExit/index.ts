// Last Exit: pack a family into a station wagon and drive it away from a storm that eats the world.
import { atIn, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { PACKED } from '../../places/exit/luggage'
import { say } from '../../ride'
import { frameOf, REST } from '../../ride/cars'
import type { Car, Game, Input, Look, State } from '../../types'
import { newBoot } from './boot'
import { drawDropped } from './drop'
import { scenery } from './scenery'
import { hands, stepDrive, stepRest } from './drive'
import { tripEye } from './eye'
import { calm, dad, rider } from './folk'
import { exitMap, light } from './map'
import { inset } from './mirror'
import { Over } from './Over'
import { gossip } from './gossip'
import { bootful, packing, stepPack } from './pack'
import { stack } from './stack'
import type { Phase, Trip } from './state'
import { newStorm } from './storm'
import { DRIVE } from './street'
import { mouth, newTalk, stepTalk, speak } from './talk'
import { newTower, stepTower } from './tower'
import { wagon } from './wagon'
import { pulls, stepJump, stepWait, WAIT } from './trip'
import { depth, faceAt, faces, head, wall } from './wall'
import { along, at, beside, LONG } from './way'

const car = (s: State) => s.ride as Car
const blank = (): Required<Input> => ({ drive: 0, lean: 0, jump: false, squeak: false })
/** Out of the drive: five doors, a look at you, and round on the spot. Seconds. */
const OUT = { doors: 1.1, goes: 1.5, all: 4.1, to: 12 }

function enter(r: Trip, s: State, phase: Phase) {
  r.phase = phase
  r.since = s.tick
  say(s, `phase.${phase}`, 1, s.ride.at)
}
const since = (r: Trip, s: State) => (s.tick - r.since) / 60

export const lastExit: Game<Trip> = {
  id: 'lastExit', title: 'Last Exit', map: exitMap, ride: 'family', style: 'trash',
  begin(s, _w, level) {
    const c = car(s)
    return {
      level, phase: 'pack', since: s.tick, way: 0, off: 0, boot: newBoot(s.tick), tower: newTower(), storm: newStorm(DRIVE.x - 103), dropped: [], gone: [], all: [...PACKED],
      hang: 0, hangV: 0, was: { yaw: c.yaw, v: 0, off: 0, air: 0 }, keys: blank(), held: [0, 0], up: null, bag: -999, stuck: 0, seen: [0, 0], idle: 0, brake: 0, stopped: false, sneezed: 0, jump: null, landed: 0, talk: newTalk(), told: 0, glance: -999, used: { moved: false, turned: false }, sad: -999,
    }
  },
  input: (r, s, _w, input) => (r.phase === 'drive' ? hands(r, s, input) : {}),
  step(r, s, w, input) {
    const c = car(s), t = since(r, s)
    if (r.phase === 'pack') {
      // It comes up the street, a neighbour every nine seconds. While they hold their breath it does too.
      r.storm.x += (1.45 / 60) * (t > 45 ? 6 : 1)
      stepTower(r.tower, { side: 0, fore: 0, air: false })
      // The springs give by what is in it.
      const heavy = r.boot.packed.length + r.tower.up.length
      c.wheels.forEach((o, i) => { o.press = REST + (heavy * (i > 1 ? 0.02 : 0.008)) })
      if (Math.round(t * 60) === 330) speak(r, s, 'before')
      if (Math.round(t * 60) === 60 * 34) speak(r, s, 'late')
      if (r.up?.tick === s.tick && (r.up.id === 'tv' || r.up.id === 'lamp')) speak(r, s, `roof.${r.up.id}`)
      if (stepPack(r, s, input)) enter(r, s, 'out')
    } else if (r.phase === 'out') {
      r.storm.x += 6 / 60
      out(r, s, t)
    } else if (r.phase === 'drive') {
      stepDrive(r, s, w)
      stepJump(r, s, input)
      if (pulls(r, s)) {
        r.brake = c.v
        enter(r, s, 'wait')
      }
    } else if (r.phase === 'wait') {
      stepRest(r, s, w)
      if (stepWait(r, s, input)) enter(r, s, 'drive')
    }
    gossip(r, s)
    stepTalk(r, s)
    r.keys = { drive: input.drive ?? 0, lean: input.lean ?? 0, jump: !!input.jump, squeak: !!input.squeak }
  },
  key(r, key, s) {
    if (r.phase === 'pack' && key.toLowerCase() === 'q' && r.boot.hand) r.boot.hand.turned = !r.boot.hand.turned
    void s
  },
  draw(r, sink, s) {
    const c = car(s)
    const { far } = faces(r, s.tick), stands = r.storm.x - depth(r.storm.deep).wall
    wall(sink, stands, faceAt(r, c.at), s.tick, far, r.jump ? 15 : 0)
    if (r.phase === 'drive' && r.storm.reach > 0.02) head(sink, [stands, 0, c.at[2]], frameOf(c), r.storm.reach, faces(r, s.tick).near, s.tick)
    const mouth: V3 | null = r.storm.reach > 0.02 ? atIn(frameOf(c), [-5.6, 1.6, 0]) : null
    drawDropped(sink, r, mouth, s.tick)
    scenery(sink, r, s)
  },
  hero(r, sink, s) {
    const c = car(s), t = since(r, s), packs = r.phase === 'pack'
    const door = packs ? 1 : r.phase === 'out' ? 1 - ease(t / 0.18) : 0
    const { body, seat, roof } = wagon(sink, frameOf(c), c, door, r.hang)
    const bend = clamp((c.steer * c.v) / 22, -1, 1) * -1
    bootful(sink, body, r.boot, s.tick)
    people(r, sink, s, body, seat, bend)
    stack(sink, r.tower, roof, s.tick, r.up)
    if (packs) packing(sink, body, frameOf(c), r, s.tick, roof)
  },
  bot(r, s): Input {
    if (r.phase === 'pack') return { ...blank(), jump: (s.tick - r.since) % 40 === 20 }
    // Brakes for the hairpins, and takes every third bend too fast.
    const tight = Math.max(...[0, 8, 16, 26].map((d) => Math.abs(at(r.way + d).bend)))
    return follow(r, s, tight > 0.02 ? 16 : tight > 0.011 && Math.floor(r.way / 120) % 3 ? 19 : 24)
  },
  goal: (r) => ({ have: Math.min(1500, Math.max(0, Math.round(r.way))), need: 1500, done: r.way > LONG - 40, unit: 'm' }),
  eye: tripEye,
  look(r, s, _w, wide = 1054): Look {
    const { grey, drops } = depth(r.storm.deep)
    return { style: 'trash', front: { x: r.storm.x, way: 1, grey, drops }, weather: light(r.way, r.landed ? (s.tick - r.landed) / 60 : -1), inset: inset(r, s, wide) }
  },
  showing: () => [],
  Over,
}

function people(r: Trip, sink: Sink, s: State, body: Parameters<typeof rider>[1], seat: Parameters<typeof rider>[1], bend: number) {
  const packs = r.phase === 'pack', { tick } = s, t = since(r, s)
  const hits = tick - r.bag
  for (const who of ['mom', 'kid', 'grandma', 'dog'] as const) {
    if (packs && who === 'mom') continue
    if (who === 'kid' && r.phase === 'wait' && t > WAIT.out && t < WAIT.back) continue
    const m = calm()
    m.talk = mouth(r.talk, who, tick)
    const now = r.talk.now
    // They look back over their seats at what he is doing.
    if (packs) m.look = who === 'dog' ? 2.6 : who === 'kid' ? -2.5 : 2.5
    // Whoever talks turns to the others; the others now and then turn to him.
    else if (now?.who === who) m.look = Math.sin(now.from) * 0.7
    else m.look = Math.sin(tick / 70 + who.length * 2) * 0.4
    if (who === 'mom' && !packs) m.point = 0.35
    if (now?.who === 'all') m.wave = m.point = 0.9
    if (who === 'grandma' && hits < 60) Object.assign(m, { wave: hits < 9 ? 1 : 1 - hits / 60, look: 2.4, talk: 1 })
    // Not even a look at Dad.
    if (tick - r.sad < 260 && tick - r.sad > 100) Object.assign(m, { look: who === 'mom' ? 1.4 : who === 'kid' ? -1.4 : 1.4, talk: 0 })
    rider(sink, body, who, m, r.hang, bend, tick)
  }
  if (packs) return
  const glance = tick - r.glance, sad = tick - r.sad
  const lost = s.moments.some((m) => (m.kind === 'lost' || m.kind === 'taken') && tick - m.tick < 40)
  dad(sink, seat, car(s), bend, { back: r.phase === 'out' && t < OUT.goes ? 1 : 0, scared: Math.max(Math.abs(r.hang), Number(lost)), up: glance < 70 ? 1 : 0, shut: sad > 60 && sad < 200 ? 0.5 : 0 }, tick)
}

/** He reverses out of the drive and round, and the tower swings. */
function out(r: Trip, s: State, t: number) {
  const c = car(s), u = clamp((t - OUT.goes) / (OUT.all - OUT.goes))
  const go = ease(u), to = beside(OUT.to, 1.6)
  const turn = ease((u - 0.3) / 0.62)
  const was = c.at
  c.at = [mix(DRIVE.x, to[0], go), at(Math.max(0, along(c.at[0], c.at[2], 4).way)).y, mix(DRIVE.z, to[2], turn)]
  c.yaw = wrap(DRIVE.yaw + Math.PI * turn)
  c.v = (c.at[0] - was[0]) * 60 * -Math.cos(turn * Math.PI)
  c.pitch = 0
  c.roll = 0
  const spin = (turn - ease((u - 0.3 - 1 / ((OUT.all - OUT.goes) * 60)) / 0.62)) * 60 * Math.PI
  stepTower(r.tower, { side: clamp(-spin * 4.4, -12, 12), fore: 0, air: false })
  if (r.tower.tip) r.tower.lean = clamp(r.tower.lean, -26, 26)
  r.was = { yaw: c.yaw, v: c.v, off: 0, air: 0 }
  r.hangV += (((Math.abs(r.tower.lean) > 13 ? Math.sign(r.tower.lean) : 0) - r.hang) * 120 - r.hangV * 15) / 60
  r.hang += r.hangV / 60
  if (t < OUT.all) return
  c.v = 7
  r.way = OUT.to
  enter(r, s, 'drive')
}

/** Drives along the middle at such a speed, as somebody does who looks ahead. */
export function follow(r: Trip, s: State, speed: number, off = 0): Input {
  const c = car(s)
  if (r.phase !== 'drive') return blank()
  const p = beside(r.way + 5 + Math.max(0, c.v) * 0.55, off)
  const turn = wrap(Math.atan2(c.at[2] - p[2], p[0] - c.at[0]) - c.yaw)
  return { drive: c.v < speed - 0.5 ? 1 : c.v > speed + 1.5 ? -1 : 0, lean: clamp(-turn * 4.2, -1, 1), jump: false, squeak: false }
}
