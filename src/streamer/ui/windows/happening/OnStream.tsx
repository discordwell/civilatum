// What the day has of its own, as viewers see it: over whatever is on the stream, under your face.
import { happeningOn } from '../../../sim/systems/happening'
import type { GameState } from '../../../sim/types'
import { Parade } from './Parade'
import './happening.css'

export function OnStream({ s }: { s: GameState }) {
  const scene = happeningOn(s)
  if (!scene) return null
  return <Parade scene={scene} paused={s.clock.paused} />
}
