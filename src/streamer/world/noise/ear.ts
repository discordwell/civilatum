import { rng, type Out } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { Mouth } from '../games/carGame/mouth'
import { spins } from '../ride/fall'
import type { Car, Eye, Look, Moment, Sounds, State, Style, V3, Wheel, World } from '../types'
import { roofOver } from './air'
import { alpBand, alpEar, groundUnder, placed } from './alp'
import type { Band, Mood } from './band'
import { beeper, beeps, blipOf } from './beeps'
import { creature } from './cast'
import { ALP, crank } from './crank'
import { level, pass, push, type Wave } from './dsp'
import { engine } from './engines'
import { thunkOn, type Under } from './floors'
import { slapOn } from './slap'
import { hatsOn } from './hats'
import { honk } from './horn'
import { line } from './line'
import { lips } from './lips'
import { march } from './march'
import { LEVELS } from './mixer'
import { heardOf, memory, type Memory } from './moments'
import { dropAt, hearer, nearTo, shoreAt } from './near'
import { cook } from './kitchen'
import { combo } from './combo'
import { note } from './players'
import { radio } from './radio'
import { beats } from '../ride/leap'
import { skidOf, wobbles } from '../ride/skid'
import { rig, type BandId, type Rig } from './rig'
import { kept } from './shelf'
import { surf } from './surf'
import { news } from './news'
import { spoken } from './spoken'
import { NOTES, TURN } from './tune'
import { tread } from './treads'
import { squeak, word } from './words'
import { wishes } from '../wishes'

// The ear: once a frame it looks at the state of the world and says what that sounds like. It keeps nothing the rules would
// have to know, so a run sounds the same whoever looks on, and one can stop listening and begin again at any time.

/** What a view adds to what the state says and what the game wishes. */
export interface Hearing extends Look, Sounds {
  /** Where one looks from: it says what is left and right. */
  eye?: Eye | null
  /** The streamer talks: the music makes room, and the rest of it a little. */
  talking?: boolean
  /** When this frame is heard, on the audio clock: for whoever renders a run into a file. */
  clock?: number
}

const BANDS: Record<Style, BandId> = { trash: 'organ', alp: 'alp', '1985': 'beeps', card: 'mouth', toy: 'march', sunset: 'surf', storm: 'radio', grey: 'thunk' }
/** Who plays where a car is driven in a game that says nothing about it. */
const CAR_BANDS: Record<Car['model'], BandId> = { wagon: 'none', card: 'mouth', racer: 'march', stunt: 'surf', family: 'radio' }
const bandOf = (look: Hearing, style: Style, ride: Wheel | Car): BandId =>
  look.band ?? (ride.kind === 'car' && style !== '1985' && style !== 'card' && style !== 'grey' ? CAR_BANDS[ride.model] : BANDS[style])
/** The bands against each other. */
const BANDS_AT: Partial<Record<BandId, number>> = { surf: 1.05 }
/** In a car there is always something that hums and something that rattles: both stand behind the band, or nobody hears that there is one. */
const CAR = { ground: 0.75, knock: 0.55, mouth: 0.74 } as const
const MOTORS_AT: Partial<Record<Car['model'], number>> = { racer: 0.5, stunt: 0.45, family: 0.85 }
/** How loud the music is, when he talks, and how loud everything else is then. */
const ROOM = { music: 1, sung: 0.18, talkMusic: 0.22, talkRest: 0.55 }
/** Under the map it is a hall without walls: how much of everything goes into it, and how much is left of the thing itself, so that
 * both together are as loud as it is outside. */
const HALL = { send: 0.5, dry: 0.42 }
/** After which moments everybody plays, because it went well. */
const GLAD = new Set(['save', 'hat', 'top', 'won', 'enough', 'race-won', 'lift-right', 'party', 'strike', 'flag', 'tune'])
/** After which the music steps back for a moment, and how far. */
const DIPS: Record<string, number> = { land: 0.45, bump: 0.5, crash: 0.7, shot: 0.8, bang: 0.8, splash: 0.6, burst: 0.6, slam: 0.6, thrown: 0.4, off: 0.3, roof: 0.6 }
/** Seconds he holds his breath after a save, at least and at most: until the beat that lies in between, and if none does, so long. Whoever saves himself again within so many ticks has got used to it. */
const HELD = { least: 0.44, most: 0.72, else: 0.48, again: 270 }
/** So many ticks after the water the tab of his cheese still slaps wet. */
const DRIPS = 150
/** Eighths of the tune that lie on the singing road (places/ring/song.ts). */
const ROAD = 32
/** Whoever stands still so long hears where he is, and nobody plays, until he really sets out: bobbing in a river is no reason to strike up. */
const REST = 5
/** Seconds a sound is worked out ahead of the moment it is heard. */
const LEAD = 0.035
/** Seconds the band is told what comes, before it comes: a wheel keeps on rolling. Then a picture that takes too long is seen, and not heard: nobody comes in late. */
const TOLD = 0.09
/** Seconds without a tick, and it is a pause: a fast screen has pictures in which nothing has moved, but not for so long. */
const PAUSE = 0.06
/** In a film that is told slowly there is more room between two ticks. */
const SLOW = 0.2
const DT = 1 / 60

const mapOf = (s: State): string => `${s.map}/${s.seed}`

export function ears() {
  let r: Rig | null = null
  const fresh = news()
  /** What his mouth does where no game says it. */
  let mouth: Mouth | null = null
  let run = ''
  /** The audio clock at tick 0. */
  let zero = 0
  let mem: Memory = memory()
  /** Where the tune is, in sixteenths, and how far the band has counted. */
  let turned: number | null = null
  let counted = 0
  /** Where it is now, up to where they have been told already, and how far the road that sings is ahead of it. */
  let pos = 0
  let booked: number | null = null
  let ahead = 0
  let wheels = crank()
  /** Seconds he has not moved. */
  let stood = 0
  /** He has saved himself: a held breath until then, and everybody comes back in. */
  let breath = 0
  let saved = -999
  /** Sixteenths a second, as long as the band is in time with something. */
  let tempo = 0
  let dropped = { tick: -99, k: 0 }
  /** When somebody looks up next, whether there is a roof. */
  let looked = 0
  let quiet = true
  let up = 0
  let leftAt = 0
  let lay = 0
  let feet = 0
  let fell = -1
  let notes = 0
  let coinAt = 0
  /** When he was last in the water with his cheese. */
  let dripped = -1e9
  let lastT = 0
  /** How many things have just been hit, and when the last one. */
  let crowd = 0
  let hushed = 0
  let sunk = false
  let rode = ''
  /** What is under him, as his ears have it: on the alp they know more of it than the ride does. */
  let under: Under = 'plate'
  /** How much of a roof he had over him when somebody last looked up. */
  let roof = 0
  let bumped = 0
  /** Pictures that nobody has heard. */
  let waits = 0

  const silence = (t: number) => {
    if (!r || quiet) return
    quiet = true
    r.roll.end(t)
    r.wax.end(t)
    r.tyre.end(t)
    r.skids.hush(t)
    r.always.hush(t)
    r.air.hush(t)
    r.alp?.hush(t)
    r.mouth?.hush(t)
    r.engine?.it.hush(t)
    for (const e of r.others.values()) e.hush(t)
    r.others.clear()
    r.band.it?.hush(t)
    r.beeper?.quiet(t)
    r.mx.quiet(t)
    turned = null
    wheels.stop()
  }

  return {
    /** Once a frame, after the rules. `out` null: nobody is to hear it. */
    listen(s: State, w: World, out: Out | null, look: Hearing = {}) {
      if (!out) {
        // Browsers open the loudspeakers with the first key: until then there is time to work out what will be wanted.
        if (++waits === 60) cook(bandOf(look, look.style ?? 'trash', s.ride))
        return silence(Math.max(r?.mx.ctx.currentTime ?? 0, lastT))
      }
      const { ctx } = out
      if (r?.dest !== out.dest) {
        // Where they are open from the beginning, as for whoever comes back, nothing has been worked out yet: the wind and the crickets round him had been made in the first picture that was heard, and it took 1.2 s (2027-01-01).
        cook(bandOf(look, look.style ?? 'trash', s.ride))
        silence(ctx.currentTime)
        r?.beeper?.end(ctx.currentTime)
        r = rig(out)
      }
      const it = r!
      const now = look.clock ?? ctx.currentTime
      const clocked = look.clock !== undefined
      // Another run, or the same one much later: nothing that lies in between is made up for.
      let ticks = s.tick - fresh.told()
      if (run !== mapOf(s) || ticks < 0 || ticks > 30) {
        silence(now)
        run = mapOf(s)
        mem = memory()
        fresh.from(s.tick)
        mouth = null
        looked = 0
        ticks = 1
        zero = now + LEAD - s.tick * DT
        fell = s.fall?.tick ?? -1
        lay = s.ride.kind === 'wheel' ? s.ride.turn : 0
        dripped = -1e9
      }
      // A run that stands still is a pause.
      if (ticks === 0) {
        if (look.standing) {
          quiet = false
          it.awake(now)
          play(it, bandOf(look, look.style ?? 'trash', s.ride), s, moodOf(s, w, s.ride, look, false, 0), now + LEAD, clamp(now - lastT, 0, 0.1))
          lastT = now
        } else if (now - lastT > (clocked ? SLOW : PAUSE)) {
          it.asleep(now)
          if (clocked || now - lastT > PAUSE + 0.1) silence(now)
        }
        return
      }
      it.awake(now)
      const drift = now + LEAD - (zero + s.tick * DT)
      zero += Math.abs(drift) > 0.05 ? drift : drift * 0.03
      const at = (tick: number) => Math.max(now + 0.003, zero + tick * DT)
      const t = at(s.tick)
      const dt = ticks * DT
      lastT = clocked ? now + LEAD : now
      quiet = false

      const talk = look.talking ? 1 : 0
      // Somebody else has the tune: then the band only keeps the time, if it does not know where in it he is. What only rings in its chord is no tune.
      // Only what he can hear: somewhere on the island somebody always sings.
      const sing = s.moments.filter((m) => (m.kind === 'note' || ((m.kind === 'letter' || m.kind === 'plastic') && it.band.id !== 'organ')) && s.tick - m.tick < 70 && Math.hypot(m.at[0] - s.ride.at[0], m.at[2] - s.ride.at[2]) < 30)
      // The road that knows the tune says where in it he is; after its last plank they go on alone, at once.
      const knows = sing.filter((m) => m.kind === 'note' && m.what?.split(':')[2]).at(-1)
      const key = knows ? Number(knows.what!.split(':')[2]) : 0
      // Under every fourth plank falls the thunk, and there one can set the watch: by whole beats.
      if (knows && s.tick - knows.tick < ticks && key % 4 === 0) ahead = Math.round((2 * key - pos) / 4) * 4
      const sung = sing.length > 0 && !(knows && key >= ROAD - 1 && s.tick - knows.tick > 6)
      // Silence comes by itself within three seconds; where everything stands still, at once.
      const still = s.moments.some((m) => m.kind === 'hush' && s.tick - m.tick < 150)
      hushed = look.hush ? hushed + dt : 0
      const drives = s.ride.kind === 'car'
      for (const k of ['ground', 'knock', 'mouth'] as const) it.mx.buses[k].gain.setTargetAtTime(LEVELS[k] * (drives ? CAR[k] : 1) * wishes.noises, t, 0.05)
      it.mx.buses.band.gain.setTargetAtTime(wishes.music * (look.hush ? 0 : talk ? ROOM.talkMusic : sung && it.band.id !== 'organ' && it.band.id !== 'line' ? ROOM.sung : ROOM.music) * (BANDS_AT[it.band.id] ?? 1), t, look.hush ? 0.7 : talk ? 0.12 : sung ? 0.05 : 0.5)
      it.gain.gain.setTargetAtTime(talk ? ROOM.talkRest : 1, t, talk ? 0.12 : 0.5)
      it.dull.frequency.setTargetAtTime(20000 * 0.03 ** clamp(look.dull ?? 0), t, 0.05)

      const style = look.style ?? 'trash'
      const { ride } = s
      const alp = style === 'alp' ? (it.alp ??= alpEar(it.mx)) : null
      under = alp && w.solid ? groundUnder(s, w) : ride.floor
      const card = bandOf(look, style, ride) === 'mouth'
      if (!card) mouth = null
      const happened = fresh.take(s)
      mem.keys = it.band.it?.keys?.() ?? null
      for (const m of happened) {
        const dip = DIPS[m.kind]
        if (dip && !(m.kind === 'land' && m.what && m.what !== 'cheese')) it.mx.dip(at(m.tick), dip * clamp(0.25 + m.power))
        if (!GLAD.has(m.kind) || (m.kind === 'save' && m.power < 0.4) || s.fall || t <= breath) continue
        const [when, save] = [at(m.tick), m.kind === 'save']
        if (save && ride.kind === 'wheel' && s.tick - saved > HELD.again) {
          // Nothing at all but a gasp, and on the beat everybody.
          const beat = tempo > 0 ? t + (Math.ceil((pos + HELD.least * tempo) / 4) * 4 - pos) / tempo : Infinity
          breath = beat < t + HELD.most ? beat : t + HELD.else
          it.mx.breath(when, breath)
          it.mx.play(word('gasp', m.tick), when, { kind: 'mouth', gain: 0.4, rate: 1.6, weight: 3 })
        } else {
          breath = t + (save ? 0.2 : 0.05)
          it.mx.dip(when, save ? 0.7 : 0.3, breath - when)
        }
        if (save) saved = s.tick
      }
      const id = hushed > 3 || still || s.frozen ? 'none' : bandOf(look, style, ride)
      const here = alp ? placed(s, look.eye) : hearer(s, look.eye)
      const mood = moodOf(s, w, ride, look, sung, dt, knows && ahead)
      const below = s.place === 'under'

      const rides = ride.kind === 'car' ? ride.model : ride.kind
      if (rides !== rode) {
        // Another thing under him: a car that has been deleted makes no noise.
        it.roll.end(t)
        it.wax.end(t)
        it.tyre.end(t)
        it.skids.hush(t)
        it.always.hush(t)
        it.engine?.it.hush(t)
        it.mouth?.hush(t)
        it.hand(ride.kind === 'car', t)
        rode = rides
      }
      if (style === '1985') old(it, s, happened, t, dt, look)
      else {
        // ---- what happened
        if (card) {
          it.mouth ??= lips(it.mx)
          it.mouth.follow(look.mouth ?? (mouth = spoken(mouth, s, happened)), t, dt, ride.v, at)
        }
        // Forty boxes at once are eight one hears; the rest of them are behind those.
        else for (const m of happened.length > 14 ? [...happened].sort((a, b) => b.weight + b.power - a.weight - a.power).slice(0, 14) : happened) {
          // Where forty fall at once each is a little less.
          if (m.kind === 'knock' || m.kind === 'bump') crowd = Math.min(12, crowd * 0.86 ** (m.tick - bumped) + 1), (bumped = m.tick)
          const less = m.kind === 'knock' || m.kind === 'bump' ? 1 / (1 + 0.3 * (crowd - 1)) : 1
          if (alp && m.kind in alp.RUNG) {
            if (alp.ring(m, here(m.at, m.what === 'great' ? 4 : 2), at(m.tick))) it.band.it?.great?.(m.tick)
            continue
          }
          for (const h of [...(alp?.heard(m, mem, look.hour?.at ?? 0, at(m.tick)) ?? heardOf(m, s, mem, honk, under)), ...(ride.kind === 'wheel' ? hatsOn(m.kind, s.hats, mem.take) : [])]) {
            const p = here(m.at, h.far ?? 0)
            it.mx.play(h.w, (h.back ? Math.max(at(m.tick), breath) : at(m.tick)) + (h.after ?? 0) + p.late, {
              kind: h.kind, gain: (h.gain ?? 1) * p.gain * less * (below ? HALL.dry : 1), rate: h.rate, slide: h.slide, pan: p.pan, low: p.low,
              echo: alp && m.kind === 'squeak' ? alp.answers(s) : h.echo, send: (h.send ?? 0) + (below ? HALL.send : h.far && p.far > 40 ? 0.5 : 0), weight: (h.weight ?? 1) * p.gain,
            })
            // Under the map a squeak comes back, and back, from farther off each time.
            if (below && m.kind === 'squeak') for (const i of [1, 2, 3, 4]) it.mx.play(h.w, at(m.tick) + (h.after ?? 0) + 0.44 * i, { kind: h.kind, gain: (h.gain ?? 1) * 0.42 ** i, rate: h.rate, slide: h.slide, pan: i % 2 ? 0.55 : -0.55, low: 3600 / i, send: 0.9, weight: 0.4 })
          }
        }
        if (ride.kind === 'wheel') wheel(it, s, ride, t, dt)
        else if (!card) car(it, s, ride, t, dt)
        others(it, look, here, t, dt)
        it.always.below(below, t)
        const cat = look.purr ? here(look.purr.at, 0.5) : null
        it.always.purr(cat ? look.purr!.much * cat.gain : 0, cat?.pan ?? 0, t)
        if (w.map.id.startsWith('island')) it.air.breathe(s, mood, t, dt)
        if (w.solid && s.tick >= looked) (looked = s.tick + 12), it.mx.space((roof = below ? 0 : roofOver(w, ride.at)), t)
        if (w.solid) alp?.air.breathe(s, w, look, roof, t, dt)
        alp?.again(s.tick, t)
        if (w.map.sea !== null && w.map.id.startsWith('island') && s.place !== 'under') it.always.shore(shoreAt(ride.at, w.map.sea), t)
      }
      // They are told in time what the beat is on which they come back in.
      if (breath && t >= breath - TOLD - 2 * DT) {
        if (it.band.id === id) it.band.it?.glad?.(Math.max(t, breath))
        breath = 0
      }
      play(it, id, s, mood, t, dt)
    },
    /** What he says with his one mouth, where no game says it: the word stands beside his head. */
    mouth: () => mouth,
    /** How many voices sound now, and the most there ever were at once. */
    voices: () => ({ now: r?.mx.count(lastT) ?? 0, most: r?.mx.most() ?? 0 }),
    close() {
      const t = Math.max(r?.mx.ctx.currentTime ?? 0, lastT)
      silence(t)
      r?.beeper?.end(t)
      r = null
      run = ''
    },
  }

  // ---- on the cheese

  function wheel(it: Rig, s: State, r: Wheel, t: number, dt: number) {
    // In a machine his cheese is in the slot and he stands on the buttons: its speed is only kept there (2026-12-31).
    const riding = !s.fall && !s.inside && !s.foot
    const down = riding && !r.air
    const v = Math.abs(r.v)
    const dry = 1 - 0.85 * clamp(r.wet)
    // A whole one in wax rolls rounder than one with a hole in it, and quieter (Wheel.tab).
    const wax = !!r.tab, [bed, quiet] = wax ? [it.wax, 0.7] : [it.roll, 1]
    bed.on(under, riding ? r.v : 0, down ? quiet * dry * (1 + 0.5 * r.danger) : 0, clamp(r.lean, -1, 1) * 0.35, t)
    if (r.wet > 0.08) dripped = s.tick
    // It slips when he brakes, or when a bend is too much for it (Wheel.skid).
    // On its side after a fall it drags over the ground (ride/skid.ts).
    const drags = skidOf(s)?.scrapes ?? 0
    it.skids.slide(under, drags ? drags * 7 : down ? (r.skid ?? 0) * 6.5 * dry : 0, drags ? 9 * drags : v, t, clamp(-r.lean, -1, 1) * 0.3)
    it.always.lean(riding ? clamp((Math.max(Math.abs(r.lean) * 0.9, r.danger) - 0.3) / 0.7) : 0, r.lean, t)
    // Out of the sky he falls without his wheel: wind, and a whistle that sinks with him.
    const sky = s.held === 'sky' && s.fall ? s.fall.him : null
    it.always.wind(sky ? clamp((-sky.v[1] - 6) / 24) * 0.8 : clamp((Math.hypot(v, r.air ? r.vy : 0) - 9) / 10) * (r.air ? 1 : 0.7), t, sky ? 1 : clamp(v / 18))
    it.always.swim(riding ? 0.9 * clamp(r.wet) : 0, t)
    it.always.falling(s.fall && s.tick < s.fall.up ? -s.fall.him.v[1] : 0, t, sky ? clamp(sky.at[1] / 180) : undefined)
    if (down && r.turn !== lay) {
      // The wedge comes round between two ticks, and the first beat of the tune with it.
      // A cube has four of them.
      const each = (2 * Math.PI) / (s.bugs.includes('cubeWheel') ? 4 : 1)
      const [a, b] = [Math.floor(lay / each), Math.floor(r.turn / each)]
      if (a !== b && Math.abs(r.turn - lay) < 3 && beats(r)) {
        const edge = Math.max(a, b) * each
        const when = t - dt * clamp((r.turn - edge) / (r.turn - lay))
        const deep = s.place === 'under'
        const k = wax ? 0.3 + 0.75 * clamp(v / 9) : 0.5 + 0.3 * clamp(v / 8), nth = Math.abs(b) * 7
        // (It slaps wet for as long as it drips.)
        it.mx.play(wax ? slapOn(under, nth, r.wet > 0.02 || s.tick - dripped < DRIPS) : thunkOn(under, nth), when, { kind: 'ground', gain: k * (wax ? 1 - 0.5 * clamp(r.wet) : dry), rate: wax ? 0.96 + 0.1 * clamp(v / 12) : 1, weight: 2.5 })
        for (const h of hatsOn('thunk', s.hats, Math.abs(b))) it.mx.play(h.w, when + (h.after ?? 0), { kind: 'knock', gain: h.gain, rate: h.rate, weight: 0.8 })
        // Under the map it is a hall without walls: it comes back, and back.
        if (deep) for (const i of [1, 2, 3]) it.mx.play(thunkOn(under, Math.abs(b) * 7), when + 0.31 * i, { kind: 'ground', gain: k * 0.5 ** i, low: 2400 / i, pan: i % 2 ? 0.5 : -0.5, weight: 0.4 })
      }
      // The road, eight times a turn, with the tune and not across it; and now and then one hears his feet.
      const step = Math.floor((r.turn / (2 * Math.PI)) * TURN)
      const way = Math.sign(step - feet)
      const keys = it.band.it?.keys?.() ?? null
      for (let i = Math.abs(step - feet) < 5 ? feet + way : step; way && i !== step + way; i += way) {
        const when = t - dt * clamp((r.turn / (2 * Math.PI) * TURN - i) / (((r.turn - lay) / (2 * Math.PI)) * TURN || 1))
        const x = r.wet < 0.4 ? tread(under, i, v, keys) : null
        if (x) it.mx.play(x.w, when, { kind: 'ground', gain: x.gain * (0.42 + 0.72 * clamp(v / 9)) * dry * (wax ? 0.6 : 1), rate: x.rate, pan: (i % 2 ? 0.16 : -0.16) + 0.3 * clamp(r.lean, -1, 1), weight: 0.5 })
        // The other edge of the hole comes down a sixteenth after the first.
        if (!r.whole && ((i % 8) + 8) % 8 === 1) it.mx.play(thunkOn(under, i + 2), when, { kind: 'ground', gain: 0.17 * dry * clamp(v / 6), rate: 1.28, weight: 0.4 })
      }
      if (step !== feet && r.danger > 0.3 && r.wet < 0.3) it.mx.play(paw(step), t, { kind: 'ground', gain: 1.3 * r.danger, pan: step % 2 ? 0.14 : -0.14, weight: 0.15 })
      feet = step
    }
    lay = r.turn
    // It lies down like a coin, wow, wow, wowowow, and claps; or he has his paws on it before that, and then that is the clap.
    const f = s.fall
    // As one sees it, if one sees it (ride/skid.ts): first it skids, and rings only when its edge has caught.
    const skid = skidOf(s), rolls = skid ? { yaw: skid.yaw, coin: skid.rings } : f?.alone
    const coin = f && rolls && f.kind !== 'thrown' && s.tick >= rolls.coin
    if (coin && s.tick < Math.min(rolls.coin + (skid ? wobbles(f) : spins(f)), f.heave)) {
      const fast = Math.abs(wrap(rolls.yaw - coinAt)) / dt
      it.always.coin(rolls.yaw, clamp(fast, 0, 40), (s.tick - rolls.coin) / (skid ? wobbles(f) : spins(f)), 1, t)
    } else {
      it.always.coin(0, 0, 0, 0, t)
      if (coin && notes !== rolls.coin) (notes = rolls.coin), it.mx.play(thunkOn(under, 3), t, { kind: 'ground', gain: 0.8, rate: 1.25, weight: 2 })
      // Before it falls over it still rolls, alone.
      if (f && !coin && f.kind !== 'thrown') bed.on(under, f.alone.v, Math.abs(f.thing.v[1]) < 2 ? 0.7 : 0, 0, t)
    }
    if (coin) coinAt = rolls.yaw
    // One squeak, for ever, and never in time with the tune.
    if (s.bugs.includes('squeakLoop') && s.tick % 37 < Math.round(dt * 60)) it.mx.play(squeak('hello', 0), t, { kind: 'mouth', gain: 0.9 })
    // He runs after it.
    if (f && f.kind !== 'thrown' && s.tick > f.up && s.tick < f.heave) {
      const step = Math.floor(s.tick / 5)
      if (step !== feet) it.mx.play(paw(step), t, { kind: 'ground', gain: 1.5, rate: 1.1, pan: step % 2 ? 0.1 : -0.1, weight: 0.3 })
      feet = step
    }
    // His paws are on it: he says he is sorry, to the cheese. Whoever fell only just before has said so already, and only heaves.
    if (f && s.tick >= f.heave && s.tick - Math.max(1, Math.round(dt * 60)) < f.heave)
      it.mx.play(coin && !f.again ? squeak('sorry', f.tick) : creature('peep', 1), t + 0.05, { kind: 'mouth', gain: coin && !f.again ? 0.75 : 0.8, weight: 2 })
  }

  // ---- in a car

  function car(it: Rig, s: State, c: Car, t: number, dt: number) {
    const gas = s.input.drive
    const thrown = s.fall?.kind === 'thrown'
    const down = c.air === 0
    it.tyre.on(c.floor, c.v, down && !c.over ? (c.model === 'wagon' ? 1.1 : 0.55) : 0, 0, t)
    if (c.model !== 'wagon') it.skids.slide(c.floor, down && !c.over ? c.side + (c.slip ?? 0) * 5 : 0, c.v, t, clamp(c.steer) * 0.3)
    else it.walk.walk(c, t, dt)
    if (c.model === 'racer' || c.model === 'stunt' || c.model === 'family') {
      if (it.engine?.model !== c.model) {
        it.engine?.it.hush(t)
        it.engine = { model: c.model, it: engine(it.mx, c.model) }
      }
      it.engine.it.drive(c, thrown ? 0 : gas, t, dt, MOTORS_AT[c.model])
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

  function old(it: Rig, s: State, happened: readonly Moment[], t: number, dt: number, look: Hearing) {
    const b = (it.beeper ??= beeper({ ctx: it.mx.ctx, dest: it.dull }))
    sunk = (look.dull ?? 0) > 0.3
    b.dull(sunk, t)
    const { ride } = s
    if (ride.kind === 'car') it.walk.walk({ ...ride, v: 0 }, t, dt)
    for (const k of happened) {
      const said = blipOf(k)
      if (said) b.blip(said.id, t, said.shift, said.often)
    }
  }

  // ---- the band

  function play(it: Rig, id: BandId, s: State, m: Mood, t: number, dt: number) {
    const { mx } = it
    tempo = 0
    if (it.band.id !== id) {
      cook(id)
      // Two places on the island have a tune of their own (isle/lines), and it begins at once.
      if (id === 'organ') cook('line')
      it.band.it?.hush(t)
      const made: Record<BandId, () => Band | null> = {
        organ: () => combo(mx, s.seed), alp: () => alpBand(mx, s.seed), line: () => line(mx), march: () => march(mx), surf: () => surf(mx), radio: () => radio(mx), beeps: () => (it.beeper ? beeps(it.beeper, () => sunk) : null), thunk: () => null, mouth: () => null, none: () => null,
      }
      const came = it.band.id
      it.band = { id, it: made[id]() }
      // On the alp the tune stands still when the wheel does.
      if (id === 'alp') wheels = crank(ALP)
      else if (came === 'alp') wheels = crank()
      else wheels.stop()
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
    if (s.fall && s.fall.kind !== 'thrown' && !(id === 'alp' && band.pace(m) !== null)) {
      // Out of the sky his fall has another tick at every tick (isle/sky.ts), and it is one all the same: the band had begun to run down sixty times a second.
      const now = s.held === 'sky' ? SKY : s.fall.tick
      if (fell !== now && fell !== SKY) band.fall?.(t)
      fell = now
      turned = null
      wheels.stop()
      if (id === 'organ' || id === 'line' || id === 'alp') return
    }
    band.look?.(t, m)
    // Who cranks it: the wheel; the ox, an eighth a step; or a clock.
    const pace = band.pace(m)
    const { ride } = s
    if (pace === null && ride.kind === 'wheel') {
      if (m.stood && m.stood > REST) return wheels.stop()
      const at = wheels.turn(ride.turn, m.speed, m.air > 0, dt)
      if (at) steps(band, at[1], at[0], m, t, dt)
      else booked = null
      return
    }
    const now = counted + (pace !== null ? pace * dt : (Math.abs(ride.v) * dt * 2) / (1.1 + 0.09 * Math.abs(ride.v)))
    const was = turned ?? now
    if (turned === null) booked = null
    turned = counted = now
    if (pace === null && m.air > 0.12) return
    steps(band, now, was, m, t, dt)
  }
  function steps(band: Band, now: number, was: number, m: Mood, t: number, dt: number) {
    pos = now
    if (now === was) return
    // Sixteenths a second; backwards nobody is told anything beforehand.
    const rate = (now - was) / dt
    const sec = clamp(1 / Math.abs(rate), 0.02, 0.6)
    if (rate < 0) {
      booked = null
      for (let k = Math.floor(now) + 1; k <= Math.floor(was); k++) band.step({ k, t: Math.max(t + (k - now) / rate, t - 0.03), sec }, m)
      return
    }
    tempo = rate
    const until = now + rate * TOLD
    for (let k = Math.floor(booked ?? was) + 1; k <= Math.floor(until); k++) band.step({ k, t: Math.max(t + (k - now) / rate, t - 0.03), sec }, m)
    booked = Math.max(booked ?? until, until)
  }
  /** MOUSE GAME (1): the organ is not there yet, only the tune, a note a turn. */
  function first(it: Rig, s: State, t: number) {
    const r = s.ride
    if (r.kind !== 'wheel' || r.whole || s.fall) return
    const n = Math.floor(r.turn / (2 * Math.PI))
    if (turned !== null && turned !== n && !r.air) {
      const x = note('pipes', NOTES[((n % NOTES.length) + NOTES.length) % NOTES.length] - 12)
      it.mx.play(x.w, t, { kind: 'band', rate: x.rate, gain: 0.9, hold: 0.55, fade: 0.05, send: 0.3 })
    }
    turned = n
  }

  /** It goes down to the left or right of him. Six times a second is often enough to look. */
  function beside(s: State, w: World, ride: Wheel | Car): number {
    if (ride.kind !== 'wheel' || !w.solid || s.fall) return 0
    if (s.tick < dropped.tick || s.tick - dropped.tick >= 10) dropped = { tick: s.tick, k: dropped.k + (dropAt(w, ride) - dropped.k) * 0.4 }
    return dropped.k
  }

  function moodOf(s: State, w: World, ride: Wheel | Car, look: Hearing, sung: boolean, dt: number, tune?: number): Mood {
    const air = ride.air / 60
    if (!ride.air) leftAt = ride.at[1]
    up = ride.air ? Math.max(0, ride.at[1] - leftAt) : 0
    return {
      speed: Math.abs(ride.v), danger: ride.kind === 'wheel' ? ride.danger : 0, lean: ride.kind === 'wheel' ? ride.lean : clamp((ride.steer * Math.abs(ride.v)) / 14, -1, 1), air, high: up,
      near: nearTo(s, w, ride.at, look), rush: look.rush ?? 0, lost: look.lost ?? 0, night: s.night ?? 0, line: look.line, bells: look.bells, plays: look.plays, hour: look.hour?.at, tick: s.tick, drop: beside(s, w, ride), sung, tune, stood: (stood = Math.abs(ride.v) < (stood > REST ? 1.2 : 0.5) && (!air || stood > REST) ? stood + dt : 0),
    }
  }
}

/** Instead of a fall's tick. */
const SKY = -2
const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))

export const paw = (n: number): Wave => {
  const i = ((n % 4) + 4) % 4
  return kept(`paw.${i}`, () => level(pass(push(1.1 + 0.3 * i, rng(31 + i), 0.6), 'high', 1900), -50, 0.12))
}
