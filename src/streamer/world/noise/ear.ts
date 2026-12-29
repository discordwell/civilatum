import type { Out } from '../../../ui/audio/synth'
import { clamp, cross, dot, len, sub, unit } from '../../deadwatch/ending/mesh'
import type { Car, Eye, Look, State, Style, V3, Wheel, World } from '../types'
import { GUESTS, type Band, type Guest, type Mood } from './band'
import { beeper, beeps, BLIPS, type Beeper, type Blip } from './beeps'
import { creature } from './cast'
import { hiss, level, pass, push, RATE, type Wave } from './dsp'
import { engine, hooves, tyres, type Engine } from './engines'
import { thunkOn } from './floors'
import { honk } from './horn'
import { lips, type Lips, type Spoken } from './lips'
import { march } from './march'
import { mixer, type Held, type Mixer } from './mixer'
import { heardOf, memory, type Memory } from './moments'
import { organ } from './organ'
import { note } from './players'
import { otherStation, radio } from './radio'
import { rolling } from './rolling'
import { surf } from './surf'
import { NOTES, TURN } from './tune'
import type { Word } from './words'

// The ear: once a frame it looks at the state of the world and says what that sounds like. It keeps nothing the rules would
// have to know, so a run sounds the same whoever looks on, and one can stop listening and begin again at any time.

export type BandId = 'organ' | 'march' | 'surf' | 'radio' | 'beeps' | 'mouth' | 'thunk' | 'none'
/** What a game or a view adds to the state, all of it optional. */
export interface Hearing extends Look {
  /** Where one looks from: it says what is left and right. */
  eye?: Eye | null
  /** The streamer talks: the music makes room, and the rest of it a little. */
  talking?: boolean
  /** Who plays. Left out, the style of the game says it. */
  band?: BandId
  /** 0 to 1. The last lap, a hurry; the station is lost, the storm is near; inside something, under water. */
  rush?: number
  lost?: number
  dull?: number
  /** Silence is better here: the music leaves within three seconds. */
  hush?: boolean
  /** What his mouth does, in a game in which it does everything. */
  mouth?: Spoken | null
  /** Others who drive near by: the three nearest are heard. */
  motors?: readonly { id: string; motor: 'racer' | 'stunt' | 'family'; at: V3; v: number }[]
  /** When this frame is heard, on the audio clock: for whoever renders a run into a file. */
  clock?: number
}

const BANDS: Record<Style, BandId> = { trash: 'organ', '1985': 'beeps', card: 'mouth', toy: 'march', sunset: 'surf', storm: 'radio', grey: 'thunk' }
/** How loud the music is, when he talks, and how loud everything else is then. */
const ROOM = { music: 1, talkMusic: 0.22, talkRest: 0.55 }
/** Seconds a sound is worked out ahead of the moment it is heard. */
const LEAD = 0.035
const DT = 1 / 60

/** What goes on as long as something lasts, and belongs to nobody in particular. */
function always(mx: Mixer) {
  let [air, creak, spin, water]: (Held | null)[] = [null, null, null, null]
  const { ctx } = mx
  return {
    /** The air in his ears: from 9 m/s on, and whenever he flies. */
    wind(k: number, t: number, high: number) {
      if (k < 0.01 && !air) return
      air ??= mx.hold(windy(), t, 'ground', undefined, 0.6)
      air.gain(0.9 * k, t, 0.09)
      air.rate.setTargetAtTime(0.75 + 0.9 * high, t, 0.12)
    },
    /** The rind complains: slow at first, then higher and faster, from the side he goes over to. `thick` is a heavier one: straps. */
    lean(k: number, side: number, t: number, thick = 1) {
      if (k < 0.01 && !creak) return
      creak ??= mx.hold(creaky(), t, 'ground', (src) => {
        const sum = ctx.createGain()
        for (const [hz, q, g] of [[410, 7, 1.3], [980, 9, 1], [1720, 8, 0.7]] as const) {
          const [b, much] = [ctx.createBiquadFilter(), ctx.createGain()]
          b.type = 'bandpass'
          b.frequency.value = hz / thick
          b.Q.value = q
          much.gain.value = g
          src.connect(b).connect(much).connect(sum)
        }
        return sum
      })
      creak.gain(k ? 0.16 + 0.95 * k ** 1.25 : 0, t, 0.04)
      creak.rate.setTargetAtTime((0.5 + 1.55 * k) * (1 + 0.13 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47)), t, 0.02)
      creak.pan(clamp(side, -1, 1) * 0.65, t)
      if (!k && creak.level === 0) creak.end(t), (creak = null)
    },
    /** The cheese has fallen over, and its edge runs round and round: `at` is where on the edge it stands, `fast` how fast, `flat` 0 to 1. */
    coin(at: number, fast: number, flat: number, k: number, t: number) {
      if (!k && !spin) return
      spin ??= mx.hold(rattly(), t, 'ground')
      const wow = (0.5 + 0.5 * Math.cos(at)) ** 1.6
      spin.gain(k * (0.18 + 0.82 * wow) * (1 - 0.55 * flat), t, 0.012)
      spin.rate.setTargetAtTime(0.5 + fast / 14 + 0.16 * wow, t, 0.02)
      spin.pan(0.5 * Math.sin(at), t)
      if (!k) spin.end(t), (spin = null)
    },
    swim(k: number, t: number) {
      if (k < 0.01 && !water) return
      water ??= mx.hold(watery(), t, 'ground', undefined, 0.7)
      water.gain(k, t, 0.12)
      if (!k && water.level === 0) water.end(t), (water = null)
    },
    hush(t: number) {
      for (const v of [air, creak, spin, water]) v?.end(t)
      air = creak = spin = water = null
    },
  }
}
const made: Record<string, Wave> = {}
const once = (id: string, f: () => Wave): Wave => (made[id] ??= f())
/** Its end runs into its beginning. */
const round = (w: Wave, seam = 0.08): Wave => {
  const n = Math.round(seam * RATE)
  const out = w.slice(0, w.length - n)
  for (let i = 0; i < n; i++) out[i] = w[i] * Math.sqrt(i / n) + w[out.length + i] * Math.sqrt(1 - i / n)
  return out
}
const dicey = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646
const windy = () => once('wind', () => {
  const w = pass(hiss(3.4, dicey(3)), 'band', (t) => 520 + 170 * Math.sin((2 * Math.PI * t) / 1.66), 0.9)
  return level(round(w), -33)
})
const creaky = () => once('creak', () => {
  // It sticks, and slips, forty times a second and never evenly.
  const dice = dicey(11)
  const w: Wave = new Float32Array(Math.round(1.7 * RATE))
  for (let at = 0; at < 1.69;) {
    const p = push(0.5 + 0.5 * dice(), dice, 0.4)
    const g = 0.45 + 0.75 * dice()
    for (let i = 0; i < p.length; i++) if (Math.round(at * RATE) + i < w.length) w[Math.round(at * RATE) + i] += p[i] * g
    at += 0.017 + 0.019 * dice()
  }
  return level(w, -26, 0.9)
})
const rattly = () => once('coin', () => {
  const dice = dicey(19)
  const w = pass(pass(hiss(1.3, dice), 'low', 900), 'band', 260, 1.2)
  for (let i = 0; i < 46; i++) { const p = push(1.4, dice, 0.4); const at = Math.floor(dice() * (w.length - 400)); for (let j = 0; j < p.length; j++) w[at + j] += p[j] * 0.5 }
  return level(round(w), -24, 0.7)
})
const watery = () => once('water', () => level(round(pass(hiss(3.2, dicey(7)), 'band', (t) => 620 + 280 * Math.sin((2 * Math.PI * t) / 1.56), 0.8)), -36))

/** Everything that hangs on one place where sound goes in. */
interface Rig {
  dest: AudioNode
  mx: Mixer
  gain: GainNode
  dull: BiquadFilterNode
  roll: ReturnType<typeof rolling>
  tyre: ReturnType<typeof rolling>
  skids: ReturnType<typeof tyres>
  walk: ReturnType<typeof hooves>
  always: ReturnType<typeof always>
  mouth: Lips | null
  beeper: Beeper | null
  engine: { model: string; it: Engine } | null
  others: Map<string, Engine>
  band: { id: BandId; it: Band | null }
}
function rig({ ctx, dest }: Out): Rig {
  const gain = ctx.createGain()
  const dull = ctx.createBiquadFilter()
  dull.frequency.value = 20000
  dull.connect(gain).connect(dest)
  const mx = mixer({ ctx, dest: dull })
  return {
    dest, mx, gain, dull, roll: rolling(mx), tyre: rolling(mx, 1500), skids: tyres(mx), walk: hooves(mx), always: always(mx), mouth: null, beeper: null, engine: null,
    others: new Map(), band: { id: 'none', it: null },
  }
}

const mapOf = (s: State): string => `${s.map}/${s.seed}`

export function ears() {
  let r: Rig | null = null
  let told = -1
  let run = ''
  /** The audio clock at tick 0. */
  let zero = 0
  let mem: Memory = memory()
  /** Where the tune is, in sixteenths, and how far the band has counted. */
  let turned: number | null = null
  let counted = 0
  let still = 0
  let quiet = true
  let up = 0
  let leftAt = 0
  let lay = 0
  let feet = 0
  let fell = -1
  let notes = 0
  let coinAt = 0
  let lastT = 0
  const warm = warmUp()

  const silence = (t: number) => {
    if (!r || quiet) return
    quiet = true
    r.roll.end(t)
    r.tyre.end(t)
    r.skids.hush(t)
    r.always.hush(t)
    r.mouth?.hush(t)
    r.engine?.it.hush(t)
    for (const e of r.others.values()) e.hush(t)
    r.others.clear()
    r.band.it?.hush(t)
    r.beeper?.quiet(t)
    r.mx.quiet(t)
    turned = null
  }

  return {
    /** Once a frame, after the rules. `out` null: nobody is to hear it. */
    listen(s: State, w: World, out: Out | null, look: Hearing = {}) {
      if (!out) return silence(Math.max(r?.mx.ctx.currentTime ?? 0, lastT))
      const { ctx } = out
      if (r?.dest !== out.dest) {
        silence(ctx.currentTime)
        r?.beeper?.end(ctx.currentTime)
        r = rig(out)
      }
      const it = r!
      warm.next()
      const now = look.clock ?? ctx.currentTime
      const clocked = look.clock !== undefined
      // Another run, or the same one much later: nothing that lies in between is made up for.
      let ticks = s.tick - told
      if (run !== mapOf(s) || ticks < 0 || ticks > 30) {
        silence(now)
        run = mapOf(s)
        mem = memory()
        told = s.tick
        ticks = 1
        zero = now + LEAD - s.tick * DT
        fell = s.fall?.tick ?? -1
      }
      // A run that stands still is a pause.
      if (ticks === 0) {
        if (now - lastT > 0.2) silence(now)
        return
      }
      const drift = now + LEAD - (zero + s.tick * DT)
      zero += Math.abs(drift) > 0.05 ? drift : drift * 0.03
      const at = (tick: number) => Math.max(now + 0.003, zero + tick * DT)
      const t = at(s.tick)
      const dt = ticks * DT
      lastT = clocked ? now + LEAD : now
      quiet = false

      const talk = look.talking ? 1 : 0
      it.mx.buses.band.gain.setTargetAtTime(talk ? ROOM.talkMusic : ROOM.music, t, talk ? 0.12 : 0.5)
      it.gain.gain.setTargetAtTime(talk ? ROOM.talkRest : 1, t, talk ? 0.12 : 0.5)
      it.dull.frequency.setTargetAtTime(20000 * 0.03 ** clamp(look.dull ?? 0), t, 0.05)

      const style = look.style ?? 'trash'
      const { ride } = s
      const card = style === 'card' || (ride.kind === 'car' && ride.model === 'card' && look.band === 'mouth')
      const id = look.hush ? 'none' : look.band ?? BANDS[style]
      const here = hearer(s, look.eye)
      const mood = moodOf(s, w, ride, look)
      const under = s.place === 'under'

      if (style === '1985') old(it, s, t, mood, dt, look)
      else {
        // ---- what happened
        const fresh = s.moments.filter((m) => m.tick > told && m.tick <= s.tick)
        // Forty boxes at once are eight one hears; the rest of them are behind those.
        for (const m of fresh.length > 14 ? [...fresh].sort((a, b) => b.weight + b.power - a.weight - a.power).slice(0, 14) : fresh) {
          if (card) {
            if (!look.mouth) speak(it, m.kind, m.what, at(m.tick))
            continue
          }
          for (const h of heardOf(m, s, mem, honk)) {
            const p = here(m.at, h.far ?? 0)
            it.mx.play(h.w, at(m.tick) + (h.after ?? 0) + p.late, {
              kind: h.kind, gain: (h.gain ?? 1) * p.gain, rate: h.rate, slide: h.slide, pan: p.pan, low: p.low, send: (h.send ?? 0) + (under ? 0.5 : 0) + (h.far && p.far > 40 ? 0.5 : 0), weight: (h.weight ?? 1) * p.gain,
            })
          }
        }
        if (ride.kind === 'wheel') wheel(it, s, ride, t, dt, card)
        else car(it, s, ride, t, dt, card, look, at)
        others(it, look, here, t, dt)
      }
      play(it, id, s, mood, t, dt, look)
      told = s.tick
    },
    /** How many voices sound now, and the most there ever were at once. */
    voices: () => ({ now: r?.mx.count(lastT) ?? 0, most: r?.mx.most() ?? 0 }),
    close() {
      const t = Math.max(r?.mx.ctx.currentTime ?? 0, lastT)
      silence(t)
      r?.beeper?.end(t)
      r = null
      told = -1
      run = ''
    },
  }

  // ---- on the cheese

  function wheel(it: Rig, s: State, r: Wheel, t: number, dt: number, _card: boolean) {
    const riding = !s.fall
    const down = riding && !r.air
    const v = Math.abs(r.v)
    const dry = 1 - 0.85 * clamp(r.wet)
    it.roll.on(r.floor, riding ? r.v : 0, down ? dry * (1 + 0.5 * r.danger) : 0, clamp(r.lean, -1, 1) * 0.35, t)
    it.always.lean(riding ? clamp((Math.max(Math.abs(r.lean) * 0.9, r.danger) - 0.3) / 0.7) : 0, r.lean, t)
    it.always.wind(clamp((Math.hypot(v, r.air ? r.vy : 0) - 9) / 10) * (r.air ? 1 : 0.7), t, clamp(v / 18))
    it.always.swim(riding ? 0.9 * clamp(r.wet) : 0, t)
    if (down && r.turn !== lay) {
      // The wedge comes round between two ticks, and the first beat of the tune with it.
      const [a, b] = [Math.floor(lay / (2 * Math.PI)), Math.floor(r.turn / (2 * Math.PI))]
      if (a !== b && Math.abs(r.turn - lay) < 3 && !r.whole) {
        const edge = Math.max(a, b) * 2 * Math.PI
        const when = t - dt * clamp((r.turn - edge) / (r.turn - lay))
        const under = s.place === 'under'
        const k = 0.5 + 0.3 * clamp(v / 8)
        it.mx.play(thunkOn(r.floor, Math.abs(b) * 7), when, { kind: 'ground', gain: k * dry, weight: 2.5 })
        // Under the map it is a hall without walls: it comes back, and back.
        if (under) for (const i of [1, 2, 3]) it.mx.play(thunkOn(r.floor, Math.abs(b) * 7), when + 0.31 * i, { kind: 'ground', gain: k * 0.5 ** i, low: 2400 / i, pan: i % 2 ? 0.5 : -0.5, weight: 0.4 })
      }
      // His feet: eight times a turn, with the tune and not across it.
      const step = Math.floor((r.turn / (2 * Math.PI)) * TURN)
      if (step !== feet && r.wet < 0.3) it.mx.play(paw(step), t, { kind: 'ground', gain: 0.35 + 0.65 * clamp(v / 9) + 0.6 * r.danger, pan: step % 2 ? 0.14 : -0.14, weight: 0.15 })
      feet = step
    }
    lay = r.turn
    // It lies down like a coin: wow, wow, wowowow.
    const f = s.fall
    const coin = f && f.kind !== 'thrown' && s.tick >= f.alone.coin
    const u = coin ? (s.tick - f.alone.coin) / 60 / 1.9 : 1
    if (coin && u < 1) {
      const fast = Math.abs(wrap(f.alone.yaw - coinAt)) / dt
      it.always.coin(f.alone.yaw, clamp(fast, 0, 40), u, 1, t)
      if (u > 0.94 && notes !== f.alone.coin) (notes = f.alone.coin), it.mx.play(thunkOn(r.floor, 3), t + 0.1, { kind: 'ground', gain: 0.8, rate: 1.25 })
    } else {
      it.always.coin(0, 0, 0, 0, t)
      // Before it falls over it still rolls, alone.
      if (f && !coin && f.kind !== 'thrown') it.roll.on(r.floor, f.alone.v, Math.abs(f.thing.v[1]) < 2 ? 0.7 : 0, 0, t)
    }
    if (coin) coinAt = f.alone.yaw
    // He runs after it.
    if (f && f.kind !== 'thrown' && s.tick > f.up && s.tick < f.heave) {
      const step = Math.floor(s.tick / 5)
      if (step !== feet) it.mx.play(paw(step), t, { kind: 'ground', gain: 1.5, rate: 1.1, pan: step % 2 ? 0.1 : -0.1, weight: 0.3 })
      feet = step
    }
    if (f && s.tick >= f.heave && s.tick - Math.max(1, Math.round(dt * 60)) < f.heave) it.mx.play(squeakUp(), t, { kind: 'mouth', gain: 0.8 })
  }

  // ---- in a car

  function car(it: Rig, s: State, c: Car, t: number, dt: number, card: boolean, look: Hearing, at: (tick: number) => number) {
    const gas = s.input.drive
    const thrown = s.fall?.kind === 'thrown'
    if (card) {
      it.mouth ??= lips(it.mx)
      if (look.mouth) it.mouth.follow(look.mouth, t, dt, c.v, at)
      else it.mouth.drive(t, dt, c.v, thrown ? 0 : gas, c.side, c.air / 60, s.bugs.includes('hornStuck'))
      return
    }
    const down = c.air === 0
    it.tyre.on(c.floor, c.v, down && !c.over ? (c.model === 'wagon' ? 1.1 : 0.55) : 0, 0, t)
    if (c.model !== 'wagon') it.skids.slide(c.floor, down && !c.over ? c.side : 0, c.v, t, clamp(c.steer) * 0.3)
    else it.walk.walk(c, t, dt)
    if (c.model === 'racer' || c.model === 'stunt' || c.model === 'family') {
      if (it.engine?.model !== c.model) {
        it.engine?.it.hush(t)
        it.engine = { model: c.model, it: engine(it.mx, c.model) }
      }
      it.engine.it.drive(c, thrown ? 0 : gas, t, dt)
    }
    // What stands on the roof, and the wood of the wagon, creak as the cheese does, only thicker.
    const lean = c.load ? c.load.danger : c.model === 'wagon' ? clamp(Math.abs(c.roll) * 3) : 0
    it.always.lean(clamp((lean - 0.18) / 0.82), c.load?.lean ?? c.roll, t, 1.9)
    it.always.wind(clamp((Math.hypot(c.v, c.air ? c.vy : 0) - 13) / 17) * (c.air ? 0.9 : 0.45), t, clamp(c.v / 30))
    it.always.coin(0, 0, 0, 0, t)
    it.always.swim(0, t)
  }

  /** Whoever drives near by, with a motor as loud as he is near; it drops as he goes past. */
  function others(it: Rig, look: Hearing, here: ReturnType<typeof hearer>, t: number, dt: number) {
    const near = (look.motors ?? []).map((m) => ({ m, p: here(m.at, 0) })).filter(({ p }) => p.far < 55).sort((a, b) => a.p.far - b.p.far).slice(0, 2)
    for (const [id, e] of it.others) if (!near.some(({ m }) => m.id === id)) e.hush(t), it.others.delete(id)
    for (const { m, p } of near) {
      let e = it.others.get(m.id)
      if (!e) it.others.set(m.id, (e = engine(it.mx, m.motor)))
      e.drive({ v: m.v, air: 0 }, 1, t, dt, p.gain * 0.5, p.pan)
    }
  }

  // ---- 1985

  function old(it: Rig, s: State, t: number, m: Mood, dt: number, look: Hearing) {
    const b = (it.beeper ??= beeper({ ctx: it.mx.ctx, dest: it.dull }))
    b.dull((look.dull ?? 0) > 0.3, t)
    const { ride } = s
    if (ride.kind === 'car') it.walk.walk({ ...ride, v: 0 }, t, dt)
    for (const k of s.moments) {
      if (k.tick <= told || k.tick > s.tick) continue
      const blip = blipOf(k.kind, k.what, k.weight)
      if (blip) b.blip(blip, t)
    }
    void m
  }

  // ---- the band

  function play(it: Rig, id: BandId, s: State, m: Mood, t: number, dt: number, look: Hearing) {
    const { mx } = it
    if (it.band.id !== id) {
      it.band.it?.hush(t)
      const made: Record<BandId, () => Band | null> = {
        organ: () => organ(mx), march: () => march(mx), surf: () => surf(mx), radio: () => radio(mx), beeps: () => (it.beeper ? beeps(it.beeper, () => (look.dull ?? 0) > 0.3) : null), thunk: () => null, mouth: () => null, none: () => null,
      }
      it.band = { id, it: made[id]() }
      turned = null
      counted = 0
    }
    const band = it.band.it
    // Before there is a band, each thunk is the next note of the tune.
    if (id === 'thunk') return first(it, s, t)
    if (!band || s.place === 'under') {
      if (band) band.hush(t)
      return
    }
    if (s.fall && s.fall.kind !== 'thrown') {
      if (fell !== s.fall.tick) band.fall ? band.fall(t) : undefined
      fell = s.fall.tick
      turned = null
      if (id === 'organ') return
    }
    band.look?.(t, m)
    // Who cranks it: the wheel, half a bar a turn; the ox, an eighth a step; or a clock.
    const pace = band.pace(m)
    const { ride } = s
    let pos: number
    if (pace !== null) pos = counted + pace * dt
    else if (ride.kind === 'wheel') pos = (ride.turn / (2 * Math.PI)) * TURN
    else pos = counted + (Math.abs(ride.v) * dt * 2) / (1.1 + 0.09 * Math.abs(ride.v))
    const was = turned ?? pos
    turned = counted = pos
    if (pos === was || Math.abs(pos - was) > 12 || (pace === null && m.air > 0.12)) return
    const sec = clamp(dt / Math.abs(pos - was), 0.02, 0.6)
    const [lo, hi] = [Math.min(pos, was), Math.max(pos, was)]
    for (let k = Math.floor(lo) + 1; k <= Math.floor(hi); k++) {
      band.step({ k, t: Math.max(t - dt * (1 - Math.abs((k - was) / (pos - was))), t - 0.03), sec }, m)
    }
  }
  /** MOUSE GAME (1): the organ is not there yet, only the tune, a note a turn. */
  function first(it: Rig, s: State, t: number) {
    const r = s.ride
    if (r.kind !== 'wheel' || r.whole || s.fall) return
    const n = Math.floor(r.turn / (2 * Math.PI))
    if (turned !== null && turned !== n && !r.air) {
      const x = note('pipe', NOTES[((n % NOTES.length) + NOTES.length) % NOTES.length] - 12)
      it.mx.play(x.w, t, { kind: 'band', rate: x.rate, gain: 0.9, hold: 0.55, fade: 0.05, send: 0.3 })
    }
    turned = n
  }

  function moodOf(s: State, w: World, ride: Wheel | Car, look: Hearing): Mood {
    const air = ride.air / 60
    if (!ride.air) leftAt = ride.at[1]
    up = ride.air ? Math.max(0, ride.at[1] - leftAt) : 0
    still = Math.abs(ride.v) < 0.3 ? still + 1 : 0
    return {
      speed: Math.abs(ride.v), danger: ride.kind === 'wheel' ? ride.danger : 0, lean: ride.kind === 'wheel' ? ride.lean : clamp((ride.steer * Math.abs(ride.v)) / 14, -1, 1), air, high: up,
      near: nearTo(s, w, ride.at, look), rush: look.rush ?? 0, lost: look.lost ?? 0,
    }
  }
}

/** How near each place that lends the organ somebody is: from 90 m before its edge. On the Heap one layer after the other. */
function nearTo(s: State, w: World, at: V3, look: Hearing): Partial<Record<Guest, number>> {
  const near: Partial<Record<Guest, number>> = {}
  const done = (id: string) => (look.finish?.[id] ?? 1) >= 0.5
  if (s.place === 'heap') {
    for (const [i, id] of GUESTS.entries()) if (done(id)) near[id] = 0.75 * clamp((at[1] - i * 5.7) / 3)
    return near
  }
  for (const p of w.map.places) {
    if (!GUESTS.includes(p.id as Guest) || !done(p.id)) continue
    const d = Math.hypot(Math.max(0, Math.abs(at[0] - p.x) - p.rx), Math.max(0, Math.abs(at[2] - p.z) - p.rz))
    if (d < 90) near[p.id as Guest] = 1 - d / 90
  }
  return near
}

/** Where something is, for his ears: left or right as one looks at it, softer, duller and later the further off. */
function hearer(s: State, eye?: Eye | null) {
  const me = s.fall ? s.fall.him.at : s.ride.at
  const right = eye ? unit(cross(sub(eye.aim, eye.at), eye.up)) : ([Math.sin(s.ride.yaw), 0, Math.cos(s.ride.yaw)] as V3)
  return (at: V3, far: number) => {
    const to = sub(at, me)
    const d = len(to)
    const near = 1 / (1 + (d / 13) ** 1.6)
    return { far: d, gain: near + (1 - near) * far * 0.8, pan: clamp((dot(to, right) / Math.max(5, d)) * 0.85, -0.85, 0.85), low: d < 10 ? undefined : 14000 * Math.exp(-d / (90 + 260 * far)) + 300, late: Math.min(1.2, d / 340) }
  }
}
const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))

const paws = new Map<number, Wave>()
const paw = (n: number): Wave => {
  const i = ((n % 4) + 4) % 4
  let w = paws.get(i)
  if (!w) paws.set(i, (w = level(pass(push(1.1 + 0.3 * i, dicey(31 + i), 0.6), 'high', 1900), -50, 0.12)))
  return w
}
const squeakUp = (): Wave => once('heave', () => creature('peep', 1))

/** In a game that has no sounds yet: what he says to things himself, where the rules leave it to the ear. */
function speak(it: Rig, kind: string, what: string | undefined, t: number) {
  const m = (it.mouth ??= lips(it.mx))
  const word: Record<string, readonly [Word, number]> = {
    crash: ['crash', 4], land: ['bump', 1], bump: ['bonk', 3], squeak: ['meep', 4], honk: ['meep', 4], splash: ['splash', 3], thrown: ['aaah', 5], hop: ['hup', 1], flip: ['whee', 2], trampoline: ['boing', 3], roof: ['uhoh', 3], place: ['tadaa', 5], goal: ['fanfare', 6], push: ['whee', 2],
  }
  if (kind === 'knock') return void (['box', 'card', 'letter', undefined].includes(what) ? m.box(t) : m.tell(what === 'ball' ? 'boing' : 'bonk', t, 2))
  const w = word[kind]
  if (w) m.tell(w[0], t, w[1])
}
const OLD: Record<string, Blip> = {
  hop: 'jump', jump: 'jump', land: 'land', bump: 'knock', knock: 'knock', splash: 'splash', squeak: 'squeak', honk: 'squeak', hya: 'squeak', tired: 'bad', fall: 'bad', lost: 'bad', hat: 'coin', coin: 'coin', place: 'coin', goal: 'win', win: 'win',
}
const blipOf = (kind: string, what: string | undefined, weight: number): Blip | null =>
  kind in BLIPS ? (kind as Blip) : what && what in BLIPS ? (what as Blip) : kind === 'thunk' ? (weight > 1 ? 'jump' : null) : OLD[kind] ?? null

/** What takes long to work out, a little of it each frame, before anybody wants it. */
function* warmUp(): Generator<void, void, void> {
  for (const f of ['road', 'grass', 'plate'] as const) for (const n of [0, 7, 14, 21, 28]) thunkOn(f, n), yield
  for (const m of [71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88]) note('pipe', m), yield
  yield* otherStation()
}
