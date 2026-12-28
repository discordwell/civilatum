// What the build tells the player in a private toast: the window that has come, and what it turns down. One subscription,
// made when this module loads, as the terminals' is. A new version has the stream (ui/desk/NewBuild.tsx) and a playtest's
// end its own picture (Stamps.tsx).
import { onAir } from '../../../sim/systems/desk'
import type { GameEvent, GameState } from '../../../sim/types'
import { PROJECT } from '../../panes'
import { onEvents } from '../../store'
import { toast } from '../../toasts'

export function onBuildEvent(ev: GameEvent, s: GameState): void {
  if (ev.type === 'build/window' && s.clock.phase === 'live' && !onAir(s.desk).panes.roblox)
    toast({ title: 'The Roblox window is here', detail: `${PROJECT}'s Baseplate. Alt+8 puts it on stream.` })
  if (ev.type === 'build/refused') toast({ title: ev.why, tone: 'wait' })
}

let installed = false

export function installBuildEvents(): void {
  if (installed) return
  installed = true
  onEvents(onBuildEvent)
}
