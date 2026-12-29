// The open world's picture and what a game lays over it, loaded with the engine and not before.
import { useState } from 'react'
import { eyeOf } from '../world/ride'
import type { Look, State } from '../world/types'
import { WorldView } from '../world/view'
import type { Loaded } from './worldGame'

export default function WorldPicture({ g, now, frame, look, press }: {
  g: Loaded
  /** The state of the last frame: its light and style are told by it. */
  now: State
  frame: (now: number) => State
  look: Look
  /** Something over the picture was pressed: the key that does the same. Left out, nothing lies over it. */
  press?: (key: string) => void
}) {
  const { w, game } = g
  const { Over } = game
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  return (
    <WorldView
      world={w}
      frame={frame}
      eye={(_, s, shape) => eyeOf(w, s, shape, calm, game.eye && ((own) => game.eye!(s.game, s, w, own)))}
      look={{ ...look, ...game.look?.(now.game, now, w) }}
      more={game.draw && ((sink, s, shot) => game.draw!(s.game, sink, s, w, shot))}
      him={game.hero && ((sink, s, shot) => game.hero!(s.game, sink, s, w, shot))}
    >
      {press && Over ? (s, shot) => <Over r={s.game} s={s} w={w} shot={shot} press={press} /> : undefined}
    </WorldView>
  )
}
