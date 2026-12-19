// The top bar's two readouts of the build (look.md 9): the Fast chip beside the money, and the project meter. Fast
// mode is one switch for every terminal (harness.md 9); the chip shows it and flips it. The meter names VIBESLOP's
// current build, marks the tiers on its bar, and in the playtest stage counts the stamps that publishing needs.
import { FEATURE_IDS, TIERS } from '../../builds'
import { AGENTS } from '../../sim/systems/agents'
import { TOTAL_POINTS, publishable } from '../../sim/systems/build'
import type { GameState } from '../../sim/types'
import { PACE_TEXT } from '../../content/screens'
import { fmtInt } from '../format'
import { Icon } from '../icons'
import { PROJECT } from '../panes'
import { act } from '../store'
import { liveForecast } from '../bench/opening'
import { paceSentence, paceShort } from '../bench/pace'
import { newBuild } from '../windows/roblox/events'
import './project.css'

export function FastChip({ s }: { s: GameState }) {
  const on = s.agents.fast
  const burn = s.agents.burn.perSec
  return (
    <button
      className={`sm-fast${on ? ' on' : ''}`}
      data-cell="fast"
      onClick={() => act({ type: 'agents/fast', on: !on })}
      aria-pressed={on}
      title={`${on ? 'Fast mode' : 'Regular mode'}: click to switch. Fast is ${AGENTS.fastSpeed}x the speed and ${
        AGENTS.fastCost
      }x the money a second.${burn > 0.5 ? ` The agents burn $${Math.round(burn)} a second.` : ''}`}
    >
      <Icon name="bolt" size={10} />
      Fast
    </button>
  )
}

/** The next tier's build and the points it needs, or null at the last. */
function next(s: GameState): { title: string; points: number } | null {
  const t = TIERS[s.build.tier + 1]
  return t ? { title: t.title, points: t.points } : null
}

/** "246 points to CAR GAME (1)": day 1's line under the meter. */
export const nextLine = (title: string, left: number): string =>
  PACE_TEXT.next.replace('{left}', fmtInt(Math.max(1, Math.ceil(left)))).replace('{build}', title)

export function ProjectMeter({ s }: { s: GameState }) {
  const b = s.build
  const p = Math.max(0, Math.min(1, b.points / TOTAL_POINTS))
  const n = next(s)
  const stamped = FEATURE_IDS.filter((f) => b.features[f].stamped).length
  const ready = publishable(s)
  const late = stamped > 0 || b.tier >= 5
  // A new build lights the meter for a few seconds, wherever the Roblox window is (verify-project-w2-r1).
  const fresh = newBuild(s)
  const title = `${TIERS[b.tier]!.title}: ${fmtInt(b.points)} of ${fmtInt(TOTAL_POINTS)} points. ${
    n ? `Next: ${n.title} at ${fmtInt(n.points)}.` : 'Every build reached.'
  } ${stamped} of ${FEATURE_IDS.length} features have a clean playtest.`
  // The pace while live (play-w3f): the bench's forecast, its day beside the meter and its sentence in the tooltip,
  // with today's changes to the desk counted from the first second (verify-teach-w3g-r2).
  const f = liveForecast(s)
  const pace = f && !f.built ? f : null
  // Day 1 has no forecast live (pace.ts): its line says how far the next build is, which only counts down.
  const first = !pace && !b.yesterday && n && s.clock.phase === 'live' ? n : null
  return (
    <span
      key={fresh ? `new-${fresh.tier}` : 'meter'}
      className={`sm-bar-cell sm-build${ready ? ' ready' : ''}${fresh ? ' news' : ''}${pace || first ? ' paced' : ''}`}
      data-cell="build"
      title={pace ? `${title} ${paceSentence(s, pace)}` : title}
    >
      {/* (user, 2026-12-14) "VIBESLOP is a good name" */}
      <span className="sm-bar-label">{PROJECT}</span>
      {/* In the playtest stage the stamps are what is left to do, so they take the build name's place (it stays in
          the Roblox window's title and this meter's tooltip). */}
      {ready ? (
        <span className="sm-bar-stage">Ship it</span>
      ) : late ? (
        <span className="sm-bar-stage sm-stamps">{`✓${stamped}/${FEATURE_IDS.length}`}</span>
      ) : (
        <span className="sm-bar-stage">{TIERS[b.tier]!.title}</span>
      )}
      <span className="sm-build-bar">
        <i style={{ width: `${p * 100}%` }} />
        {TIERS.slice(1, -1).map((t) => (
          <b key={t.tier} className={b.points >= t.points ? 'passed' : ''} style={{ left: `${(100 * t.points) / TOTAL_POINTS}%` }} />
        ))}
      </span>
      <span className="sm-bar-num">{Math.floor(p * 100)}%</span>
      {pace && (
        <span className={`sm-bar-pace ${pace.word ?? 'none'}`} data-pace={pace.word ?? 'none'}>
          {paceShort(pace)}
        </span>
      )}
      {first && (
        <span className="sm-bar-pace next" data-pace="next">
          {nextLine(first.title, first.points - b.points)}
        </span>
      )}
    </span>
  )
}
