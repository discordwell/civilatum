import { add, env, hiss, pass, pluck, push, ring, shape, TAU } from '../dsp'
import type { Wave } from '../dsp'
import { boxed, breath, shaken, tones } from '../instruments'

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
  const body = (f: number): number => 0.35 + 1.5 * peak(f, 285, 60) + 1.2 * peak(f, 470, 90) + 0.9 * peak(f, 720, 140) + 1.1 * peak(f, 1150, 260) + 1.6 * peak(f, 2550, 700) + 0.3 * peak(f, 4200, 900)
  const w = tones(sec, hz, 30, (k, t) => (body(k * hz) / k ** 0.95) * Math.min(1, t / (0.03 + 0.004 * k)) * Math.exp(-(((k * hz) / 6800) ** 2)), (t) => -42 * Math.exp(-t * 34) + shaken(t, rate, 15, 0.17, wild))
  const bow = add(breath(sec, 2700, 0.7, dice), ring(push(9, dice, 0.9), [[hz, 0.05, 0.4], [hz * 2.02, 0.03, 0.4]], 0.08), 0, 0.5)
  return shape(add(w, bow, 0, 0.05), (t) => env(0.045, 1.1, 0.16)(t) * (0.78 + 0.22 * Math.sin(Math.min(1.57, t * 3.2))))
}
/** Nothing is sung, and that very loud. Below he has a chest, above only a head, and between the two something breaks; that is what it is for. `size`: 1 a man, 1.16 whoever answers him. */
export const yodel = (hz: number, dice: Dice, size = 1): Wave => {
  const [sec, wild, head] = [1.3, dice() * 6, hz > 440 * size]
  // "Jo" from the chest, "hü" from the head: the mouth opens on its way into the note.
  const [f1, f2, f3] = head ? [Math.max(hz, 420 * size), 1250 * size, 2750 * size] : [610 * size, 1010 * size, 2650 * size]
  const w = tones(sec, hz, head ? 9 : 22, (k, t) => {
    const f = k * hz, open = Math.min(1, t / 0.075), second = f2 + (2150 * size - f2) * (1 - open) ** 1.4
    const mouth = 0.09 + 1.5 * peak(f, f1 * (0.72 + 0.28 * open), 130 * size) + 0.9 * peak(f, second, 170 * size) + 0.55 * peak(f, f3, 260 * size) + 0.3 * peak(f, 3500 * size, 300)
    return (mouth * Math.min(1, t / 0.02)) / k ** (head ? 1.45 : 0.62)
  }, (t) => (head ? -640 * Math.exp(-((t / 0.021) ** 2)) : -130 * Math.exp(-t * 40)) + shaken(t, 5.2, head ? 24 : 14, 0.22, wild))
  return shape(add(w, breath(sec, f2 * 1.3, 0.8, dice), 0, head ? 0.02 : 0.012), (t) => env(0.018, 1.06, 0.14)(t) * (head ? 0.75 + 0.25 * Math.min(1, t / 0.12) : 1))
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
