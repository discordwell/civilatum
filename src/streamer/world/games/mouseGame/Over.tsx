import type { Shot, State, World } from '../../types'
import '../../places/plate/opening.css'
import { goalOf, nextGreen } from './goal'
import { GAP } from './plan'
import type { Rules } from './rules'

/** The key he has not found yet, under him; and from the second round on a pointer, for what lies out of sight. */
export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const p = shot.see([s.ride.at[0], s.ride.at[1] - 0.2, s.ride.at[2]])
  if (r.won) return null
  if (r.began && r.kind !== 'delete') return <Pointer r={r} s={s} shot={shot} />
  if (!p) return null
  const x = s.ride.at[0]
  const free = s.ride.kind === 'wheel' && !s.held && !s.fall
  const keys = !r.began ? ['W'] : !free ? [] : r.kind === 'delete' && x > 6 && x < GAP.from && (!r.used.jump || r.missed) ? ['Space'] : []
  if (!keys.length) return null
  return <div className="plate-keys" data-hold={keys[0] === 'Space' || undefined} style={{ left: p.x, top: `min(${p.y}px, 100% - var(--floor, 0px) - 2.8em)` }}>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</div>
}

const KEYS: Record<string, string | undefined> = { copy: 'Ctrl+C', paste: 'Ctrl+V' }

const CSS = `
.mg-pointer { position: absolute; left: 50%; top: 4%; width: clamp(34px, 7cqw, 74px); transform: translateX(-50%); pointer-events: none }
.mg-pointer svg { display: block; width: 100%; aspect-ratio: 1; overflow: visible; filter: drop-shadow(2px 4px 0 rgb(0 0 0 / 0.28)) }
.mg-pointer span { position: absolute; left: 108%; top: 52%; padding: 0.28em 0.5em 0.34em; font: 600 clamp(12px, 1.7cqw, 18px) / 1 Tahoma, Verdana, system-ui, sans-serif; color: #111;
  background: #ffffdc; border: 1px solid #111; white-space: nowrap }
`

/**
 * Where the next green thing is, and what they are to him: he rolled about on an empty white floor, and only the stamp at the end said "0 of 5 green things" (a newcomer,
 * 2026-12-29). It is a mouse's own arrow, with the little yellow note such an arrow has.
 */
function Pointer({ r, s, shot }: { r: Rules; s: State; shot: Shot }) {
  const to = s.auto ? null : nextGreen(r, s)
  // He has caught one, and the big arrow makes two of it.
  const did = r.kind === 'paste' ? KEYS[[...s.moments].reverse().find((m) => m.kind === 'tk' && s.tick - m.tick < 75)?.what ?? ''] : undefined
  if (!to || (to.far < 11 && !did)) return null
  const [fx, fz] = [shot.aim[0] - shot.at[0], shot.aim[2] - shot.at[2]]
  const turn = (Math.atan2(to.z * fx - to.x * fz, to.x * fx + to.z * fz) * 180) / Math.PI
  const { have, need } = goalOf(r)
  return <div className="mg-pointer">
    <style>{CSS}</style>
    <svg viewBox="-12 -12 24 24" aria-hidden>
      {/* The arrow's own axis leans 23.5 degrees to the left. */}
      <g transform={`rotate(${turn + 23.5}) translate(-4.2 -9.8)`} strokeLinejoin="miter">
        <path d="M0 0V17L3.9 13.300L6.500 19.600L9.300 18.400L6.700 12.300H12Z" fill="#fff" stroke="#111" strokeWidth="1.5" />
      </g>
    </svg>
    <span>{did ?? (need > 1 ? `green thing ${Math.min(need, have + 1)} of ${need}` : 'the green thing')}</span>
  </div>
}
