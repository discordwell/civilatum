// ONESHOT: the little guy blows the smoke off his gun, for fifteen seconds (sim agents Scene).
import './scenes.css'

/** `sec`: seconds since it began, 0..15, about twenty new values a second; it stands still while the game is paused. */
export function OneShot({ sec }: { sec: number }) {
  return (
    <div className="tmx-oneshot" role="status">
      <h1>ONESHOT</h1>
      {Math.floor(sec)}
    </div>
  )
}
