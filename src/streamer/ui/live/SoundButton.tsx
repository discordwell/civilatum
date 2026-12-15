// The one mute, in the top bar beside the senses: a click or Alt+Shift+M (ui/keys.ts) silences everything, the side
// games included, and the choice is remembered (ui/audio/engine.ts).
import { toggleMute, useMuted } from '../audio/engine'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
export const MUTE_KEY_CAP = MAC ? '⌥⇧M' : 'Alt Shift M'

export function SoundButton() {
  const muted = useMuted()
  return (
    <button
      className={`sm-sound${muted ? ' off' : ''}`}
      onClick={toggleMute}
      aria-pressed={muted}
      aria-label={muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'}
      title={`${muted ? 'Sound off' : 'Sound on'} (${MUTE_KEY_CAP})`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5Z" fill="currentColor" />
        {muted ? (
          <path d="m10.5 6 3.5 4m0-4-3.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        ) : (
          <path
            d="M10.4 5.6a3.4 3.4 0 0 1 0 4.8M12.3 3.8a6 6 0 0 1 0 8.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  )
}
