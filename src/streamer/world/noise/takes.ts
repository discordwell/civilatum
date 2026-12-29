import type { Out } from '../../../ui/audio/synth'
import { FLOOR_IDS, thunkOn } from './floors'
import { knock, THING_IDS } from './knocks'
import { mixer } from './mixer'
import { rolling } from './rolling'
import { MOOD_IDS, squeak, word, WORD_IDS } from './mouth'

interface Take { name: string; hint?: string; sec: number; draw(o: Out): string | void }
const HINT: Record<string, string> = {
  plate: 'a humming plastic wheel', grass: 'walking through grass', dirt: 'a wheel on gravel', sand: 'sand', mud: 'squelching mud', road: 'a tyre on asphalt', stone: 'a cart on cobblestones',
  wood: 'a wheel on wooden planks', metal: 'rattling metal', card: 'a cardboard box', paper: 'crumpling paper', cloth: 'cloth rustling', rubber: 'squeaky rubber', ice: 'ice skating', glass: 'clinking glass',
}
const THING: Record<string, string> = {
  cone: 'a plastic cone falling over', pin: 'bowling pins', box: 'a cardboard box falling', barrel: 'a metal barrel', tyre: 'a bouncing rubber tyre', sign: 'a wobbling sheet of metal', glass: 'breaking glass',
  duck: 'a squeaky rubber duck', door: 'a car door closing', brick: 'toy bricks', ball: 'a bouncing ball', can: 'a tin can', plank: 'a knock on wood', case: 'a suitcase dropped', pot: 'a cooking pot', fence: 'a stick on a fence',
  sack: 'a sack of straw', spring: 'a cartoon spring', wire: 'a laser', bell: 'a bicycle bell', stone: 'a stone', water: 'a splash of water',
}
const WORD: Record<string, string> = {
  beep: 'a person saying beep beep', eerk: 'screeching tyres', skrrt: 'a person saying skrrt', tadaa: 'a person singing ta-daa', bonk: 'a person saying bonk', crash: 'a person making a crash noise', boing: 'a person saying boing',
  whee: 'a child shouting whee', oof: 'a person grunting', ow: 'a person shouting ow', yay: 'a child cheering', phew: 'a person sighing', gasp: 'a person gasping', brr: 'a person making a motor noise with the lips',
  raspberry: 'a raspberry fart noise', aaah: 'a person screaming', lala: 'a person singing', uhoh: 'a person saying uh-oh', heave: 'a person straining', splash: 'a person saying splash', hm: 'a person humming',
}
export const takes: Take[] = [
  ...FLOOR_IDS.map((f): Take => ({ name: `floor ${f}`, hint: HINT[f], sec: 5, draw(o) {
    const mx = mixer(o)
    const r = rolling(mx)
    for (let i = 0; i < 280; i++) {
      const t = i / 60
      r.on(f, t < 1.5 ? t * 5.3 : t < 3.5 ? 8 : 8 + (t - 3.5) * 8, 1, 0, t + 0.02)
    }
    r.end(4.7)
  } })),
  ...FLOOR_IDS.map((f): Take => ({ name: `thunk ${f}`, sec: 1.2, draw(o) {
    mixer(o).play(thunkOn(f, 1), 0.02, { kind: 'ground' })
  } })),
  ...THING_IDS.map((k): Take => ({ name: `knock ${k}`, hint: THING[k], sec: 4, draw(o) {
    const mx = mixer(o)
    for (const [i, h] of [0.1, 0.5, 1].entries()) mx.play(knock(k, h, i), 0.02 + i * 1.2)
  } })),
  ...WORD_IDS.map((k): Take => ({ name: `word ${k}`, hint: WORD[k], sec: 2, draw(o) {
    mixer(o).play(word(k), 0.02, { kind: 'mouth' })
  } })),
  ...MOOD_IDS.map((k): Take => ({ name: `squeak ${k}`, hint: 'a mouse squeaking', sec: 1.4, draw(o) {
    mixer(o).play(squeak(k), 0.02, { kind: 'mouth' })
  } })),
]
