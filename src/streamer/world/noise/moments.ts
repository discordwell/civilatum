import { mtof } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { Car, Moment, State } from '../types'
import { creature, SPEAKERS, talk, TUNED, type Creature, type SpeakerId } from './cast'
import type { Wave } from './dsp'
import { thunkOn, type Under } from './floors'
import { slapOn } from './slap'
import { knock, thingOf } from './knocks'
import type { Kind } from './mixer'
import { squeak } from './words'
import { kindOf } from './kinds'
import { note, PLAYER_IDS, type PlayerId } from './players'
import { FAR, isSound, sound } from './sounds'
import { NOTES } from './tune'

// What a moment sounds like. Whoever wants something to be heard says a moment (ride/moments.ts `say`):
//   kind 'knock' or 'bump', what 'cone', 'pin', 'box'...   something was hit; `power` 0 to 1 is how hard (THINGS in knocks.ts)
//   kind 'note', what 'bar:76'                              a thing plays a note of the tune (any id of sounds.ts, midi number);
//                'bar:76:5' says too that it is the fifth eighth of it, from 0 on: then the band plays along, chords, bass and all
//   kind 'say' or 'talk', what 'mom: Left, dear.'                     somebody mumbles a line (SPEAKERS in cast.ts)
//   kind 'sound', what 'tonk'; or simply kind 'tonk'        anything that has a name (SOUND_IDS in sounds.ts)
// It is heard from where it happens. Nobody has to say a moment twice for the ear.

/** One thing to be heard. */
export interface Heard {
  w: Wave
  kind: Kind
  gain?: number
  rate?: number
  slide?: number
  /** Seconds after the moment. */
  after?: number
  /** 0 near him, 1 it is heard all over the island. */
  far?: number
  send?: number
  /** How much of it the mountains give back (noise/alp). */
  echo?: number
  weight?: number
  /** He holds his breath: it waits until everybody comes back in, and counts from there. */
  back?: boolean
}

/** What each knows of the one before: so that a row of cones plays the tune, and hats climb. */
export interface Memory {
  take: number
  row: { tick: number; n: number }
  /** What is in the gap of the cheese: when it was pressed flat last, and how often without a pause. */
  gap: { tick: number; n: number }
  /** The last of the plastic birds, and how many before it without a pause. */
  birds: { tick: number; n: number }
  /** The chord the band is on, for whoever rings by himself and is to ring in it. */
  keys?: readonly number[] | null
}
export const memory = (): Memory => ({ take: 0, row: { tick: -999, n: 0 }, gap: { tick: -999, n: 0 }, birds: { tick: -999, n: 0 } })

/** What a car says when he presses the horn, by notes: how it is tuned tells what it is worth. */
const HORNS: Record<Exclude<Car['model'], 'card' | 'wagon'>, readonly number[]> = { racer: [77, 81], stunt: [60, 64, 67], family: [65, 68] }

/** What still rattles when something heavy has come down on it. */
const FALLS_OFF: Partial<Record<Under, 'brick' | 'stone' | 'can' | 'box' | 'sack'>> = { plate: 'brick', stone: 'stone', road: 'stone', dirt: 'stone', metal: 'can', card: 'box', paper: 'box', grass: 'sack', sand: 'sack', mud: 'sack', cloth: 'sack', cloud: 'sack',
  earth: 'stone', gravel: 'stone', washed: 'stone', flag: 'stone', rock: 'stone', tin: 'can', turf: 'sack', moss: 'sack', snow: 'sack', hay: 'sack', hide: 'sack' }
/** What the duck says turn after turn, by the notes of the chord the band is on, `null` a turn of silence: the same note at every turn is funny four times. */
const DUCK: readonly (number | null)[] = [0, 2, 1, null, 0]
/** After those it only remembers itself now and then, once in so many turns: it had quacked for a minute, through the only quiet there is (2026-12-31). */
const DUCKS = 17
/** The note of a chord that is nearest to another, in whatever octave. */
const nearest = (m: number, chord: readonly number[]): number => m + chord.map((c) => (((c - m) % 12) + 18) % 12 - 6).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a))
/** How high a quack is at its highest, as it is made (cast.ts). */
const QUACKS = 261.6
/** Whatever else is in the gap says its word at every turn too, and has the same trouble: after four of them more softly, and only at these. */
const STILL = [true, false, false, true, false, true, false, false] as const
const pressed = (mem: Memory, tick: number): number => (mem.gap = { tick, n: tick - mem.gap.tick < 240 ? mem.gap.n + 1 : 0 }).n
const him = (w: Wave, gain = 1, after = 0): Heard => ({ w, kind: 'mouth', gain, after, weight: 2 })
const named = (id: string, take: number, power = 1, gain = 1, more: Partial<Heard> = {}): Heard[] => {
  const w = sound(id, take, power)
  return w ? [{ w, kind: 'knock', gain, far: FAR[id], ...more }] : []
}

/** `under`: what is under him, where the ear knows more of it than the ride (alp/ground.ts). */
export function heardOf(m: Moment, s: State, mem: Memory, honk: (notes: readonly number[]) => Wave, under: Under = s.ride.floor): Heard[] {
  const { power, what } = m
  const take = mem.take++
  const ride = s.ride
  const wheel = ride.kind === 'wheel' ? ride : null
  const p = clamp(power)
  switch (m.kind) {
    // ---- the ride
    case 'thunk':
      return m.weight === 1 ? [] : [{ w: ride.kind === 'wheel' && ride.tab ? slapOn(under, take) : thunkOn(under, take), kind: 'ground', gain: 1.5, weight: 3 }, ...named('leap', take, 1, 1, { weight: 3 })]
    case 'jump': return [...named('hop', take, 1, 0.55 + 0.45 * p), ...(p > 0.75 && take % 3 === 0 ? [him(squeak('straining', take), 0.4)] : [])]
    case 'hop': return named('hop', take, 1, what ? 0.6 * p : 0.8, { rate: what ? 1.25 : 0.72 })
    case 'land':
      if (what === 'him') return [{ w: knock('sack', 0.4 + p, take), kind: 'knock', gain: 0.8 + 0.4 * p, weight: 2 }, ...(p > 0.3 ? [him(sound('oof', take)!, 0.8, 0.02)] : [])]
      // Somebody else has come down.
      if (what && what !== 'cheese') return [{ w: knock('sack', p, take), kind: 'knock', gain: 0.7 }]
      if (ride.kind === 'car') return [{ w: knock('door', p, take), kind: 'knock', gain: 0.7 }, { w: thunkOn(under, take), kind: 'ground', gain: 0.4 + 0.7 * p }]
      // First the edge, then all of it, then what lay about.
      return [{ w: thunkOn(under, take), kind: 'ground', gain: 0.55 + 0.75 * p, rate: 1.06, weight: 2.5 }, ...(p > 0.25 ? [{ w: knock('sack', p, take), kind: 'knock' as const, gain: 0.3 + 0.55 * p, after: 0.014, weight: 1 }] : []),
        ...(p > 0.6 ? [{ w: knock(FALLS_OFF[under] ?? 'plank', 0.5, take), kind: 'knock' as const, gain: 0.35 * p, after: 0.09, weight: 0.6 }] : [])]
    // Once a turn it is pressed flat (isle/pocket/duck.ts). It has learnt to do it with the band, and is not always in the mood.
    case 'quack': {
      if (what || m.weight > 1 || s.gifts?.in?.kind !== 'duck') break
      const n = pressed(mem, m.tick)
      const tone = n < DUCK.length ? DUCK[n] : n % DUCKS === 0 ? (n / DUCKS) % 3 : null
      if (tone === null || tone === undefined) return []
      const key = (mem.keys ?? [60, 64, 67])[tone]!
      return [{ w: sound('quack', take)!, kind: 'mouth', gain: n < DUCK.length ? 0.95 : 0.6, rate: mtof(key > 66 ? key - 12 : key) / QUACKS, weight: 1.5 }]
    }
    case 'kadunk': case 'sproing': case 'rub': case 'scribble': {
      if (m.weight > 1 || !s.gifts?.in) break
      const n = pressed(mem, m.tick)
      return n > 3 && !STILL[n % STILL.length] ? [] : kindOf(m, mem, take)!.map((h) => ({ ...h, gain: h.gain! * (n < 4 ? 1 : 0.4) }))
    }
    case 'wobble': return take % 2 ? [him(squeak('worried', take), 0.55)] : []
    case 'save': return [...named('save', take, 1, 0.6 + 0.4 * p, { weight: 3, back: true }), ...(p > 0.45 && take % 2 ? [{ ...him(squeak(take % 4 === 1 ? 'relieved' : 'happy', take), 0.6, 0.3), back: true }] : [])]
    case 'fall':
      if (what === 'bonk') return [{ w: knock('pot', 1, take), kind: 'knock', gain: 1, rate: 0.72, weight: 3 }, { w: knock('plank', 1, take), kind: 'knock', gain: 0.9, weight: 3 }, him(squeak('hurt', take), 0.8, 0.05)]
      if (what === 'squash') return [...named('balloon', take, 1, 0.7, { rate: 1.35 }), { w: thunkOn(under, take), kind: 'ground', gain: 1.5, weight: 3 }]
      if (what === 'drop') return [him(squeak('curious', take), 0.8)]
      if (what === 'splash') return [him(squeak('hurt', take), 0.7)]
      return [him(squeak('hurt', take), 0.8), ...(what === 'tip' || !what ? named('droop', take, 1, 0.9, { after: 0.12, weight: 2, kind: 'mouth', rate: s.fall?.again ? 1.5 : 1 }) : [])]
    case 'thrown': return [...named('whoosh', take), him(sound('aaah', take)!, 0.9, 0.05)]
    // As long as it spins (ear.ts).
    case 'coin': return []
    case 'up': return [him(sound('hup', take)!, 0.8), { w: thunkOn(under, take), kind: 'ground', gain: 0.8, after: 0.12 }]
    case 'splash': return [{ w: knock('water', p, take), kind: 'knock', gain: 0.8 + 0.4 * p, weight: 3 }]
    case 'rail': return what?.includes('wire') || what?.includes('tape') ? named('wire', take, 0.5) : named('whoosh', take, 1, 1.4)
    case 'off': return m.weight === 4 ? named('bang', take, 1, 1, { weight: 4 }) : named('whoosh', take)
    case 'hat': {
      // Each a note higher than the one below; and where he lays one down for it (State.laid), than the last he found.
      const nth = Math.max(0, (s.laid ? s.found : s.hats).length - 1), rung = [0, 2, 4, 5, 7, 9, 11][nth % 7]! + 12 * Math.floor(nth / 7)
      return [...named('hatOn', take, 1, 1.2, { rate: 2 ** (rung / 12), weight: 3 }), ...(m.weight >= 3 ? [him(squeak(take % 2 ? 'happy' : 'proud', take), 0.8, 0.22)] : [])]
    }
    case 'lost': return [...named('whoosh', take, 1, 1.3), him(sound('oof', take)!, 0.8, 0.45)]
    case 'place': case 'start': return []
    case 'squeak': {
      if (ride.kind === 'car') {
        if (ride.model === 'card') return [him(sound('beep', take)!)]
        if (ride.model === 'wagon') return [him(sound('hup', take)!, 0.9)]
        return [{ w: honk(HORNS[ride.model]), kind: 'mouth', weight: 3 }]
      }
      const mood = s.fall ? 'hurt' : wheel && wheel.danger > 0.45 ? 'scared' : wheel && wheel.air > 14 ? 'happy' : Math.abs(ride.v) < 0.5 && take % 3 === 0 ? 'curious' : 'hello'
      return [him(squeak(mood, take), 1.15)]
    }
    // ---- what is knocked over
    case 'bump': case 'knock': {
      if (m.kind === 'bump' && !what) {
        const w = ride.kind === 'car' ? knock('door', p, take) : thunkOn(under, take)
        return [{ w, kind: 'knock', gain: ride.kind === 'car' ? 0.6 + 0.6 * p : 0.4 + 0.7 * p, rate: ride.kind === 'car' ? 1 : 1.3 }, ...(p > 0.5 ? [{ w: knock('plank', p, take), kind: 'knock' as const, gain: 0.7 }] : []),
          ...(p > 0.55 && ride.kind === 'wheel' ? [him(squeak('hurt', take), 0.6, 0.03)] : [])]
      }
      const thing = thingOf(what)
      const hit: Heard = { w: knock(thing, p, take), kind: 'knock', gain: 0.55 + 0.45 * p, weight: 0.3 + p }
      if (thing !== 'cone') return [hit]
      // One cone after another, and it is the tune.
      mem.row = m.tick - mem.row.tick < 36 ? { tick: m.tick, n: mem.row.n + 1 } : { tick: m.tick, n: 0 }
      return [{ ...hit, rate: mtof(NOTES[mem.row.n % NOTES.length] - 12) / 432 }]
    }
    case 'note': {
      const [id, high] = what?.includes(':') ? what.split(':') : ['bar', what]
      const w = sound(id, take)
      // Below 24 it is no note anybody hears, but the how-manieth of the tune.
      const n = Number(high)
      if (!w || !Number.isFinite(n)) return []
      const key = n < 24 ? NOTES[n % NOTES.length]! - 12 : n
      const hit: Heard = { w, kind: 'knock', gain: 0.6 + 0.4 * p, rate: mtof(key) / (TUNED[id as Creature] ?? 523.25), weight: 1.2 }
      if (id !== 'bar') return [hit]
      // A plank that is a note has a tube under it, as the ones of a marimba have: the stroke is the plank's, the tone the tube's.
      const tube = note('marimba', key)
      return [{ ...hit, gain: 0.35 * hit.gain! }, { w: tube.w, kind: 'knock', gain: 0.95 * hit.gain!, rate: tube.rate, weight: 1.6 }]
    }
    // Somebody of a band, softly: 'trumpet:62' (players.ts).
    case 'plays': {
      const [who, n] = (what ?? '').split(':')
      if (!PLAYER_IDS.includes(who as PlayerId) || !Number(n)) return []
      const { w, rate } = note(who as PlayerId, Number(n), take)
      return [{ w, rate, kind: 'knock', gain: 0.55 * p, weight: 0.4 }]
    }
    // A row of flamingos goes up and down as it likes, but in the chord the band is on: so both can play. Where they come by the dozen each is a little less.
    case 'plastic': {
      const n = (mem.birds = { tick: m.tick, n: m.tick - mem.birds.tick < 40 ? mem.birds.n + 1 : 0 }).n
      const own = what ? Number(what) - 12 : [60, 64, 67, 69, 72][take % 5]!
      const key = mem.keys ? nearest(own, mem.keys) : own
      return [{ w: creature('bird', take), kind: 'knock', gain: (0.7 + 0.3 * p) * (what ? 0.8 : 0.5) / (1 + 0.12 * Math.min(8, n)), rate: mtof(key) / 523.25, weight: what ? 1 : 0.6 }]
    }
    // ---- the cars
    case 'crash': return [{ w: knock('sign', 1, take), kind: 'knock', weight: 3 }, { w: knock('door', 1, take), kind: 'knock', weight: 3 }, { w: knock('glass', 1, take), kind: 'knock', gain: 0.8, after: 0.04 }]
    case 'flip': return [...named('whoosh', take, 1, 1.2), ...(m.weight > 3 ? [him(sound('whee', take)!, 0.7)] : [])]
    // The stunt lot's canvas says so itself.
    case 'trampoline': return s.moments.some((k) => k.kind === 'boing' && Math.abs(k.tick - m.tick) < 8) ? [] : named('boing', take, p, 1, { weight: 3 })
    case 'push': return named('whoosh', take, 1, 1.2, { rate: 1.3 })
    case 'roof': case 'flop': return [{ w: knock(m.kind === 'roof' ? 'sign' : 'door', 0.6, take), kind: 'knock' }, ...(m.kind === 'roof' ? [him(sound('uhoh', take)!, 0.8, 0.2)] : [])]
    case 'wheels': return [...named('spring', take, 1), ...[0.05, 0.16, 0.3, 0.41].map((after) => ({ w: knock('tyre', 1, take + after * 100), kind: 'knock' as const, after, gain: 0.7 }))]
    case 'apart': return [...named('bang', take, 1, 0.8), ...['sign', 'can', 'door', 'tyre', 'glass'].map((k, i) => ({ w: knock(k as 'sign', 1, take), kind: 'knock' as const, after: 0.03 + i * 0.09, gain: 0.8 }))]
    case 'whole': case 'wheelsBack': return [...named('cork', take, 1, 0.8), ...named('save', take, 1, 0.6, { after: 0.12 })]
    case 'hya': return [him(sound('hup', take)!), { w: creature('moo', take), kind: 'mouth', gain: 0.5, rate: 1.1, after: 0.25 }]
    case 'tired': return [{ w: creature('sigh', take), kind: 'mouth' }]
    case 'honk': case 'fetched':
      // Somebody else's, right beside him: it had been ten decibels over the band.
      if (what) return [{ w: honk(HORNS.family), kind: 'mouth', gain: 0.3, rate: 0.94 }]
      return ride.kind === 'car' && ride.model !== 'card' && ride.model !== 'wagon' ? [{ w: honk(HORNS[ride.model]), kind: 'mouth', weight: 3 }] : []
    // ---- people
    case 'say': case 'talk': {
      const at = (what ?? '').indexOf(':')
      const who = (what ?? '').slice(0, at).trim().toLowerCase()
      const line = (what ?? '').slice(at + 1).trim()
      const says = (id: SpeakerId, gain = 1, after = 0): Heard => ({ w: talk(id, line), kind: 'mouth', gain, after, weight: 2.5, far: 0.15 })
      if (at < 0 || !/[a-z]/i.test(line)) return []
      if (who === 'dog') return named('bark', take, 1, 1, { kind: 'mouth' })
      // All of them, and none of them together.
      if (who === 'all') return [says('mom', 0.8), says('kid', 0.8, 0.06), says('grandma', 0.8, 0.11)]
      const id = who === 'radio' ? 'news' : who
      return id in SPEAKERS ? [says(id as SpeakerId)] : []
    }
  }
  const own = kindOf(m, mem, take)
  if (own) return own
  const id = m.kind === 'sound' ? what ?? '' : isSound(m.kind) ? m.kind : what && isSound(what) ? what : ''
  if (!id || !isSound(id)) return []
  const speaks = ['yoohoo', 'moo', 'quack', 'ooh', 'cheer', 'aah'].includes(id)
  return named(id, take, m.power ? p : 1, id === 'tk' || id === 'beep' ? 1 : 0.6 + 0.4 * p, { kind: speaks ? 'mouth' : 'knock', weight: 1 + 0.4 * m.weight })
}
