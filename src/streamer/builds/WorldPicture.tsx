// The open world's picture and what a game lays over it, loaded with the engine and not before.
import { useEffect, useState } from 'react'
import type { Out } from '../../ui/audio/synth'
import { eyeOf } from '../world/ride'
import type { Look, State } from '../world/types'
import { WorldView } from '../world/view'
import { setAim } from './aim'
import type { Loaded } from './worldGame'

export default function WorldPicture({ g, indoors, frame, look, press, sound, talking, drawn }: {
  g: Loaded
  /** The game begins in a cellar: nobody waits for the mountains then. */
  indoors?: () => boolean
  frame: (now: number) => State
  look: Look
  /** Something over the picture was pressed: the key that does the same. Left out, nothing lies over it. */
  press?: (key: string) => void
  /** Where it is heard; null while nobody is to hear it. */
  sound?: () => Out | null
  talking?: boolean
  drawn?: (canvas: HTMLCanvasElement) => void
}) {
  const { w, game } = g
  const { Over } = game
  useEffect(() => () => setAim(null), [])
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  return (
    <WorldView
      world={w}
      indoors={indoors}
      frame={frame}
      eye={(_, s, shape) => eyeOf(w, s, shape, calm, game.eye && ((own) => game.eye!(s.game, s, w, own, shape)))}
      // With nothing over the picture a mirror has no frame either.
      look={(s, wide) => ({ ...look, ...game.look?.(s.game, s, w, wide), ...(press ? null : { inset: null }) })}
      more={(sink, s, shot) => {
        const to = press && game.aims?.(s.game, s)
        if (press) setAim(to ? shot.see(to) : null)
        game.draw?.(s.game, sink, s, w, shot)
      }}
      him={game.hero && ((sink, s, shot) => game.hero!(s.game, sink, s, w, shot))}
      sound={sound}
      talking={talking}
      drawn={drawn}
      hear={game.hear && ((s) => game.hear!(s.game, s, w))}
    >
      {press && Over ? (s, shot, seen) => <Over r={s.game} s={s} w={w} shot={shot} look={seen} press={press} /> : undefined}
    </WorldView>
  )
}
