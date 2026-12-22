// What an ending earned (user, 2026-12-22: "Maybe there's even an achievement for it."), the way games say it: a card
// that slides up in the corner. The browser keeps it (save.ts), and the title shows it from then on.
import type { Achievement } from '../../sim/types'
import './Achievement.css'

export function AchievementCard({ earned, isNew }: { earned: Achievement; isNew: boolean }) {
  return (
    <aside className="sc-ach" role="status">
      <Trophy />
      <span>
        <small>{isNew ? 'Achievement unlocked' : 'Achievement'}</small>
        <b>{earned.title}</b>
        <em>{earned.text}</em>
      </span>
    </aside>
  )
}

/** On the title: the names alone. */
export function Trophies({ earned }: { earned: readonly Achievement[] }) {
  if (earned.length === 0) return null
  return (
    <ul className="sc-trophies" aria-label="Achievements">
      {earned.map((a) => (
        <li key={a.id} title={a.text}>
          <Trophy />
          {a.title}
        </li>
      ))}
    </ul>
  )
}

function Trophy() {
  return (
    <svg className="sc-trophy" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 3h10v2h3.5c0 4-1.6 6.3-4.3 6.9A5.4 5.4 0 0 1 13.2 14v3H16v3.5H8V17h2.8v-3a5.4 5.4 0 0 1-3-2.1C5.1 11.3 3.5 9 3.5 5H7Zm0 4H5.7c.2 1.3.7 2.2 1.5 2.7A9 9 0 0 1 7 7Zm10 0c0 1-.1 1.9-.2 2.7.8-.5 1.3-1.4 1.5-2.7Z" />
    </svg>
  )
}
