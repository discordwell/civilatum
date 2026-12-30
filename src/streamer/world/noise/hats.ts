import { mtof } from '../../../ui/audio/synth'
import type { Heard } from './moments'
import { note } from './players'
import { sound } from './sounds'

// Some hats have something to say. With closed eyes one hears what he carries on his head.

type Says = (n: number) => Heard[]
const one = (id: string, gain: number, rate = 1, after = 0): Heard[] => [{ w: sound(id)!, kind: 'knock', gain, rate, after }]
const cuckoo = (m: number, after: number): Heard => { const n = note('pipes', m); return { w: n.w, kind: 'knock', gain: 0.8, rate: n.rate, after } }
/** By hat, and by what happens: `n` counts the turns of the wheel. */
const HATS: Record<string, Partial<Record<string, Says>>> = {
  // On every eighth turn, a third down, and on the beat.
  cuckoo: { thunk: (n) => (n % 8 ? [] : [cuckoo(79, 0), cuckoo(76, 0.2)]) },
  duck: { squeak: () => one('quack', 0.8, 1.1, 0.16) },
  anvil: { thunk: () => one('pot', 0.22, 0.62), land: () => one('pot', 0.7, 0.55) },
  storm: { land: () => one('thunder', 0.3, 1.6, 0.05), wobble: () => one('thunder', 0.3, 1.9, 0.1) },
  // The water boils when it gets exciting.
  teapot: { wobble: () => [{ w: note('whistle', 96).w, kind: 'mouth', gain: 0.35, rate: (mtof(96) / mtof(84)) * 0.9, slide: 300, after: 0.1 }] },
  jack: { land: () => one('spring', 0.45, 1.5, 0.12), fall: () => one('spring', 0.7, 1.3, 0.1) },
  party: { save: () => [{ w: note('kazoo', 72).w, kind: 'mouth', gain: 0.8, rate: note('kazoo', 72).rate, slide: 500, after: 0.3 }] },
  fish: { land: () => one('water', 0.35, 1.5), wobble: () => one('drip', 1, 0.8) },
  ten: { save: () => one('paddle', 1, 1, 0.25) },
  light: { thunk: (n) => (n % 6 ? [] : one('tk', 0.6, 0.7)) },
  tinier: { squeak: () => one('hello', 0.5, 1.9, 0.14) },
}
export function hatsOn(what: string, hats: readonly string[], n: number): Heard[] {
  if (!hats.length) return []
  return [...new Set(hats)].flatMap((h) => HATS[h]?.[what]?.(n) ?? []).slice(0, 3)
}
