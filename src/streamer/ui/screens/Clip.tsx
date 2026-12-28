// The clip of the day, where the stream was, playing over and over: a big win as the machine drew it, else a slow move
// over the still picture of the game its moment came from.
import { useState } from 'react'
import { BIG_WIN_SEC } from '../../gacha/bigwin'
import { BigWinShow } from '../../gacha/BigWinShow'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { useGrid } from '../desk/grid'
import { stillOf } from '../desk/stills'
import { underFace } from '../desk/stream'

/** One time round. */
export const CLIP_SEC = BIG_WIN_SEC

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const GAMES: Partial<Record<PaneId, readonly string[]>> = {
  gacha: ['epic', 'rare', 'common', 'near miss', 'broke', 'legendary', 'jackpot'],
  deadwatch: ['multikill', 'headshot', 'death'],
  roblox: [
    'tier', 'tierUp', 'firstLook', 'fire', 'slop', 'itsBack', 'gag', 'filed', 'falseReport', 'trick', 'crash', 'goal', 'nearMiss', 'emptyBaseplate',
    'fall', 'save', 'thunk',
  ],
}

/** The game a moment came from, else the one that was on longest. */
function gameOf(s: GameState, kind: string): PaneId {
  const games = Object.keys(GAMES) as ('gacha' | 'deadwatch' | 'roblox')[]
  const sec = s.audience.today.shareSec
  return games.find((g) => GAMES[g]!.includes(kind)) ?? games.sort((a, b) => sec[b] - sec[a])[0]!
}

export function ClipPicture({ s }: { s: GameState }) {
  const g = useGrid()
  const [from] = useState(() => (typeof performance === 'undefined' ? 0 : performance.now()))
  const clip = s.audience.today.clip
  const win = s.gacha.bigWin
  if (clip && win && clip.kind === win.slot) {
    const cover = underFace(s, { pane: 'gacha', form: 'whole', x: 0, y: 0, w: g.sw, h: g.sh }, g)
    return (
      <div className="sm-clip win">
        <BigWinShow
          win={{ ...win, at: 0 }}
          now={() => ((performance.now() - from) / 1000) % CLIP_SEC}
          cover={cover}
          from={() => ({ x: g.sw / 2, y: g.sh * 0.8 })}
          still={reduced()}
          onSlam={() => {}}
        />
      </div>
    )
  }
  const pic = stillOf(gameOf(s, clip?.kind ?? ''), s)
  return <div className={`sm-clip${clip ? '' : ' none'}`}>{pic && <img src={pic} alt="" />}</div>
}
