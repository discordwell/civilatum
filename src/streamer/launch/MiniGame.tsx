import { memo } from 'react'
import bigTony from './strips/bigTony.webp'
import chum from './strips/chum.webp'
import code from './strips/code.webp'
import gary from './strips/gary.webp'
import lagsalot from './strips/lagsalot.webp'
import slots from './strips/slots.webp'
import telly from './strips/telly.webp'
import { FRAMES, pictureOf, type Feed } from './strips/reel'

export type { Feed }

/** So many pictures of each, taken from the game: what each of them does is in strips/scenes.ts. */
const strips: Record<Feed, string> = { gary, lagsalot, chum, slots, bigTony, code, telly }

export const MiniGame = memo(function MiniGame({ feed, at, turn, still }: { feed: Feed; at: number; turn: number; still: boolean }) {
  return <div className="ln-game" style={{
    backgroundImage: `url(${strips[feed]})`, backgroundSize: `${FRAMES[feed] * 100}% 100%`, backgroundPositionX: `${pictureOf(feed, at, turn, still) / (FRAMES[feed] - 1) * 100}%`,
  }}/>
})
