import type { Out } from '../../../ui/audio/synth'
import { FLOOR_IDS, thunkOn } from './floors'
import { knock, THING_IDS } from './knocks'
import { mixer } from './mixer'
import { creature, CREATURES, talk } from './cast'
import { sound, SPECIAL_IDS } from './sounds'
import { rolling } from './rolling'
import { chord, note, PLAYER_IDS, skin, SKIN_IDS, thin, type PlayerId } from './players'
import { PARTS } from './tune'
import { MOOD_IDS, squeak, word, WORD_IDS } from './words'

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
const PLAY: Partial<Record<PlayerId, string>> = {
  pipe: 'a fairground organ', bell: 'a glockenspiel', box: 'a music box', banjo: 'a banjo', harmonica: 'a harmonica', pan: 'a steel drum', surf: 'a surf rock electric guitar', tuba: 'a tuba', trumpet: 'a trumpet', kazoo: 'a kazoo',
  vibes: 'a vibraphone', strings: 'a string section', bass: 'an upright bass', low: 'an electric bass guitar', whistle: 'a person whistling',
}
const BEAST: Record<string, string> = {
  tub: 'a duck quacking under water', shoe: 'a duck quacking quickly', trolley: 'a duck quacking', cabinet: 'a duck quacking', tiny: 'a small duck quacking', quack: 'a duck quacking', mother: 'a duck quacking', peep: 'a chick peeping', moo: 'a cow mooing',
  sigh: 'a cow sighing', bark: 'a dog barking', gull: 'a seagull', coo: 'a pigeon cooing', yoohoo: 'an old woman calling yoo-hoo', ooh: 'a crowd saying ooh', cheer: 'a crowd cheering', aah: 'a crowd saying aah', snore: 'somebody snoring', swallow: 'a gulp',
  thunder: 'thunder', cough: 'somebody coughing', bird: 'hollow plastic', clack: 'a click',
}
const SPECIAL: Record<string, string> = {
  tonk: 'a huge metal bell', crump: 'a ball of paper crumpling', beep: 'a supermarket checkout beep', tk: 'a mouse click', tock: 'a clock ticking', plop: 'a bubble popping', balloon: 'a squeaking balloon', cork: 'a cork popping', paddle: 'a wooden clack',
  boing: 'a cartoon spring boing', bang: 'a cannon', plink: 'a string snapping', bite: 'a bite and chewing', hiss: 'steam hissing', whoosh: 'a whoosh', flap: 'wings flapping', flush: 'a toilet flushing', drip: 'a water drop', tape: 'sticky tape', coin: 'a spinning coin',
  crack: 'a laser', save: 'a chime', leap: 'a cartoon jump', hop: 'a cartoon jump', wedding: 'church bells',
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
  ...PLAYER_IDS.map((k): Take => ({ name: `player ${k}`, hint: PLAY[k], sec: 5, draw(o) {
    const mx = mixer(o)
    const down = { tuba: 40, bass: 40, low: 36, drone: 36, surf: 24, trumpet: 12, cracked: 12, tired: 12, banjo: 12, harmonica: 12, kazoo: 12, strings: 12 }[k as string] ?? 0
    for (let b = 0; b < 2; b++) PARTS.A[b].line.forEach((m, i) => { if (m !== null) { const n = note(k, m - down); mx.play(n.w, 0.02 + (b * 8 + i) * 0.23, { kind: 'band', rate: n.rate }) } })
  } })),
  { name: 'player radio', hint: 'an old radio', sec: 5, draw(o) {
    const mx = mixer(o)
    for (let b = 0; b < 2; b++) {
      mx.play(thin(chord('strings', PARTS.A[b].chord, 1.5)), 0.02 + b * 1.84, { kind: 'band' })
      PARTS.A[b].line.forEach((m, i) => { if (m !== null) { const n = note('vibes', m); mx.play(thin(n.w), 0.02 + (b * 8 + i) * 0.23, { kind: 'band', rate: n.rate }) } })
    }
  } },
  { name: 'player drums', sec: 8, draw(o) {
    const mx = mixer(o)
    SKIN_IDS.forEach((k, i) => mx.play(skin(k), 0.02 + i * 0.45, { kind: 'band' }))
    return SKIN_IDS.join(' ')
  } },
  ...CREATURES.map((k): Take => ({ name: `beast ${k}`, hint: BEAST[k], sec: 5, draw(o) { mixer(o).play(creature(k), 0.02, { kind: 'mouth' }) } })),
  ...SPECIAL_IDS.map((k): Take => ({ name: `special ${k}`, hint: SPECIAL[k], sec: 4, draw(o) { mixer(o).play(sound(k)!, 0.02) } })),
  ...([['mom', 'Left, dear. No. The other left.'], ['kid', 'Are we there yet?'], ['grandma', 'That was a nice lamp.'], ['news', 'Sunny, all week, with a chance of'], ['kid', 'I NEED TO GO!'], ['ducks', 'Who parked this here?']] as const).map(([w, l]): Take => ({
    name: `talk ${w} ${l}`, hint: 'someone speaking', sec: 5, draw(o) { mixer(o).play(talk(w, l), 0.02, { kind: 'mouth' }) } })),
]
