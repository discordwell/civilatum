// The Fleet Dashboard (mods.agentVisibility 3): every agent in one strip under the menu bar, visible from every
// home tab, the full-screen feed included. Clicking an agent focuses it and brings the terminals back.
import type { Agent, GameState } from '../../../sim/types'
import { cx, fmtTimer } from '../../kit'
import { openTab, tap } from './hands'
import { momentumScale, needsYou, statusView } from './model'

function shortState(a: Agent): string {
  switch (a.status) {
    case 'working':
      return a.course ? 'off course' : fmtTimer(a.runLeft)
    case 'idle':
      return 'waiting'
    case 'blocked':
      return 'y/n?'
    case 'deciding':
      return 'decide'
    case 'drifting':
      return a.drift > 0 ? `drift ${Math.round(a.drift * 100)}%` : 'on its own'
    case 'limited':
      return 'limit'
    case 'offline':
      return 'offline'
  }
}

export function FleetStrip({ s }: { s: GameState }) {
  const agents = s.agents.list
  const needy = agents.filter(needsYou).length
  const scale = momentumScale(s)
  return (
    <nav className="fs" aria-label="Fleet dashboard">
      <span className="fs-label">
        fleet
        <b className={cx(needy > 0 && 'is-needy')}>{needy > 0 ? `${needy} need you` : 'all busy'}</b>
      </span>
      {agents.map((a) => {
        const v = statusView(a)
        const m = a.momentum < 0 ? 0 : Math.min(1, a.momentum / scale)
        return (
          <button
            key={a.id}
            type="button"
            className={cx('fs-a', `k-dev k-tone-${v.tone}`, s.player.focusAgentId === a.id && 'is-focus', v.pulse && 'is-pulse')}
            title={`${a.name}: ${v.label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (s.player.focusAgentId !== a.id) tap({ type: 'player/focusAgent', agentId: a.id })
              if (s.player.homeTab === 'feed') openTab('feed', 'agents')
            }}
          >
            <i className="fs-dot" />
            <span className="fs-txt">
              <span className="fs-name">{a.name}</span>
              <span className="fs-st">{shortState(a)}</span>
            </span>
            <i className="fs-mom" style={{ ['--v' as string]: m }} />
          </button>
        )
      })}
    </nav>
  )
}
