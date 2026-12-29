// What the day has of its own, as viewers see it: over whatever is on the stream, under your face.
import { isRaider } from '../../../content/happenings'
import { shownOn } from '../../../sim/systems/desk'
import { happeningOn, isAside } from '../../../sim/systems/happening'
import type { GameState } from '../../../sim/types'
import { ClipPhone } from './ClipPhone'
import { DoorCam } from './DoorCam'
import { Meeting } from './Meeting'
import { Parade } from './Parade'
import { Restart } from './Restart'
import './happening.css'

export function OnStream({ s }: { s: GameState }) {
  const scene = happeningOn(s)
  // The show waits. Whoever has walked in goes on walking.
  if (scene && !isRaider(scene.kind) && isAside(s)) return null
  switch (scene?.kind) {
    case undefined:
      return null
    case 'restart':
      return <Restart s={s} scene={scene!} />
    case 'door':
      return <DoorCam s={s} scene={scene!} />
    case 'clip':
      return <ClipPhone s={s} scene={scene!} />
    case 'meeting':
      return <Meeting s={s} scene={scene!} />
    default:
      return <Parade scene={scene!} paused={s.clock.paused} up={shownOn(s.desk).some((p) => p === 'deadwatch' || p === 'gacha')} />
  }
}
