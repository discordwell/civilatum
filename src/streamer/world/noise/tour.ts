import type { CarModel, PlaceId } from '../types'
import type { Hearing } from './ear'
import { FLOOR_IDS } from './floors'
import { THING_IDS } from './knocks'
import { at, type Act, type Script } from './scenes'
import { SPECIAL_IDS } from './sounds'
import { topple } from './stage'

// Five minutes in which everything is heard once, in twelve chapters: for the owner's ears (part.tsx) and for the check that
// measures it. Each is a small script of what he does by seconds.

export interface Chapter {
  id: string
  title: string
  /** What to listen for. */
  ask: string
  sec: number
  ride: 'wheel' | CarModel
  look?: Hearing
  script: Script
}
const TICK = 1 / 60
/** One after another, `each` seconds: which one it is now, and whether it begins in this tick. */
const turnOf = (t: number, each: number) => ({ i: Math.floor(t / each + 1e-6), begins: (t + 1e-6) % each < TICK - 1e-6 })
const arc = (t: number, from: number, sec: number, high: number) => (t > from && t < from + sec ? Math.max(0.01, high * (1 - ((t - from) / sec * 2 - 1) ** 2)) : 0)
const ramp = (t: number, from: number, sec: number, a: number, b: number) => a + (b - a) * Math.max(0, Math.min(1, (t - from) / sec))

const GUESTS: readonly PlaceId[] = ['plate', 'trail', 'rally', 'coast', 'flips', 'exit']
const NAMES: Partial<Record<PlaceId, string>> = {
  plate: 'the plate: claps and a kazoo', trail: 'the prairie: harmonica and banjo', rally: 'the race track: tuba, drum and trumpet', coast: 'the beach: a steel drum, and BOSSA 1 on a cheap keyboard', flips: 'the stunt lot: surf guitar',
  exit: 'the desert: the car radio, far away',
}
const CREATURES = [
  ['quack', 'a duck'], ['tub', 'the duck in the bathtub'], ['shoe', 'the duck in the shoe'], ['trolley', 'the duck in the trolley'], ['cabinet', 'the duck in the filing cabinet'], ['tiny', 'the duck in the perfect car'], ['moo', 'an ox'], ['sigh', 'the ox is tired'],
  ['yoohoo', 'Grandma'], ['gull', 'a seagull'], ['bark', 'the dog'], ['coo', 'the pigeon'], ['ooh', 'the crowd, he is in the air'], ['cheer', 'the crowd, he is down'], ['snore', 'the storm, asleep'],
] as const

export const TOUR: readonly Chapter[] = [
  {
    id: 'floors', title: 'What he rolls on', ask: 'Can you tell with closed eyes what is under the wheel?', sec: FLOOR_IDS.length * 1.35, ride: 'wheel', look: { band: 'none' },
    script: (t) => ({ v: 8, lean: 0, floor: FLOOR_IDS[Math.min(FLOOR_IDS.length - 1, Math.floor(t / 1.35))], tells: FLOOR_IDS[Math.min(FLOOR_IDS.length - 1, Math.floor(t / 1.35))] }),
  },
  {
    id: 'over', title: 'Nearly over, and over', ask: 'Do you want to press a key before he falls? Is the save worth it?', sec: 19, ride: 'wheel', look: { band: 'organ' },
    script(t, s) {
      if (at(t, 11.2)) topple(s)
      const lean = t < 2 ? 0 : t < 5.4 ? ramp(t, 2, 3.4, 0.2, 0.98) : t < 7.6 ? 0 : ramp(t, 7.6, 3.4, 0.2, 1.05)
      return {
        v: 7.5, floor: 'wood', lean: t > 12 ? 0 : lean, say: at(t, 4) || at(t, 9.4) ? [['wobble']] : at(t, 5.4) ? [['save', 0.9, undefined, 3]] : [],
        tells: t < 2 ? 'steady' : t < 5.4 ? 'he leans further and further' : t < 7.6 ? 'saved' : t < 11.2 ? 'again' : t < 14.4 ? 'and down: he falls, the cheese spins like a coin, he runs after it' : 'up again',
      }
    },
  },
  {
    id: 'organ', title: 'The crank organ, slow and fast', ask: 'It is the wheel that cranks it. Is it funny at 2 m/s, and at 18?', sec: 24, ride: 'wheel',
    script(t): Act {
      const v = t < 5 ? 2.2 : t < 12 ? 8 : t < 19 ? ramp(t, 12, 4, 8, 18) : 8
      const say: Act['say'] = at(t, 20) ? [['thunk', 1, undefined, 4], ['jump', 1]] : at(t, 21.6) ? [['land', 0.7]] : []
      return { v, lean: 0, floor: 'road', high: arc(t, 20, 1.6, 2.7), say, tells: t < 5 ? 'pushed along slowly, 2 m/s' : t < 12 ? 'as he likes it, 8 m/s' : t < 19 ? 'downhill, up to 18 m/s' : t < 20 ? 'and now' : t < 21.6 ? 'he jumps on the thunk' : 'down again' }
    },
  },
  {
    id: 'places', title: 'Each place joins in', ask: 'Do you hear where on the island you are?', sec: GUESTS.length * 5.4 + 11, ride: 'wheel',
    script(t) {
      const i = Math.floor(t / 5.4)
      const under = t > GUESTS.length * 5.4 + 5
      if (under) {
        // He jumps on the thunk there, and comes down hard: that is as loud as it gets.
        const u = t - GUESTS.length * 5.4 - 7.6
        const say: Act['say'] = at(u, 0) ? [['thunk', 1, undefined, 4], ['jump', 1]] : at(u, 1.6) ? [['land', 1]] : []
        return { v: 7, lean: 0, floor: 'plate', near: { id: 'under', far: 0 }, high: arc(u, 0, 1.6, 2.7), say, tells: u < 0 ? 'under the map: no music' : u < 1.6 ? 'he jumps' : 'and it comes back' }
      }
      if (i >= GUESTS.length) return { v: 7, lean: 0, floor: 'paper', near: { id: 'heap', far: 4 }, tells: 'high up on the Heap: all of them' }
      return { v: 8, lean: 0, floor: (['plate', 'grass', 'road', 'sand', 'metal', 'road'] as const)[i], near: { id: GUESTS[i], far: 0 }, tells: NAMES[GUESTS[i]] }
    },
  },
  {
    id: 'trail', title: 'Trail West: 1985', ask: 'One loudspeaker that can do one thing at a time.', sec: 15, ride: 'wagon', look: { style: '1985' },
    script: (t) => ({ v: t < 12.4 ? Math.min(7.5, t * 4) : 0, lean: 0, floor: 'dirt', gas: 1, look: t > 8.6 && t < 11 ? { dull: 1 } : {}, say: at(t, 5) ? [['moo']] : at(t, 7.4) ? [['knock', 1, 'cone']] : at(t, 8.6) ? [['splash']] : [],
      tells: t > 5 && t < 5.8 ? 'the ox jumps' : t > 8.6 && t < 11 ? 'under water' : t > 12.4 ? 'the ox stops, and the note with him' : 'an ox cranks it: a step, a note' }),
  },
  {
    id: 'card', title: 'CAR GAME (1): his mouth', ask: 'He has one mouth. Is it clear that he does all of it, and does it make you laugh?', sec: 34, ride: 'card', look: { style: 'card' },
    script(t) {
      const v = t < 1 ? 0 : t < 11.4 ? Math.min(17.5, (t - 1) * 4.6) : t < 15 ? 14 : t < 19 ? 16 : 0
      const say: Act['say'] = at(t, 11.4) ? [['bump', 1]] : t > 15 && t < 15.5 ? [['knock', 0.8, 'card']] : at(t, 18) ? [['squeak']] : at(t, 31.4) ? [['place']] : []
      return { v, lean: 0, floor: 'card', side: t > 13 && t < 13.7 ? 7 : 0, say, tells: t < 1 ? '' : t < 6.8 ? 'four gears' : t < 11.4 ? 'nothing happens for a while, so the motor sings' : t < 13 ? 'into something' : t < 15 ? 'a bend' : t < 18 ? 'thirty boxes' : t < 19 ? 'the horn' : t < 31.4 ? 'he stands, and after a while he hums' : 'the end' }
    },
  },
  {
    id: 'rally', title: 'Cone Rally', ask: 'A marching band that runs along beside the race.', sec: 28.5, ride: 'racer', look: { style: 'toy' },
    script(t) {
      const v = t < 1.5 ? 0 : t < 23 ? Math.min(28, (t - 1.5) * 4.4) : t < 24 ? 14 : 0
      const cones = t > 10 && t < 12.6 && turnOf(t - 10, 0.2).begins
      const say: Act['say'] = cones ? [['knock', 0.7, 'cone']] : at(t, 16) ? [['balloon', 1, undefined, 3]] : at(t, 16.95) ? [['cork', 1, undefined, 4]] : at(t, 18) ? [['ooh', 1, undefined, 3]] : at(t, 19.4) ? [['land', 0.8]] : at(t, 19.5) ? [['cheer', 1, undefined, 3]] : []
      return {
        v, gas: t < 23 ? 1 : 0, lean: t > 7 && t < 9 ? 0.6 : 0, side: t > 7 && t < 9 ? 6 : 0, floor: 'road', high: arc(t, 18, 1.4, 4), say, look: { dull: t > 14.2 && t < 16.95 ? 0.75 : 0, rush: t > 17 && t < 23 ? 1 : 0 },
        tells: t < 7 ? 'off' : t < 9 ? 'a drift' : t < 13 ? 'a row of cones plays the tune' : t < 16.95 ? 'inside the giant cone, and stuck in its tip' : t < 18 ? 'plop' : t < 19.5 ? 'over the gap' : t < 24 ? 'last lap: they run out of breath' : 'he stops, and so do they',
      }
    },
  },
  {
    id: 'flips', title: 'Flip Lot', ask: 'Surf guitar. In the air the drums are gone.', sec: 25, ride: 'stunt', look: { style: 'sunset' },
    script(t) {
      const jumps = [[8, 1.7, 7], [12, 2.6, 14], [17.6, 1.2, 4]] as const
      const say: Act['say'] = jumps.some(([a]) => at(t, a)) ? [['trampoline', t < 10 ? 0.4 : 1]] : jumps.some(([a, d]) => at(t, a + d)) ? [['land', 0.9]] : at(t, 13) ? [['flip', 1, 'over', 4]] : at(t, 20) ? [['knock', 1, 'pin']] : t > 20 && t < 20.9 && turnOf(t, 0.1).begins ? [['knock', 0.9, 'pin']] : at(t, 21.7) ? [['knock', 0.6, 'pin']] : at(t, 22.6) || at(t, 23) ? [['paddle', 1, undefined, 3]] : at(t, 23.6) ? [['note', 1, 'paddle:67']] : []
      return { v: t < 1 ? 0 : t < 21 ? Math.min(24, (t - 1) * 6) : 6, gas: t > 1 && t < 21 ? 1 : 0, lean: 0, floor: 'road', high: jumps.reduce((h, [a, d, m]) => h + arc(t, a, d, m), 0), say,
        tells: t < 8 ? 'the red car' : t < 12 ? 'a small one' : t < 17 ? 'a big one' : t < 20 ? 'and down' : t < 22.4 ? 'ten pins, and one that falls late' : 'the jury' }
    },
  },
  {
    id: 'exit', title: 'Last Exit', ask: 'The radio loses the station in every bend, and nobody in this car is ever quiet.', sec: 31, ride: 'family', look: { style: 'storm' },
    script(t, s) {
      const say: Act['say'] = at(t, 0.1) ? [['door', 0.8]] : at(t, 7) ? [['say', 1, 'mom: Left, dear.']] : at(t, 9.2) ? [['say', 1, 'kid: Are we there yet?']] : at(t, 17) ? [['say', 1, 'grandma: That was a nice lamp.']] : at(t, 21.5) ? [['squeak']] : at(t, 22.4) ? [['say', 1, 'kid: AGAIN']] : at(t, 26) ? [['swallow', 1, undefined, 3]] : at(t, 28.4) ? [['snore', 1, undefined, 3]] : []
      if (s.ride.kind === 'car') s.ride.load = { n: 9, high: 3, lean: 0.4, leanV: 0, danger: t > 11 && t < 16 ? 0.95 * Math.sin(((t - 11) / 5) * Math.PI) : 0 }
      return {
        v: t < 1.5 ? 0 : Math.min(20, (t - 1.5) * 3.4), lean: t > 11 && t < 16 ? 0.85 : 0, side: t > 12 && t < 14 ? 3.4 : 0, floor: t > 26 ? 'dirt' : 'road', say, look: { lost: t < 24 ? 0 : t < 27 ? (t - 24) / 3 : 1 },
        tells: t < 1.5 ? 'all in' : t < 11 ? 'the tune, as easy listening' : t < 16 ? 'a bend: another station, the tyres, and the straps on the roof' : t < 24 ? 'straight on' : 'the storm comes nearer, and eats the radio',
      }
    },
  },
  {
    id: 'things', title: 'Things one runs into', ask: 'Each three times: a nudge, a bump, at full speed. Which of them sounds like another one?', sec: THING_IDS.length * 0.85 + 3, ride: 'wheel', look: { band: 'none' },
    script(t) {
      const { i } = turnOf(t, 0.85)
      if (i >= THING_IDS.length) return { v: 3, lean: 0, floor: 'cloth', say: t < THING_IDS.length * 0.85 + 1.4 && turnOf(t, 0.035).begins ? [['knock', 0.5 + 0.5 * Math.abs(Math.sin(t * 91)), 'box']] : [], tells: 'and a wall of forty boxes' }
      const u = t - i * 0.85
      return { v: 3, lean: 0, floor: 'cloth', say: at(u, 0.02) ? [['bump', 0.15, THING_IDS[i]]] : at(u, 0.22) ? [['bump', 0.5, THING_IDS[i]]] : at(u, 0.42) ? [['bump', 1, THING_IDS[i]]] : [], tells: THING_IDS[i] }
    },
  },
  {
    id: 'voices', title: 'Who lives there', ask: 'Who would you like to meet?', sec: CREATURES.length * 1.45 + 3, ride: 'wheel', look: { band: 'none' },
    script(t) {
      const { i, begins } = turnOf(t, 1.45)
      const who = CREATURES[Math.min(i, CREATURES.length - 1)]
      return { v: 0, lean: 0, floor: 'grass', say: begins && i < CREATURES.length ? [['sound', 1, who[0], 3]] : [], tells: who[1] }
    },
  },
  {
    id: 'once', title: 'Heard once, and remembered', ask: 'The little ones: the arrow, the button, the basket, the hats.', sec: SPECIAL_IDS.length * 0.72 + 1, ride: 'wheel', look: { band: 'none' },
    script(t, s) {
      const { i, begins } = turnOf(t, 0.72)
      if (i >= SPECIAL_IDS.length) return { v: 0, lean: 0, floor: 'grass', tells: '' }
      if (SPECIAL_IDS[i] === 'plop') {
        // Three hats, one on the other.
        const u = t - i * 0.72
        if ([0, 0.2, 0.4].some((x) => at(u, x + 0.01))) return { v: 0, lean: 0, floor: 'grass', say: [['hat', 1, (s.hats = [...s.hats, 'cone']).at(-1), 1]], tells: 'three hats' }
        return { v: 0, lean: 0, floor: 'grass', tells: 'three hats' }
      }
      return { v: 0, lean: 0, floor: 'grass', say: begins ? [['sound', 1, SPECIAL_IDS[i], 3]] : [], tells: SPECIAL_IDS[i] }
    },
  },
]
