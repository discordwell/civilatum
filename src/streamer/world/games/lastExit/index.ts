// Last Exit: pack a family into a station wagon and drive it away from a storm that eats the world.
import { atIn, mix3, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { at as put, puff } from '../../../roll/props/kit'
import { say } from '../../ride'
import { frameOf, HUGE, REST } from '../../ride/cars'
import { STUFF, type Car, type Game, type Input, type Look, type Sounds, type State, type World } from '../../types'
import { newBoot, turn } from './boot'
import { drawDropped } from './drop'
import { hands, setGo, stepDrive, stepLoad, stepRest } from './drive'
import { alone, arrived, camp, END, ends, posed, rollOut, row, stepEnd, stillIn } from './end'
import { tripEye } from './eye'
import { calm, dad, furious, rider, type Mood, type Who } from './folk'
import { good, roadOf, roundOf } from './goods'
import { gossip } from './gossip'
import { drawChase, granAloft, HOME_AT, newChase, stepHome, stepYard, yard } from './home'
import { exitMap, homeMap, light } from './map'
import { inset } from './mirror'
import { cube, fogNow, grown, has, newOdd, packedFamily, sense, showing, stepOdd, tee, under, wraps } from './odd'
import { ahead } from './others'
import { Over } from './Over'
import { bootful, packing, stepPack } from './pack'
import { scenery } from './scenery'
import { stack, stood } from './stack'
import type { Phase, Trip } from './state'
import { bonkAt, newStorm } from './storm'
import { DRIVE } from './street'
import { mouth, newTalk, speak, stepTalk } from './talk'
import { newTower, stepTower, tall } from './tower'
import { pulls, stepJump, stepWait, WAIT } from './trip'
import { wagon } from './wagon'
import { depth, faceAt, head, reaches, wall } from './wall'
import { along, at, BACK, beside, LONG } from './way'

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
/** How bright a flash of lightning is just now, 0 to 1: every seven seconds, up at once and slowly out, and it never flickers. */
const lightning = (tick: number): number => {
  const u = (tick % 431) / 60
  return u < 0.07 ? u / 0.07 : u < 0.9 ? (1 - (u - 0.07) / 0.83) ** 2 : 0
}
/** So far before the middle of the car are its headlights. */
const NOSE = 3.9
const there = (r: Trip, s: State) => (r.stopped_ ? (s.tick - r.stopped_) / 60 : -1)

/** What it wants to have again: the most that has ever arrived, and that they have been there. */
interface Kept { best: number; of: number; level: number }

export const lastExit: Game<Trip> = {
  id: 'lastExit', title: 'Last Exit', map: exitMap, ride: 'family', style: 'trash', linger: END.over,
  begin(s, _w, level, before) {
    const c = car(s), round = roundOf(level), tower = newTower()
    tower.up = round.up.map((id) => ({ id, tall: good(id).size[1], weight: good(id).weight }))
    const r: Trip = {
      level, phase: 'pack', since: s.tick, way: 0, off: 0, boot: newBoot(s.tick, round.list, round.packed), tower, storm: newStorm(DRIVE.x - 84 + round.nearer), dropped: [], gone: [], lamp: 1e4, paused: false, taps: 0, tapped: 0, key: 0,
      all: round.list.length ? [...round.list] : [...round.up],
      hang: 0, hangV: 0, was: { yaw: c.yaw, v: 0, off: 0, air: 0 }, keys: blank(), raw: null, held: [0, 0], up_: 0, up: null, bag: -999, stuck: 0, seen: [0, 0], idle: 0, brake: 0, stopped: false, sneezed: 0,
      jump: null, landed: 0, stopped_: 0, chase: null, been: level > 0 || !!(before as Kept | undefined)?.of, odd: newOdd(), again: 0, talk: newTalk(), told: 0, glance: -999, used: { moved: level > 0, turned: level > 0, drove: level > 0, steered: level > 0 }, sad: -999,
    }
    if (round.home) {
      // They are at the other end, all in the car, and she is up there already.
      const from = BACK.beside(9, 0)
      Object.assign(c, { at: from, yaw: wrap(BACK.at(9).yaw) })
      Object.assign(r, { chase: newChase(), phase: 'drive', way: 9, was: { yaw: c.yaw, v: 0, off: 0, air: 0 } })
      speak(r, s, 'home')
    }
    return r
  },
  maps: (level) => (roundOf(level).home ? homeMap : exitMap),
  keep: (r): Kept => ({ best: arrived(r), of: r.all.length, level: r.level }),
  input(r, s, _w, input) {
    r.raw = input
    return r.phase === 'drive' ? hands(r, s, input) : {}
  },
  holds: (r) => r.paused,
  step(r, s, w, given) {
    // The stars, and the moon; past the canyon it is noon.
    s.night = roundOf(r.level).night && !r.landed ? 0.5 : 0
    if (r.paused) return
    const input = r.raw ?? given
    r.raw = null
    const c = car(s), t = since(r, s)
    if (r.phase === 'pack') {
      // It comes up the street, a neighbour every nine seconds. While they hold their breath it does too.
      if (!r.boot.hand?.roof || r.tower.up.length) r.storm.x += (1.45 / 60) * (t > 45 ? 6 : 1)
      stepTower(r.tower, { side: 0, fore: 0, air: false })
      // The springs give by what is in it.
      const heavy = r.boot.packed.length + r.tower.up.length
      c.wheels.forEach((o, i) => { o.press = REST + heavy * (i > 1 ? 0.02 : 0.008) })
      if (Math.round(t * 60) === 330) speak(r, s, 'before')
      if (Math.round(t * 60) === 60 * 34) speak(r, s, 'late')
      if (r.up?.tick === s.tick && (r.up.id === 'tv' || r.up.id === 'lamp')) speak(r, s, `roof.${r.up.id}`)
      // Whoever has nothing to pack drives off after three seconds.
      if (stepPack(r, s, input) && (r.all.length > 7 || t > 3)) enter(r, s, 'out')
    } else if (r.phase === 'out') {
      // It hurries, but never stands behind them already when he gets the wheel.
      if (r.storm.x < at(0).x - 36) r.storm.x += 6 / 60
      out(r, s, t)
    } else if (r.chase) home(r, s, w)
    else if (r.phase === 'drive') {
      r.used.drove ||= !!input.drive
      r.used.steered ||= !!input.lean || r.way > 140
      stepDrive(r, s, w)
      stepJump(r, s, input)
      if (r.landed && ends(r.way)) enter(r, s, 'end')
      else if (pulls(r, s)) {
        r.brake = Math.abs(c.v)
        enter(r, s, 'wait')
      }
    } else if (r.phase === 'wait') {
      stepRest(r, s, w)
      if (stepWait(r, s, input)) enter(r, s, 'drive')
    } else if (r.phase === 'end') {
      stepRest(r, s, w)
      if (!r.stopped_) {
        if (rollOut(r, s)) r.stopped_ = s.tick
      } else {
        c.v = c.side = 0
        // Whoever has seen it before may go on.
        const t0 = there(r, s)
        if (r.been && input.jump && !r.keys.jump && t0 > 1 && t0 < END.boot - 0.2) r.stopped_ -= Math.round((END.boot - t0) * 60)
        stepEnd(r, s)
      }
      if (r.storm.mood !== 'sleeps') Object.assign(r.storm, { mood: 'sleeps', since: s.tick })
    }
    if (!r.chase) stepOdd(r, s)
    gossip(r, s)
    stepTalk(r, s)
    r.keys = { drive: input.drive ?? 0, lean: input.lean ?? 0, jump: !!input.jump, squeak: !!input.squeak }
  },
  key(r, key) {
    if (key.toLowerCase() === 'p') r.paused = !r.paused && !r.stopped_
    else if (r.paused && (key === 'Enter' || key === ' ')) {
      r.paused = false
      r.keys = { ...r.keys, jump: true }
      return
    }
    if (r.paused || r.phase !== 'pack') return
    if (key === ' ') r.taps = Math.min(r.taps + 1, 6)
    if (key.toLowerCase() !== 'q') return
    turn(r.boot)
    r.used.turned = true
  },
  draw(r, sink, st, _w, shot) {
    const s = posed(r, st)
    if (r.chase) {
      drawChase(sink, r, s)
      return drawDropped(sink, r, null, s.tick)
    }
    const c = car(s), stands = r.storm.x - depth(r.storm.deep).wall
    scenery(sink, r, s)
    wall(sink, r, stands, c.at, s.tick, has(s, 'stormAhead') && r.odd.spits < 3 ? r.odd.wall : undefined, shot.w < shot.h * 1.3)
    const tail = sense(s) < 0 ? turned(c.at, c.yaw + Math.PI) : frameOf(c)
    const mouth = reaches(r) ? head(sink, r, [stands, 0, faceAt(r, c.at)], tail, s.tick, shot.at) : null
    drawDropped(sink, r, mouth, s.tick)
    if (r.odd.gran) tee(sink, turned(r.odd.gran, at(r.way).yaw + Math.PI), 0.5 + 0.5 * Math.sin(s.tick * 0.16))
    if (r.stopped_) camp(sink, r, s, atIn(frameOf(c), [-1, 5.5, 0]), there(r, s))
  },
  hero(r, sink, st) {
    const s = posed(r, st)
    const from = sink.n
    drawCar(r, sink, s)
    if (has(s, 'hugeCar') && r.phase === 'drive') grown(sink, from, car(s).at, HUGE)
  },
  bot(r, s): Input {
    if (r.phase === 'pack') return { ...blank(), jump: (s.tick - r.since) % 40 === 20 }
    // Brakes for the hairpins, and takes every third bend too fast.
    const tight = Math.max(...[0, 8, 16, 26].map((d) => Math.abs(roadOf(r).at(r.way + d).bend)))
    return follow(r, s, tight > 0.02 ? 16 : tight > 0.011 && Math.floor(r.way / 120) % 3 ? 19 : 24)
  },
  goal: (r) => ({ have: Math.min(1500, Math.max(0, Math.round(r.way))), need: 1500, done: r.stopped_ > 0, unit: 'm' }),
  eye: tripEye,
  look(r, s, _w, wide = 1054): Look {
    if (r.chase) {
      const there_ = Math.max(0, 3 - r.way / 40)
      return { style: 'trash', front: { x: r.stopped_ ? -900 : r.chase.x, way: 1, grey: 22, drops: 16 }, weather: light(LONG - r.way, there_ > 0 ? there_ : -1), inset: inset(r, s, wide) }
    }
    const { grey, drops } = depth(r.storm.deep), ahead = has(s, 'stormAhead') && r.odd.spits < 3
    const { night } = roundOf(r.level), lamp = r.tower.up.at(-1)?.id === 'lamp', dark = night && !r.landed
    const weather = light(r.way, r.landed ? (s.tick - r.landed) / 60 : -1, night ? (lamp ? 1 : 0.35) : null, night && !lamp && r.phase === 'drive' ? lightning(s.tick) : 0)
    // The headlights: down on the road, and as far as he has to see.
    const f = frameOf(car(s)), beam = dark && r.phase !== 'pack' ? { at: atIn(f, [NOSE, 1.5, 0]), way: [f.x[0], f.x[2]] as const, reach: 46 } : null
    if (has(s, 'rainUp')) weather.rain = -0.75
    const fog = fogNow(r, s)
    if (fog) {
      const near = (far: number, close: number): number => 1 / mix(1 / Math.max(1, far), 1 / close, fog), high = tall(r.tower)
      Object.assign(weather, { haze: [near(weather.haze[0], high * 1.2 + 9), near(weather.haze[1], high * 1.55 + 22)], low: mix3(weather.low, [0.74, 0.75, 0.78], fog), top: mix3(weather.top, [0.7, 0.72, 0.77], fog) })
    }
    return { style: 'trash', front: ahead ? { x: r.odd.wall + 26, way: -1, grey: 20, drops: 12 } : { x: r.storm.x, way: 1, grey, drops }, weather, beam, inset: inset(r, s, wide) }
  },
  hear(r, s): Sounds {
    // The radio. The station goes in the desert, and the nearer the storm; it keeps still for the good TV, for the loo and in the air.
    const t = since(r, s), near = clamp(1 - (car(s).at[0] - r.storm.x - 20) / 60)
    const breath = r.phase === 'pack' && !!r.boot.hand?.roof && !r.tower.up.length
    const tv = s.moments.some((m) => m.what === 'tv' && (m.kind === 'lost' || m.kind === 'taken') && s.tick - m.tick < 240)
    const hush = breath || tv || !!r.jump || (r.phase === 'wait' && !r.stopped && t < WAIT.goes) || s.tick - r.sad < 240
    return { band: 'radio', hush: hush || r.paused || (r.stopped_ > 0 && there(r, s) > END.boot), lost: r.chase || r.phase === 'end' ? 0 : clamp(Math.max(near, r.way > 420 && r.way < 1420 ? 0.35 + 0.35 * Math.sin(r.way / 37) : 0)) }
  },
  showing: (r, s) => showing(r, s),
  Over,
}

function drawCar(r: Trip, sink: Sink, s: State) {
  const c = car(s), t = since(r, s), packs = r.phase === 'pack', t0 = there(r, s), o = r.odd
  const door = packs ? 1 : r.phase === 'out' ? 1 - ease(t / 0.18) : t0 > 0 && !r.chase ? ease((t0 - 0.3) / 0.25) : 0
  // Five doors, bang bang bang bang bang.
  const bang = (i: number) => (r.phase === 'out' ? 1 - ease((t - 0.2 - i * 0.17) / 0.12) : t0 > 0 ? ease((t0 - END.doors - i * 0.05) / 0.16) : 0)
  const off = o.door ? { i: o.door.i, off: ease((s.tick - o.door.tick) / 26) * (1 - ease((s.tick - o.door.tick - 160) / 20)) } : null
  const { body, seat, roof } = wagon(sink, frameOf(c), c, { door, doors: [bang(0), bang(1), bang(2), bang(3)], taped: o.taped, off }, r.hang)
  if (roundOf(r.level).night && !packs && !r.landed) for (const k of [-1, 1]) puff(sink, put(body, [3.92, 1.35, 1.33 * k]), [0.07, 0.31, 0.31], [1, 0.95, 0.72], 10, STUFF.flat)
  const bend = clamp((c.steer * c.v) / 22, -1, 1) * -1
  if (r.chase) return goHome(r, sink, s, body, seat, roof, bend, t0)
  if (t0 > 0) {
    const up = r.tower.up.length, all = up + r.boot.packed.length
    bootful(sink, body, r.boot, s.tick, t0 < END.boot - 0.05, (i) => stillIn(r, t0, all - 1 - i))
    stack(sink, { ...r.tower, up: r.tower.up.filter((_, i) => stillIn(r, t0, up - 1 - i)) }, roof, s.tick)
    row(sink, r, s, t0, (who) => mouth(r.talk, who as Who, s.tick))
    return alone(sink, s, t0)
  }
  bootful(sink, body, r.boot, s.tick)
  if (o.wraps < 6) people(r, sink, s, body, seat, bend)
  wraps(sink, body, o.wraps)
  // With the bug the tower stands on Mom.
  const base = has(s, 'familyCubes') ? put(roof, [0, 1.35, 0]) : roof
  stack(sink, r.tower, base, s.tick, r.up)
  if (has(s, 'grandmaRoof') && !o.gran) {
    const top = stood(r.tower, base).at(-1), high = r.tower.up.at(-1)?.tall ?? 0
    tee(sink, top ? put(top, [0, high, 0], Math.sin(s.tick / 50)) : base)
  }
  if (packs) packing(sink, body, frameOf(c), r, s, roof)
}

/** In the fourth round: she sits on top of it all. In the front garden they are out of the car. */
function goHome(r: Trip, sink: Sink, s: State, body: Frame, seat: Frame, roof: Frame, bend: number, t0: number) {
  bootful(sink, body, r.boot, s.tick)
  stack(sink, r.tower, roof, s.tick)
  if (t0 > 0) return yard(sink, r, s, t0)
  people(r, sink, s, body, seat, bend)
  const top = stood(r.tower, roof).at(-1), high = r.tower.up.at(-1)?.tall ?? 0
  granAloft(sink, r, s, top ? put(top, [0, high, 0], Math.PI / 2 + 0.1) : roof)
}
/** One tick of the way home. */
function home(r: Trip, s: State, w: World) {
  if (r.phase === 'drive') {
    if (stepHome(r, s, w)) enter(r, s, 'end')
    return
  }
  const c = car(s), left = HOME_AT - r.way
  Object.assign(r, BACK.along(c.at[0], c.at[2], r.way))
  stepLoad(r, s)
  if (r.stopped_) {
    c.v = c.side = 0
    return stepYard(r, s)
  }
  stepHome(r, s, w)
  c.v = left < 0.2 || s.tick - r.since > 480 ? 0 : Math.min(Math.max(c.v, 3), Math.max(1, Math.sqrt(Math.max(0, left) * 9)))
  if (!c.v) r.stopped_ = s.tick
}

function people(r: Trip, sink: Sink, s: State, body: Frame, seat: Frame, bend: number) {
  const packs = r.phase === 'pack', { tick } = s, t = since(r, s), { storm } = r
  // Before she swings one sees her climb.
  const bite = (tick - storm.since) / 60, left = r.tower.up.length + r.boot.packed.length
  const climbs = storm.mood === 'bites' ? clamp((bite - bonkAt(storm, left) + 0.62) / 0.3) : storm.mood === 'hit' ? 1 - ease((bite - 0.75) / 0.3) : 0
  if (climbs > 0) furious(sink, body, climbs, storm.mood === 'hit' ? 1 - ease((bite - 0.12) / 0.5) : ease((bite - bonkAt(storm, left) + 0.16) / 0.16) - 0.35 * Number(bite < bonkAt(storm, left) - 0.16))
  const cubes = has(s, 'familyCubes'), trunk = has(s, 'familyInTrunk') && !packs, dogDrives = has(s, 'dogDriving') && !packs
  const { goes } = roundOf(r.level)
  for (const who of ['mom', 'kid', 'grandma', 'dog'] as const) {
    if ((packs && who === 'mom') || (who === 'grandma' && (climbs > 0 || !!r.chase || has(s, 'grandmaRoof'))) || (trunk && who !== 'dog')) continue
    if (r.phase === 'wait' && (r.stopped ? who === 'kid' && t > 0.9 : who === goes && t > WAIT.out && t < WAIT.back)) continue
    const m = mood(r, who, packs, tick)
    if (cubes && who !== 'dog') {
      rider(sink, body, who, m, r.hang, bend, tick, (f) => cube(sink, f, who, m.talk, tick))
      continue
    }
    if (who === 'dog' && dogDrives) {
      rider(sink, body, who, { ...m, point: 0.8 + 0.1 * Math.sin(tick * 0.2), wave: 0.8, look: Math.sin(tick / 60) * 0.5, talk: 0.8 }, 0, bend, tick, undefined, [1.15, 1.9, 0.86])
      continue
    }
    rider(sink, body, who, m, r.hang, bend, tick)
  }
  if (packs) return
  if (trunk) packedFamily(sink, body, (who) => mouth(r.talk, who as Who, tick), tick)
  if (has(s, 'rainUp')) under(sink, body, tick)
  const glance = tick - r.glance, sad = tick - r.sad
  const lost = s.moments.some((m) => (m.kind === 'lost' || m.kind === 'taken') && tick - m.tick < 40)
  const seatOf = dogDrives ? put(body, [-0.85, 2.2, 0]) : seat
  dad(sink, seatOf, s, bend, { back: r.phase === 'out' && t < OUT.goes ? 1 : 0, scared: Math.max(Math.abs(r.hang), Number(lost)), up: glance < 70 ? 1 : 0, shut: sad > 60 && sad < 200 ? 0.5 : 0 })
}

/** What somebody in the car does with his face and his arms. */
function mood(r: Trip, who: Who, packs: boolean, tick: number): Mood {
  const m = calm(), { now } = r.talk
  m.talk = mouth(r.talk, who, tick)
  // They look back over their seats at what he is doing.
  if (packs) m.look = who === 'dog' ? 2.6 : who === 'kid' ? -2.5 : 2.5
  // Whoever talks turns to the others; the others now and then turn to him.
  else if (now?.who === who) m.look = Math.sin(now.from) * 0.7
  else m.look = Math.sin(tick / 70 + who.length * 2) * 0.4
  if (who === 'mom' && !packs) m.map = 1
  if (now?.who === 'all') m.wave = m.point = 0.9
  // Not even a look at Dad.
  if (tick - r.sad < 260 && tick - r.sad > 100) Object.assign(m, { look: who === 'kid' ? -1.4 : 1.4, talk: 0 })
  return m
}

/** He reverses out of the drive and round, and the tower swings. */
function out(r: Trip, s: State, t: number) {
  const c = car(s), u = clamp((t - OUT.goes) / (OUT.all - OUT.goes)), back = sense(s) < 0
  const go = ease(u), to = beside(OUT.to, back ? 0 : 1.6)
  const round = back ? 0 : ease((u - 0.3) / 0.62)
  const was = c.at
  c.at = [mix(DRIVE.x, to[0], go), at(Math.max(0, along(c.at[0], c.at[2], 4).way)).y, mix(DRIVE.z, to[2], back ? go : round)]
  c.yaw = wrap(DRIVE.yaw + Math.PI * round)
  c.v = (c.at[0] - was[0]) * 60 * -Math.cos(round * Math.PI)
  c.pitch = 0
  c.roll = 0
  const spin = back ? 0 : (round - ease((u - 0.3 - 1 / ((OUT.all - OUT.goes) * 60)) / 0.62)) * 60 * Math.PI
  stepTower(r.tower, { side: clamp(-spin * 4.4, -12, 12), fore: 0, air: false })
  if (r.tower.tip) r.tower.lean = clamp(r.tower.lean, -26, 26)
  r.was = { yaw: c.yaw, v: c.v, off: 0, air: 0 }
  r.hangV += (((Math.abs(r.tower.lean) > 13 ? Math.sign(r.tower.lean) : 0) - r.hang) * 120 - r.hangV * 15) / 60
  r.hang += r.hangV / 60
  if (t < OUT.all) return
  setGo(s, 7)
  r.way = OUT.to
  // It has swung, and was only funny: nothing comes down before he has touched the wheel.
  Object.assign(r.tower, { tip: 0, holds: Math.max(r.tower.holds, 210) })
  enter(r, s, 'drive')
}

/** Drives along the middle at such a speed, as somebody does who looks ahead; and round the Hendersons. */
export function follow(r: Trip, s: State, speed: number): Input {
  const gap = r.chase ? null : ahead(r, s), off = gap === null ? 0 : -2.1 * clamp((56 - gap) / 26) * clamp((gap + 40) / 30)
  const c = car(s), k = sense(s), v = c.v * k
  if (r.phase !== 'drive') return blank()
  const p = roadOf(r).beside(r.way + 5 + Math.max(0, v) * 0.55, off)
  const heads = k < 0 ? c.yaw + Math.PI : c.yaw
  const round = wrap(Math.atan2(c.at[2] - p[2], p[0] - c.at[0]) - heads), flip = has(s, 'steerInverted') ? -1 : 1
  return { drive: v < speed - 0.5 ? 1 : v > speed + 1.5 ? -1 : 0, lean: clamp(-round * 4.2, -1, 1) * flip, jump: false, squeak: false }
}
