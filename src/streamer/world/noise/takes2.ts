import type { Out } from '../../../ui/audio/synth'
import type { PlaceId } from '../types'
import { FLOOR_IDS } from './floors'
import { at, floors, scene } from './scenes'

interface Take { name: string; hint?: string; sec: number; draw(o: Out): string | void }
const v = (t: { voices: number }) => `most ${t.voices} voices`
export const takes: Take[] = [
  { name: 'ride all floors', sec: 36, hint: 'a fairground organ', draw: (o) => v(scene(o, 'wheel', floors(FLOOR_IDS, 2), { band: 'none' })) },
  { name: 'organ alone', sec: 60, hint: 'a fairground organ', draw: (o) => v(scene(o, 'wheel', (t) => (t < 58 ? { v: 8, lean: 0, floor: 'road' } : null))) },
  ...(['plate', 'trail', 'rally', 'coast', 'flips', 'exit'] as PlaceId[]).map((id): Take => ({
    name: `organ near ${id}`, sec: 42, draw: (o) => v(scene(o, 'wheel', (t) => (t < 40 ? { v: t < 1 ? 8 : 8, lean: 0, floor: 'road', near: { id, far: 0 } } : null))) })),
  { name: 'organ slow to fast', sec: 30, draw: (o) => v(scene(o, 'wheel', (t) => (t < 28 ? { v: 1 + t * 0.62, lean: 0, floor: 'grass' } : null))) },
  { name: 'lean save fall', sec: 14, draw: (o) => v(scene(o, 'wheel', (t) => t < 12 ? { v: 7, floor: 'wood', lean: t < 2 ? 0 : t < 5 ? (t - 2) / 3 : t < 6.5 ? 0 : t < 9 ? (t - 6.5) / 2.3 : 0, say: at(t, 4) ? [['wobble', 1]] : at(t, 5) ? [['save', 0.9, undefined, 3]] : at(t, 7.5) ? [['wobble', 1]] : at(t, 9) ? [['fall', 0.8, 'tip', 2]] : at(t, 9.7) ? [['land', 0.5, 'him']] : [] } : null)) },
  ...(['march', 'surf', 'radio'] as const).map((band): Take => ({ name: `band ${band}`, sec: 45, hint: { march: 'a marching band', surf: 'surf rock', radio: 'an old radio playing easy listening' }[band],
    draw: (o) => v(scene(o, ({ march: 'racer', surf: 'stunt', radio: 'family' } as const)[band], (t) => t < 43 ? { v: band === 'march' ? Math.min(26, t * 1.5) : 0, lean: band === 'radio' && t > 20 && t < 25 ? 0.8 : 0, floor: 'road', gas: 0, high: band === 'surf' && t > 24 && t < 26 ? 12 * (1 - (t - 25) ** 2) + 0.01 : 0 } : null, { band })) })),
  { name: 'band beeps', sec: 32, hint: 'an old computer game', draw: (o) => v(scene(o, 'wagon', (t) => (t < 30 ? { v: Math.min(8, t * 2), lean: 0, floor: 'dirt', say: at(t, 12) ? [['moo']] : at(t, 18) ? [['knock', 1, 'cone']] : at(t, 24) ? [['splash']] : [] } : null), { style: '1985' })) },
  { name: 'car card', sec: 40, hint: 'a person making car noises with the mouth', draw: (o) => v(scene(o, 'card', (t) => t < 38 ? {
    v: t < 1 ? 0 : t < 14 ? Math.min(17.5, (t - 1) * 5) : t < 18 ? 0 : t < 20 ? 8 : t < 30 ? 15 : 0, floor: 'card', lean: 0, side: t > 21 && t < 21.6 ? 7 : 0,
    say: at(t, 11) ? [['bump', 1]] : t > 24 && t < 24.5 ? [['knock', 0.8, 'card']] : at(t, 27) ? [['squeak']] : at(t, 32) ? [['place']] : [] } : null, { style: 'card' })) },
  ...(['racer', 'stunt', 'family', 'wagon'] as const).map((m): Take => ({ name: `car ${m}`, sec: 24, hint: { racer: 'a small racing car engine', stunt: 'a V8 engine revving', family: 'an old car engine', wagon: 'a horse and cart' }[m],
    draw: (o) => v(scene(o, m, (t) => t < 22 ? { v: t < 2 ? 0 : t < 12 ? Math.min({ racer: 30, stunt: 28, family: 24, wagon: 11 }[m], (t - 2) * ({ racer: 5, stunt: 6, family: 4, wagon: 3 }[m])) : t < 17 ? 18 : 0, gas: t < 2 ? 0 : t < 17 ? 1 : 0, lean: 0, side: t > 13 && t < 16 ? 6 : 0, floor: m === 'wagon' ? 'dirt' : 'road', high: t > 9 && t < 10.2 && m !== 'wagon' ? 3 : 0,
      say: at(t, 20) ? [['squeak']] : [] } : null, { band: 'none' })) })),
]
