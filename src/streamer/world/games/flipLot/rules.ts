import type { Game } from '../../types'
import { drawHim, drawInside } from './barrel'
import { bot } from './bot'
import { begin, keep, keys, press, step } from './evening'
import { showing } from './bugs'
import { eye } from './eyes'
import { drawLetters } from './letters'
import { drawBelt, drawMark } from './mark'
import { map, mapOf } from './map'
import { hushed, LINGER } from './lead'
import { longOf, type Evening } from './state'
import { drawSplash, light } from './sun'

// All of the game but what lies over its picture: so it runs in Node too.

export const rules: Game<Evening> = {
  id: 'flipLot', title: 'Flip Lot', map, maps: mapOf, ride: 'stunt', style: 'sunset',
  begin: (s, w, level, kept) => begin(s, w, level, kept),
  keep,
  input: keys,
  step: (r, s, w, key) => step(r, s, w, key),
  holds: (r) => r.paused || r.phase === 'title',
  key: (r, key, s) => press(r, key, s),
  bot,
  goal: (r) => ({ have: 1 + Number(r.total >= r.target) + Number(r.seen), need: 3, done: r.phase === 'won', unit: 'ducks happy' }),
  linger: LINGER,
  eye,
  look: (r) => light(r, longOf(r.round) / 60),
  hear: (r, s) => ({ band: 'surf', hush: hushed(r, s) }),
  draw(r, sink, s, w, shot) {
    drawLetters(r.letters, sink, r.level, s, shot.at)
    drawMark(sink, s, w)
    drawBelt(sink, r, s)
    drawInside(sink, w, s, shot)
    drawSplash(sink, r, shot.at)
  },
  hero: (_r, sink, s, w, shot) => drawHim(sink, w, s, shot),
  showing,
}
