// The sound toggle the HUD and the pause screen share. The audio engine holds the state (useMuted from '../audio').
import { initAudio, isMuted, setMuted, sfx } from '../audio'

export function toggleMute(): void {
  initAudio()
  setMuted(!isMuted())
  sfx('click')
}
