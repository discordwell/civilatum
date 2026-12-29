// The desk: the wall, the stream, the work row under it and chat beside it, and every mouse gesture on them. A tile is
// dragged into the stream (its left, its right, all of it), a thing on the stream to its other side, out of it, or onto a
// tile, which takes its place. A drag is the screen's own and never reaches the sim: only where it lands does, as desk
// actions, and what it would do is drawn from the same rules run on a copy. It never refuses.
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react'
import { termOf } from '../../sim/systems/agents'
import { CUTS, isGamePane, shownOn } from '../../sim/systems/desk'
import { applyDeskAction } from '../../sim/systems/desk/layout'
import type { DeskAction, DeskState, PaneId, Zone } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { cue } from '../audio/engine'
import { paneTitle } from '../panes'
import { act, getState } from '../store'
import { FaceOut } from '../windows/facecam/FaceOut'
import { Envelope } from '../windows/inbox/Envelope'
import { openWaiting } from '../windows/inbox/open'
import { Passes, jobName } from '../windows/terminal/parts'
import { ChatColumn } from './ChatColumn'
import { grid, useGrid } from './grid'
import { Row } from './Row'
import type { Lift } from './Row'
import { stillOf } from './stills'
import { Stream } from './StreamView'
import { peopleWide, slotsOf } from './stream'
import { Wall } from './Wall'

interface Point {
  x: number
  y: number
}

interface Drag {
  pane: PaneId
  start: Point
  at: Point
  live: boolean // it has moved: until then letting go is a click
}

/** Pointer travel before a press becomes a drag. */
const MOVE_PX = 5
/** The outer parts of the stream that mean a side of it; the middle means all of it. */
const SIDE = 0.34

/** A pointer that has not moved for this long is not pointing at anything. */
const RESTS_MS = 2500

/**
 * While the pointer moves the desk says so (data-pointer): what comes with it goes again when it rests. Regression (money.md):
 * a pointer left on a terminal's card by a click covered its seconds for two stream days.
 */
function usePointerMoves(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    let timer = 0
    const rests = (): void => void ref.current?.removeAttribute('data-pointer')
    const moves = (): void => {
      ref.current?.setAttribute('data-pointer', '')
      window.clearTimeout(timer)
      timer = window.setTimeout(rests, RESTS_MS)
    }
    window.addEventListener('pointermove', moves)
    return () => {
      window.removeEventListener('pointermove', moves)
      window.clearTimeout(timer)
    }
  }, [ref])
}

/** Give a pane the keys, as a click on it does. The mail opens on the newest that waits. */
export function take(pane: PaneId): void {
  act({ type: isGamePane(pane) ? 'desk/show' : 'desk/focus', pane })
  if (pane === 'inbox') openWaiting(getState()).forEach(act)
}

/** The stream's part under a point of the desk. */
function zoneAt(p: Point): Zone | null {
  const g = grid()
  const x = (p.x - g.x) / g.sw
  const y = (p.y - g.bar) / g.sh
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  return x < SIDE ? 'left' : x > 1 - SIDE ? 'right' : 'fill'
}

/** The tile of the work row under the pointer, the one being carried aside. */
function tileAt(e: PointerEvent, not: PaneId): PaneId | null {
  for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
    const pane = el.closest<HTMLElement>('[data-row]')?.dataset.row as PaneId | undefined
    if (pane && pane !== not) return pane
  }
  return null
}

/** What letting go there does. */
function landing(d: DeskState, pane: PaneId, zone: Zone | null, tile: PaneId | null): DeskAction | null {
  const shown = shownOn(d)
  const on = shown.includes(pane)
  if (zone) return on && shown.length === 1 && zone === 'fill' ? null : { type: 'desk/air', pane, zone }
  if (!on) return null
  // Onto a tile: it takes the place of what was carried.
  if (tile) return { type: 'desk/air', pane: tile, zone: shown.length === 1 ? 'fill' : shown[0] === pane ? 'left' : 'right' }
  return { type: 'desk/air', pane, zone: 'off' }
}

/** Where everything on the stream would be after `a`. */
function after(s: GameState, a: DeskAction): ReturnType<typeof slotsOf> {
  const g = grid()
  const desk = structuredClone(s.desk)
  applyDeskAction(desk, a)
  return slotsOf(desk, g.sw - peopleWide(s, g), g.sh)
}

interface Props {
  s: GameState
  bar: ReactNode
  alt?: boolean
  under?: ReactNode // in the work row's place, on day 1
  over?: ReactNode // over the stream, on day 1
}

export function Desk({ s, bar, alt = false, under, over }: Props) {
  useGrid()
  const ref = useRef<HTMLDivElement>(null)
  usePointerMoves(ref)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [tile, setTile] = useState<PaneId | null>(null)
  const dragRef = useRef(drag)
  dragRef.current = drag

  const here = (e: { clientX: number; clientY: number }): Point => {
    const b = ref.current?.getBoundingClientRect()
    const k = grid().scale
    return b ? { x: (e.clientX - b.left) / k, y: (e.clientY - b.top) / k } : { x: 0, y: 0 }
  }

  const lift: Lift = (e, pane) => {
    if (e.button !== 0 || (e.target instanceof Element && e.target.closest('button'))) return
    e.preventDefault()
    const at = here(e)
    setDrag({ pane, start: at, at, live: false })
  }

  // While a drag is on, the whole page follows the pointer; letting go sends the landing to the sim.
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    const move = (e: PointerEvent): void => {
      const at = here(e)
      const g = dragRef.current
      setTile(g ? tileAt(e, g.pane) : null)
      setDrag((d) => d && { ...d, at, live: d.live || Math.hypot(at.x - d.start.x, at.y - d.start.y) >= MOVE_PX })
    }
    const up = (e: PointerEvent): void => {
      const g = dragRef.current
      setDrag(null)
      setTile(null)
      if (!g || e.type === 'pointercancel') return
      const s = getState()
      if (!g.live) {
        if (g.pane !== 'facecam' && s.desk.focus !== g.pane) take(g.pane)
        return
      }
      const a = landing(s.desk, g.pane, zoneAt(here(e)), tileAt(e, g.pane))
      if (!a) return
      act(a)
      // What was put on the stream by hand has the keys.
      if (a.type === 'desk/air' && a.zone !== 'off' && a.pane !== 'facecam') act({ type: 'desk/focus', pane: a.pane })
      cue('snap')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [dragging])

  // The seam between two on the stream snaps to a third, a half and two thirds.
  const seam = (e: ReactPointerEvent): void => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const move = (ev: PointerEvent): void => {
      const g = grid()
      const s = getState()
      const share = (here(ev).x - g.x) / (g.sw - peopleWide(s, g))
      const want = CUTS.reduce((a, b) => (Math.abs(b - share) < Math.abs(a - share) ? b : a), CUTS[0] as number)
      const [left] = s.desk.air
      if (left && want !== s.desk.cut) act({ type: 'desk/cut', pane: left, by: want > s.desk.cut ? 1 : -1 })
    }
    const up = (): void => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const carried = drag?.live ? drag : null
  const lands = carried ? landing(s.desk, carried.pane, zoneAt(carried.at), tile) : null
  return (
    <div ref={ref} className={`sm-desk${alt ? ' alt' : ''}${carried ? ' dragging' : ''}`} data-carried={carried?.pane}>
      <Wall s={s} />
      {bar}
      <Stream s={s} alt={alt} onLift={lift} onSeam={seam} />
      {over}
      {under ?? <Row s={s} onLift={lift} />}
      <ChatColumn s={s} />
      {carried && (
        <>
          {lands && (
            <div className="sm-lands" aria-hidden="true">
              {after(s, lands).map((x) => (
                <i key={x.pane} className={x.pane === (tile ?? carried.pane) ? 'it' : ''} style={{ left: x.x, width: x.w }}>
                  <b>{nameOf(s, x.pane)}</b>
                </i>
              ))}
            </div>
          )}
          <Carried s={s} drag={carried} />
        </>
      )}
    </div>
  )
}

const termIn = (s: GameState, pane: PaneId) => (pane.startsWith('term:') ? termOf(s, Number(pane.slice(5))) : undefined)

function nameOf(s: GameState, pane: PaneId): string {
  const t = termIn(s, pane)
  return t ? jobName(s, t) : paneTitle(pane, s).title
}

/** What the pointer carries: your face itself, a still picture, the mail as an envelope, or a terminal by its job. */
function Carried({ s, drag: { pane, at } }: { s: GameState; drag: Drag }) {
  const style = { left: at.x, top: at.y }
  if (pane === 'facecam')
    return (
      <div className="sm-carried-you" style={style}>
        <FaceOut s={s} />
      </div>
    )
  const pic = stillOf(pane, s)
  const t = termIn(s, pane)
  return (
    <div className={`sm-carried${pane === 'inbox' ? ' mail' : ''}`} style={style}>
      {pane === 'inbox' ? <Envelope s={s} square /> : pic && <img src={pic} alt="" />}
      <b>{nameOf(s, pane)}</b>
      {t && <Passes t={t} />}
    </div>
  )
}
