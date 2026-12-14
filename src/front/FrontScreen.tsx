// (user, 2026-12-14) "Both games will stay under the same screen but the screen is going to say 'Legends of Vibe
// Coding' and you're going to choose between Civilatum and ... Streamer Mode, which is what we're going to call it."
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { gameHref } from './pick'
import type { GameId } from './pick'
import './FrontScreen.css'

const CARDS: readonly { id: GameId; name: string; pitch: string; who: string }[] = [
  {
    id: 'civilatum',
    name: 'Civilatum',
    who: 'You are a government CIO.',
    pitch: 'Your bureau is being hacked. On the other laptop, your agents are building your dream 4X. Ship it before Congress catches you slacking.',
  },
  {
    id: 'streamer',
    name: 'Streamer Mode',
    who: 'You are xQc, live.',
    pitch: 'Vibe code a Roblox game in front of chat. They only have so much interest. Talk, spin, shoot, prompt, and do not let them get bored.',
  },
]

export function FrontScreen() {
  return (
    <main className="front">
      <h1 className="front-title">Legends of Vibe Coding</h1>
      <p className="front-sub">Two true-ish stories. Pick one.</p>
      <nav className="front-games" aria-label="Games">
        {CARDS.map((c) => (
          <a key={c.id} className={`front-card front-card-${c.id}`} href={gameHref(c.id)}>
            <b className="front-card-name">{c.name}</b>
            <span className="front-card-who">{c.who}</span>
            <span className="front-card-pitch">{c.pitch}</span>
            <span className="front-card-go">Play</span>
          </a>
        ))}
      </nav>
      <p className="front-foot">Parody. Everything in both games is fiction.</p>
    </main>
  )
}

export function boot(root: HTMLElement): void {
  document.title = 'Legends of Vibe Coding'
  createRoot(root).render(
    <StrictMode>
      <FrontScreen />
    </StrictMode>,
  )
}
