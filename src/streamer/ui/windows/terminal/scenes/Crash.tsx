// The crash that has a terminal for fifteen seconds (sim agents Scene).
import type { Crash as Words } from '../../../../content/coding'
import './scenes.css'

/** `sec`: seconds since it went down, 0..15, about twenty new values a second; it stands still while the game is paused. */
export function Crash({ words, sec }: { words: Words; sec: number }) {
  return (
    <div className="tmx-crash" role="alert">
      <h1>{words.head}</h1>
      {words.lines.slice(0, Math.floor(sec / 2)).map((l) => (
        <p key={l}>{l}</p>
      ))}
      <code>{words.code}</code>
    </div>
  )
}
