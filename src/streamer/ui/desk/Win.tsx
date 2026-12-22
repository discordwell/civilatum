// One window's chrome (look.md section 4): a 32 px title bar (icon, title or tabs, key cap, the On-air pill with its
// freshness ring, a terminal's +, minimize), the body from the registry, and whole-cell resize handles round its edge. Where it sits
// and every gesture on it are the desk's; this only draws and reports pointer-downs.
import { memo, useMemo } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { AGENTS } from '../../sim/systems/agents'
import { kindOf, windowOf } from '../../sim/systems/desk'
import type { DeskWindow, PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { Icon } from '../icons'
import { KeyCap } from '../KeyCap'
import { freshness, iconOf, paneTitle } from '../panes'
import { act, getState } from '../store'
import { BodyBoundary } from '../windows/BodyBoundary'
import { bodyFor } from '../windows/registry'
import type { Edges } from './geometry'
import { SayRow } from './SayRow'
import { TitleRow } from './TitleRow'
import { PaneToasts } from './Toasts'

interface HostProps {
  pane: PaneId
  w: number // the window's cells, as numbers, so a body re-renders only when its size really changes
  h: number
  onAir: boolean
  focused: boolean
}

const BodyHost = memo(function BodyHost({ pane, w, h, onAir, focused }: HostProps) {
  const Body = bodyFor(kindOf(pane))
  const cells = useMemo(() => ({ w, h }), [w, h])
  return (
    <BodyBoundary label={kindOf(pane)}>
      <Body pane={pane} cells={cells} onAir={onAir} focused={focused} />
    </BodyBoundary>
  )
})

const EDGES: { name: string; edges: Edges }[] = [
  { name: 'n', edges: { t: true } },
  { name: 's', edges: { b: true } },
  { name: 'w', edges: { l: true } },
  { name: 'e', edges: { r: true } },
  { name: 'nw', edges: { t: true, l: true } },
  { name: 'ne', edges: { t: true, r: true } },
  { name: 'sw', edges: { b: true, l: true } },
  { name: 'se', edges: { b: true, r: true } },
]

export interface WinHandlers {
  onBarDown(e: ReactPointerEvent, w: DeskWindow, tab: PaneId | null): void
  onEdgeDown(e: ReactPointerEvent, w: DeskWindow, edges: Edges): void
  onBarDouble(w: DeskWindow): void
  onBarMenu(e: ReactMouseEvent, w: DeskWindow): void
  onMinimize(w: DeskWindow): void
  onDown(w: DeskWindow): void
}

export interface WinProps {
  s: GameState
  w: DeskWindow
  box: { x: number; y: number; width: number; height: number }
  z: number
  focused: boolean
  onAirCells: number
  carried: boolean
  resizing: boolean
  lift?: number // px it ends above its cells: on air along the frame's bottom edge, under its tags and the call's strip
  handlers: WinHandlers
}

/** Another terminal: in free cells of the desk, else as a tab of the window whose + was pressed. It takes the keys. */
function openTerminal(from: DeskWindow): void {
  const had = new Set(getState().agents.terminals.map((t) => t.id))
  act({ type: 'agents/open' })
  const t = getState().agents.terminals.find((x) => !had.has(x.id))
  if (!t) return
  const pane: PaneId = `term:${t.id}`
  if (windowOf(getState().desk, pane)?.minimized) act({ type: 'desk/tab', pane, into: from.id })
  act({ type: 'desk/focus', pane })
}

/** A press inside an element marked data-keeps-keys: it acts where it is and takes no keys. */
const keepsKeys = (t: EventTarget): boolean => t instanceof Element && t.closest('[data-keeps-keys]') !== null

export function Win({ s, w, box, z, focused, onAirCells, carried, resizing, lift = 0, handlers: h }: WinProps) {
  const pane = w.active
  const face = pane === 'facecam'
  const onAir = onAirCells > 0
  const fresh = onAir ? freshness(pane, s) : null
  const { title, sub } = paneTitle(pane, s)
  return (
    <div
      className={`sm-win-slot${carried ? ' carried' : ''}${resizing ? ' resizing' : ''}${lift > 0 ? ' lifted' : ''}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height, zIndex: z }}
      data-window={w.id}
      data-pane={pane}
      // A press on a control that answers in place (an ask's reply, data-keeps-keys) leaves the keys where they are, with
      // the game being played (play3: a click on a reply gave chat the keys, and Deadwatch read idle until Alt 3).
      onPointerDownCapture={(e) => keepsKeys(e.target) || h.onDown(w)}
      // The facecam takes no keys: a press on it, its title bar included, leaves the browser's focus where it was, so a
      // game under it keeps the keyboard (verify-screens-w3i-r3: a click on it over Deadwatch's corner took
      // Deadwatch's).
      onMouseDown={face ? (e) => e.preventDefault() : undefined}
    >
      <section
        // A facecam drawn small over a game's play (camFit) keeps its name and key on its bar, and drops the rest.
        className={`sm-win${focused ? ' focus' : ''}${face ? ' cam' : ''}${face && box.width < 200 ? ' small' : ''}${face && box.width < 130 ? ' tiny' : ''}`}
        style={lift > 0 ? { bottom: lift } : undefined}
        data-cols={w.rect.w}
      >
        <header
          className="sm-win-bar"
          onPointerDown={(e) => h.onBarDown(e, w, null)}
          onDoubleClick={() => h.onBarDouble(w)}
          onContextMenu={(e) => h.onBarMenu(e, w)}
        >
          {w.tabs.length > 1 ? (
            <span className="sm-tabs" role="tablist" data-tab-zone>
              {w.tabs.map((p) => (
                <button
                  key={p}
                  role="tab"
                  aria-selected={p === pane}
                  className={`sm-tab${p === pane ? ' on' : ''}`}
                  title={paneTitle(p, s).title}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    h.onBarDown(e, w, p)
                  }}
                >
                  <Icon name={iconOf(p)} size={14} />
                  {p === pane && <span className="sm-tab-name">{paneTitle(p, s).title}</span>}
                </button>
              ))}
            </span>
          ) : (
            <>
              <Icon className="sm-win-icon" name={iconOf(pane)} />
              <span className="sm-win-title" data-tab-zone>
                {title}
                {sub && <small>{sub}</small>}
              </span>
            </>
          )}
          <KeyCap pane={pane} />
          <span className="sm-win-gap" />
          {onAir && (
            <span
              className={`sm-air${fresh === null ? '' : ' ring'}`}
              style={fresh === null ? undefined : { ['--f' as string]: fresh.toFixed(3) }}
            >
              On air
            </span>
          )}
          {kindOf(pane) === 'terminal' && s.agents.terminals.length < AGENTS.maxTerminals && (
            <button
              className="sm-win-btn"
              aria-label="Another terminal"
              title="Another terminal"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => openTerminal(w)}
            >
              <Icon name="plus" size={12} />
            </button>
          )}
          <button
            className="sm-win-btn"
            aria-label="Minimize"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => h.onMinimize(w)}
          >
            <Icon name="min" size={12} />
          </button>
        </header>
        {pane === 'chat' && <TitleRow />}
        {pane === 'chat' && <PaneToasts s={s} pane="chat" />}
        {pane === 'inbox' && <PaneToasts s={s} pane="inbox" />}
        <div className="sm-win-body">
          <BodyHost pane={pane} w={w.rect.w} h={w.rect.h} onAir={onAir} focused={focused} />
        </div>
        {pane === 'chat' && <SayRow focused={focused} />}
      </section>
      {EDGES.map(({ name, edges }) => (
        <span key={name} className={`sm-edge ${name}`} onPointerDown={(e) => h.onEdgeDown(e, w, edges)} />
      ))}
    </div>
  )
}
