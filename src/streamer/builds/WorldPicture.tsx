// The open world's picture and what a game lays over it, loaded with the engine and not before.
import { useRef } from 'react'
import { eyeOf } from '../world/ride'
import { carCam, carEye } from '../world/ride/careye'
import type { Eye, Look, State, World } from '../world/types'
import { WorldView } from '../world/view'
import type { Loaded } from './worldGame'

export default function WorldPicture({ g, frame, look, press }: {
  g: Loaded
  frame: (now: number) => State
  look: Look
  /** Something over the picture was pressed: the key that does the same. Left out, nothing lies over it. */
  press?: (key: string) => void
}) {
  const { w, game } = g
  const { Over } = game
  const cam = useRef(carCam())
  const eye = (world: World, s: State, wide: number): Eye => {
    const own = s.ride.kind === 'car' ? carEye(world, s, cam.current, look) : eyeOf(world, s, wide)
    return game.eye?.(s.game, s, world, own) ?? own
  }
  const lookNow = (s: State): Look => ({ ...look, ...game.look?.(s.game, s, w) })
  return (
    <WorldView world={w} frame={frame} eye={eye} look={lookNow} more={(sink, s, shot) => game.draw?.(s.game, sink, s, w, shot)}>
      {press && Over ? (s, shot) => <Over r={s.game} s={s} w={w} shot={shot} press={press} /> : undefined}
    </WorldView>
  )
}
