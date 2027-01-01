import { add, env, hiss, pass, pluck, push, ring, shape, TAU } from '../dsp'
import type { Wave } from '../dsp'
import { boxed, breath, shaken, tones } from '../instruments'
import { say } from '../mouth'

// What people have up there to play on in the evening: whatever one can carry up on one's back, or grows there. ../players.ts keeps their notes and says how loud they are.

type Dice = () => number
const peak = (f: number, at: number, wide: number): number => Math.exp(-(((f - at) / wide) ** 2))

/** Strings of steel over a flat box that lies on a table, two to each note and never quite the same, and a ring with a thorn on the thumb. */
export const zither = (hz: number, dice: Dice): Wave => {
  const one = (cents: number, at: number): Wave => pluck(hz * 2 ** (cents / 1200), 2.1, dice, { t: 2.4 + 90 / hz, at, hard: 0.8, dull: 0.24, sharp: 5 })
  const w = add(one(-1.6, 0.1), one(2.1, 0.13), 0.0015, 0.7)
  const box = boxed(pass(w, 'high', 110), [[142, 0.09, 0.016], [296, 0.08, 0.016], [531, 0.06, 0.012], [942, 0.035, 0.009]], 1)
  return shape(add(box, shape(pass(hiss(0.02, dice), 'band', 3400, 0.9), (t) => Math.exp(-t * 300)), 0, 0.12), env(0.0008, 1.35, 0.7))
}
/** A small box with buttons: three tongues of steel to a note, one a little flat and one a little sharp, so that it trembles; a bellows that begins softly and breathes with whoever holds it. */
export const squeeze = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.35, dice() * 6]
  const reed = (cents: number, off: number, k: number): Wave => tones(sec, hz * 2 ** (cents / 1200), 24, (n, t) => (k * Math.exp(-(((n * hz) / 5200) ** 1.4)) * (n % 2 ? 1 : 0.8)) / n ** 0.72 * (0.72 + 0.28 * Math.min(1, t / 0.11)), (t) => 1.2 * Math.sin(TAU * 0.6 * t + off))
  const w = add(add(reed(-11, wild, 1), reed(1, wild + 1, 0.9)), reed(13, wild + 2, 0.75))
  const box = add(pass(w, 'low', 3600), pass(w, 'band', 1650, 1), 0, 0.45)
  return shape(add(box, breath(sec, 2100, 0.6, dice), 0, 0.018), (t) => env(0.028, 1.12, 0.1)(t) * (0.86 + 0.14 * Math.sin(Math.min(1.57, t * 4))))
}
/** Somebody who learnt it from his uncle. A bow takes hold before there is a tone, and he leans into every long note. */
export const fiddle = (hz: number, dice: Dice): Wave => {
  const [sec, wild, rate] = [1.4, dice() * 6, 5.3 + 0.7 * dice()]
  const body = (f: number): number => 0.16 + 1.5 * peak(f, 285, 45) + 1.3 * peak(f, 465, 60) + 1 * peak(f, 700, 90) + 0.8 * peak(f, 1080, 160) + 1.5 * peak(f, 2500, 520) + 0.9 * peak(f, 3500, 500) + 0.35 * peak(f, 5200, 900)
  // The bow sticks and slips, and a string has all its tones, up to where one hears no more; how loud each is changes as the finger rocks, for the body stands still.
  const w = tones(sec, hz, 34, (k, t) => (body(k * hz * (1 + 0.011 * Math.sin(TAU * rate * t + wild) * Math.min(1, t * 4))) / k ** 0.72) * Math.min(1, t / (0.028 + 0.003 * k)), (t) => -48 * Math.exp(-t * 30) + shaken(t, rate, 22, 0.14, wild) + 5 * Math.sin(TAU * 1.1 * t + wild))
  const bow = add(breath(sec, 3300, 0.5, dice), ring(push(12, dice, 0.95), [[hz, 0.05, 0.4], [hz * 2.02, 0.03, 0.4], [hz * 3.1, 0.02, 0.3]], 0.09), 0, 0.9)
  return shape(add(w, bow, 0, 0.11), (t) => env(0.04, 1.12, 0.14)(t) * (0.74 + 0.26 * Math.sin(Math.min(1.57, t * 3.2))) * (1 + 0.05 * Math.sin(TAU * rate * t + wild + 1)))
}
/** Nothing is sung, and that very loud. Below he has a chest, above only a head, and between the two something breaks; that is what it is for. `size`: 1 a man, 1.16 whoever answers him. */
export const yodel = (hz: number, dice: Dice, size = 1): Wave => {
  const head = hz > 440 * size, wild = 1 + Math.floor(dice() * 90)
  // "Jo" from the chest, "hü" from the head, and into that one he falls from below.
  return head ? say('h:28 u:1230', { pitch: [[0, hz * 0.62], [0.018, hz * 0.64], [0.034, hz * 1.012], [0.09, hz], [1, hz]], size: size * 1.08, tight: 0.25, breath: 0.09, shake: [5.3, 26], seed: wild })
    : say('y:45 O:1210', { pitch: [[0, hz * 0.9], [0.05, hz], [1, hz]], size, tight: 0.72, breath: 0.03, shake: [5.1, 15], seed: wild })
}
export const yodeler = (hz: number, dice: Dice): Wave => yodel(hz, dice, 1.16)
/** Four metres of spruce, hollowed out and bound with bark, and somebody who has all evening. It takes its time to speak, and never says a note that is not in the wood. */
export const alphorn = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [2.6, dice() * 6]
  const w = tones(sec, hz, 16, (k, t) => {
    const blow = Math.min(1, t / 0.11) * (0.78 + 0.22 * Math.sin(Math.min(3.1, (t * 3.1) / sec))), f = k * hz
    return (Math.exp(-((f / (430 + 760 * blow)) ** 1.5)) * (0.7 + 0.9 * peak(f, 560, 190))) / k ** 0.3
  }, (t) => -75 * Math.exp(-t * 22) + shaken(t, 3.4, 4, 0.5, wild))
  return shape(add(w, breath(sec, 620, 0.7, dice), 0, 0.02), env(0.09, 1.95, 0.5))
}
