import { memo } from 'react'
import type { CHANNELS } from '../content/login'
import bigTony from './strips/bigTony.webp'
import chum from './strips/chum.webp'
import code from './strips/code.webp'
import gary from './strips/gary.webp'
import lagsalot from './strips/lagsalot.webp'
import slots from './strips/slots.webp'
import telly from './strips/telly.webp'

export type Feed = keyof typeof CHANNELS

/** Eight pictures of each, taken from the game: what each of them does is in strips/scenes.ts. */
const strips: Record<Feed, string> = { gary, lagsalot, chum, slots, bigTony, code, telly }
const LAST = 7
const step = (t: number, from: number, to: number) => Math.min(to, from + Math.max(0, Math.floor(t * 9)))

/** Which of the eight now: most go round and round, and three have to be on time for what is said over them (AllPlaying.tsx). */
function pictureOf(feed: Feed, at: number, turn: number): number {
  const goes = Math.floor(at * 10)
  switch (feed) {
    case 'lagsalot': // at the top, on his way down, and down
      return turn < .76 ? goes % 3 : turn < 1.2 ? step(turn - .76, 3, 5) : turn < 1.6 ? 6 : LAST
    case 'code': // the box comes with the answer
      return goes % 4 + (turn > .7 ? 4 : 0)
    case 'bigTony': // step one, step two
      return turn >= 0 ? step(turn - .66, 0, LAST) : step(at % 3.4, 0, LAST)
    default:
      return goes % (LAST + 1)
  }
}

export const MiniGame = memo(function MiniGame({ feed, at, turn }: { feed: Feed; at: number; turn: number }) {
  return <div className="ln-game" style={{
    backgroundImage: `url(${strips[feed]})`, backgroundPositionX: `${pictureOf(feed, at, turn) / LAST * 100}%`,
  }}/>
})
