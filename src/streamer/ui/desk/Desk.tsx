// The desk: the 12x8 grid of windows under the top bar, the stream frame over it, and every mouse gesture on them
// (look.md sections 3 to 5). Drags are the screen's own state and never reach the sim: only where a window lands
// does, as one desk action. Every drag shows where it will land before the button comes up, drawn from the real
// reducer run on a copy of the game (geometry.preview), so the preview and the landing always agree.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { useStageScale } from '../../../ui/kit/Stage'
import { KINDS, kindOf, onAir, rectPx, windowOf, zoneRect } from '../../sim/systems/desk'
import type { DeskAction, DeskState, DeskWindow, PaneId, Rect, Zone } from '../../sim/systems/desk/types'
import { FRAME_MIN } from '../../sim/systems/desk/tuning'
import type { GameState } from '../../sim/types'
import { cue } from '../audio/engine'
import { Icon } from '../icons'
import { iconOf, paneTitle } from '../panes'
import { act, useGame } from '../store'
import { CallLayer, callInStrip, edgeTagsShown } from '../windows/call/CallLayer'
import { FrameEmpty, FrameOutline } from './Frame'
import { CALL_PX, TAGS_PX, faceBox, frameIsEmpty, inBox, movedFrame, preview, resized, snapAt, tabTarget, zoneAt, zoneBoxes, ZONE_WORDS } from './geometry'
import type { Edges } from './geometry'
import { KeysHint } from './KeysHint'
import { Toasts } from './Toasts'
import { Win } from './Win'
import type { WinHandlers } from './Win'

interface Point {
  x: number
  y: number
}

type Drag =
  // A window carried by its title bar, or one tab of it carried out (`tab`). `live` once it has moved past the
  // threshold: until then letting go is a click.
  // `tabsEnd`: where each title bar's tabs or title end, by window id, measured as the drag starts (tabTarget).
  | {
      kind: 'move'
      win: number
      pane: PaneId
      tab: boolean
      grab: Point
      start: Point
      at: Point
      live: boolean
      tabsEnd: Record<number, number>
    }
  | { kind: 'resize'; win: number; edges: Edges; start: Point; at: Point; rect0: Rect }
  | { kind: 'frame'; mode: 'move' | 'size'; start: Point; at: Point; rect0: Rect }

/** Pointer travel before a press on a title bar becomes a drag; a tab needs more before it tears off (look.md 8). */
const MOVE_PX = 4
const TAB_PX = 12
/**
 * A carried window draws over every window and the frame's zones (z 400), but under the marks that say where it will
 * land (z 450 and up in desk.css): the words sit where the pointer is, so on top they would be hidden.
 */
const CARRIED_Z = 420

const same = (a: Rect, b: Rect): boolean => a.c === b.c && a.r === b.r && a.w === b.w && a.h === b.h
const isFace = (w: DeskWindow): boolean => w.tabs[0] === 'facecam'

/** The smallest a window of these tabs can be: the largest of their kinds' minimums. */
function minOf(tabs: readonly PaneId[]): { w: number; h: number } {
  const mins = tabs.map((p) => KINDS[kindOf(p)].min)
  return { w: Math.max(1, ...mins.map((m) => m.w)), h: Math.max(1, ...mins.map((m) => m.h)) }
}

/**
 * The topmost window whose tab target (the tabs end of its title bar) is under the point, other than `except`; never
 * the facecam's.
 */
function tabUnder(d: DeskState, x: number, y: number, except: number, ends: Record<number, number>): DeskWindow | null {
  let best: DeskWindow | null = null
  for (const w of d.windows) {
    if (w.minimized || w.id === except || isFace(w)) continue
    if (inBox(tabTarget(rectPx(w.rect), ends[w.id] ?? 0), x, y) && (!best || w.z > best.z)) best = w
  }
  return best
}

/** Where each visible window's tabs or title end, from its left edge, in stage pixels. */
function measureTabs(desk: HTMLElement | null, scale: number): Record<number, number> {
  const out: Record<number, number> = {}
  for (const slot of desk?.querySelectorAll<HTMLElement>('[data-window]') ?? []) {
    const zone = slot.querySelector('[data-tab-zone]')
    if (!zone) continue
    out[Number(slot.dataset.window)] = (zone.getBoundingClientRect().right - slot.getBoundingClientRect().left) / scale
  }
  return out
}

/** The desk action letting go would send. */
function actionOf(d: DeskState, g: Drag): DeskAction | null {
  if (g.kind === 'resize') {
    const w = d.windows.find((x) => x.id === g.win)
    if (!w) return null
    const rect = resized(g.rect0, g.edges, g.at.x - g.start.x, g.at.y - g.start.y, minOf(w.tabs))
    return { type: 'desk/resize', window: g.win, rect }
  }
  if (g.kind === 'frame') return { type: 'desk/frame', rect: frameRectOf(g) }
  if (!g.live) return null
  const w = d.windows.find((x) => x.id === g.win)
  if (!w) return null
  const zone = zoneAt(d.frame, g.at.x, g.at.y)
  if (zone) return { type: 'desk/air', pane: g.pane, zone }
  const into = tabUnder(d, g.at.x, g.at.y, g.win, g.tabsEnd)
  // A whole stack never joins another; one pane (a lone window, or a torn-off tab) can.
  const one = g.tab || w.tabs.length === 1
  if (into && one && g.pane !== 'facecam') return { type: 'desk/tab', pane: g.pane, into: into.id }
  // A torn-off tab keeps the size of the stack it left; the sim grows it to its own minimum if it needs more.
  const rect = snapAt(g.at.x - g.grab.x, g.at.y - g.grab.y, w.rect.w, w.rect.h)
  return g.tab ? { type: 'desk/untab', pane: g.pane, rect } : { type: 'desk/place', window: g.win, rect }
}

function frameRectOf(g: Extract<Drag, { kind: 'frame' }>): Rect {
  const dx = g.at.x - g.start.x
  const dy = g.at.y - g.start.y
  return g.mode === 'move' ? movedFrame(g.rect0, dx, dy) : resized(g.rect0, { r: true, b: true }, dx, dy, FRAME_MIN)
}

/** The title of what a drag carries, for the words over the frame and the ghosts. */
const titleOf = (pane: PaneId, s: GameState): string => paneTitle(pane, s).title

export function Desk() {
  const s = useGame()
  const d = s.desk
  const scale = useStageScale()
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [menu, setMenu] = useState<{ win: number; at: Point } | null>(null)
  // The guest's call in the strip along the frame's bottom edge, as tall as CallLayer last drew it (0: not drawn yet).
  const [stripPx, setStripPx] = useState(0)
  const dragRef = useRef(drag)
  dragRef.current = drag

  const toStage = (e: { clientX: number; clientY: number }): Point => {
    const b = ref.current?.getBoundingClientRect()
    return b ? { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale } : { x: 0, y: 0 }
  }

  // While a drag is on, the whole page follows the pointer; letting go sends the landing to the sim.
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    const move = (e: PointerEvent): void => {
      const at = toStage(e)
      setDrag((g) => {
        if (!g) return g
        if (g.kind !== 'move' || g.live) return { ...g, at }
        const far = Math.hypot(at.x - g.start.x, at.y - g.start.y) >= (g.tab ? TAB_PX : MOVE_PX)
        return { ...g, at, live: far }
      })
    }
    const up = (e: PointerEvent): void => {
      const g = dragRef.current
      setDrag(null)
      if (!g) return
      const done = { ...g, at: toStage(e) } as Drag
      if (done.kind === 'move' && !done.live) {
        if (done.tab) act({ type: 'desk/focus', pane: done.pane })
        return
      }
      const action = actionOf(s.desk, done)
      if (!action) return
      // A drop that changes nothing sends nothing.
      if (action.type === 'desk/frame' && same(action.rect, s.desk.frame)) return
      if (action.type === 'desk/place' || action.type === 'desk/resize') {
        const w = s.desk.windows.find((x) => x.id === action.window)
        if (w && same(w.rect, action.rect)) return
      }
      act(action)
      // A window landing on its cells: the tock. A drop that cut the frame or was refused makes its own sound.
      if (action.type !== 'desk/air') cue('snap')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    // One set of listeners for the whole drag: they read the drag through dragRef, and the scale at its start.
  }, [dragging])

  // The right-click menu closes on Escape or a press anywhere else.
  useEffect(() => {
    if (!menu) return
    const key = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      e.preventDefault()
      setMenu(null)
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [menu])

  const handlers: WinHandlers = {
    onDown(w) {
      setMenu(null)
      if (w.active !== d.focus || !isTop(d, w)) act({ type: 'desk/focus', pane: w.active })
    },
    onBarDown(e, w, tab) {
      if (e.button !== 0) return
      e.preventDefault()
      const at = toStage(e)
      const b = rectPx(w.rect)
      const pane = tab ?? w.active
      // A tab of a stack carries only itself; the title bar of a stack carries the whole window.
      const torn = tab !== null && w.tabs.length > 1
      const grab = torn ? { x: 40, y: 16 } : { x: at.x - b.x, y: at.y - b.y }
      const tabsEnd = measureTabs(ref.current, scale)
      setDrag({ kind: 'move', win: w.id, pane, tab: torn, grab, start: at, at, live: false, tabsEnd })
    },
    onEdgeDown(e, w, edges) {
      if (e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      const at = toStage(e)
      setDrag({ kind: 'resize', win: w.id, edges, start: at, at, rect0: { ...w.rect } })
    },
    onBarDouble(w) {
      act({ type: 'desk/air', pane: w.active, zone: same(w.rect, d.frame) ? 'off' : 'fill' })
    },
    onBarMenu(e: ReactMouseEvent, w) {
      e.preventDefault()
      setMenu({ win: w.id, at: toStage(e) })
    },
    onMinimize(w) {
      act({ type: 'desk/minimize', window: w.id })
    },
  }

  const frameDown = (mode: 'move' | 'size') => (e: ReactPointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const at = toStage(e)
    setDrag({ kind: 'frame', mode, start: at, at, rect0: { ...d.frame } })
  }

  const action = drag ? actionOf(d, drag) : null
  const actionKey = action ? JSON.stringify(action) : ''
  const deskKey = JSON.stringify(d)
  // The preview runs the reducer on a copy of the game: only again when the drop or the desk changes. A resize or a
  // frame drag moves nothing but itself, so it needs none.
  const moves = action !== null && action.type !== 'desk/frame' && action.type !== 'desk/resize'
  const pv = useMemo(() => (moves ? preview(s, action) : null), [actionKey, deskKey])

  const air = onAir(d)
  const visible = d.windows.filter((w) => !w.minimized)
  const order = [...visible].sort((a, b) => a.z - b.z)
  const zOf = (w: DeskWindow): number => (isFace(w) ? 20 + order.length : 10 + order.indexOf(w))

  // A preset moves several windows at once: they glide 220 ms instead of 140, so the player sees what went where.
  const prev = useRef(new Map<number, string>())
  const was = (w: DeskWindow): string | undefined => prev.current.get(w.id)
  const moved = visible.filter((w) => was(w) !== undefined && was(w) !== JSON.stringify(w.rect)).length
  useEffect(() => {
    prev.current = new Map(visible.map((w) => [w.id, JSON.stringify(w.rect)]))
  })

  const carried = drag?.kind === 'move' && drag.live ? drag : null
  const resizing = drag?.kind === 'resize' ? drag : null
  const boxOf = (w: DeskWindow): { x: number; y: number; width: number; height: number } => {
    if (carried && !carried.tab && carried.win === w.id) {
      const b = rectPx(w.rect)
      return { ...b, x: carried.at.x - carried.grab.x, y: carried.at.y - carried.grab.y }
    }
    if (resizing && resizing.win === w.id && action?.type === 'desk/resize') return rectPx(action.rect)
    return (isFace(w) && faceBox(d)) || rectPx(w.rect)
  }

  // While tags sit on the frame's bottom edge, and the guest's call in a strip above them, the windows on air along
  // that edge end above them both, so neither lies over a footer, a prompt or a terminal's log.
  const live = s.clock.phase === 'live'
  const tagsPx = live && edgeTagsShown(s) ? TAGS_PX : 0
  const callPx = live && callInStrip(s) ? Math.max(stripPx, CALL_PX.strip) + 16 : 0
  const liftOf = (w: DeskWindow): number =>
    w.rect.r + w.rect.h === d.frame.r + d.frame.h && (air.panes[w.active] ?? 0) > 0 ? tagsPx + callPx : 0
  const frameShown = drag?.kind === 'frame' ? frameRectOf(drag) : d.frame
  const menuWin = menu ? d.windows.find((w) => w.id === menu.win) : undefined

  return (
    <div
      ref={ref}
      className={`sm-desk${carried ? ' dragging' : ''}${moved >= 3 ? ' layout' : ''}${drag ? ' busy' : ''}`}
      onPointerDown={() => setMenu(null)}
    >
      {frameIsEmpty(air) && <FrameEmpty s={s} />}
      {visible.map((w) => (
        <Win
          key={w.id}
          s={s}
          w={w}
          box={boxOf(w)}
          z={carried && !carried.tab && carried.win === w.id ? CARRIED_Z : zOf(w)}
          focused={w.active === d.focus && !isFace(w)}
          onAirCells={air.panes[w.active] ?? 0}
          carried={carried !== null && !carried.tab && carried.win === w.id}
          resizing={resizing?.win === w.id}
          lift={liftOf(w)}
          handlers={handlers}
        />
      ))}
      {carried && action && <MoveOverlay s={s} d={d} drag={carried} action={action} pv={pv} />}
      <FrameOutline
        s={s}
        frame={frameShown}
        dragging={drag?.kind === 'frame'}
        onTagDown={frameDown('move')}
        onGripDown={frameDown('size')}
      />
      <KeysHint s={s} />
      <CallLayer s={s} onStrip={setStripPx} />
      <Toasts s={s} />
      {menu && menuWin && <WindowMenu at={menu.at} w={menuWin} onClose={() => setMenu(null)} />}
    </div>
  )
}

/** Is `w` the topmost visible window? A click on one that is not raises it. */
const isTop = (d: DeskState, w: DeskWindow): boolean =>
  d.windows.every((o) => o === w || o.minimized || isFace(o) || o.z < w.z)

/** Windows that a landing would move, outlined where they would go. */
interface GhostsProps {
  s: GameState
  before: DeskState
  after: DeskState
  except: number | null
}

function Ghosts({ s, before, after, except }: GhostsProps) {
  const out = []
  for (const w of after.windows) {
    if (w.minimized || w.id === except) continue
    const was = before.windows.find((o) => o.id === w.id)
    if (was && !was.minimized && same(was.rect, w.rect)) continue
    const b = rectPx(w.rect)
    out.push(
      <div key={w.id} className="sm-ghost swap" style={{ left: b.x, top: b.y, width: b.width, height: b.height }}>
        <span className="gl">{titleOf(w.active, s)}</span>
      </div>,
    )
  }
  return <>{out}</>
}

/** While a window is carried: the grid, the frame's zones and the landing, or the ghost where it will land. */
interface MoveOverlayProps {
  s: GameState
  d: DeskState
  drag: Extract<Drag, { kind: 'move' }>
  action: DeskAction
  pv: ReturnType<typeof preview> | null
}

function MoveOverlay({ s, d, drag, action, pv }: MoveOverlayProps) {
  const name = titleOf(drag.pane, s)
  const landed = pv ? windowOf(pv.desk, drag.pane) : undefined
  const float = drag.tab ? (
    <div className="sm-tab-float" style={{ left: drag.at.x - drag.grab.x, top: drag.at.y - drag.grab.y }}>
      <Icon name={iconOf(drag.pane)} size={14} />
      {name}
    </div>
  ) : null
  if (action.type === 'desk/air') {
    const f = rectPx(d.frame)
    const min = KINDS[kindOf(drag.pane)].min
    const tooSmall = (z: Zone): boolean => {
      const r = zoneRect(d.frame, z)
      return r.w < min.w || r.h < min.h
    }
    const land = landed && !pv?.refused ? rectPx(landed.rect) : null
    return (
      <>
        <div className="sm-zones" style={{ left: f.x, top: f.y, width: f.width, height: f.height }} />
        {zoneBoxes(d.frame).map(({ zone, box }) => (
          <div
            key={zone}
            className={`sm-zone${zone === action.zone ? ' hot' : ''}${tooSmall(zone) ? ' no' : ''}`}
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
          />
        ))}
        {pv && <Ghosts s={s} before={d} after={pv.desk} except={landed?.id ?? null} />}
        {land && (
          <div className="sm-landing" style={{ left: land.x, top: land.y, width: land.width, height: land.height }} />
        )}
        <div className="sm-landing-say" style={{ left: f.x + f.width / 2, top: f.y + 22 }} data-landing-say>
          {pv?.refused ? (
            <>
              <b>{name}</b> needs more room than that.
            </>
          ) : (
            <>
              Let go to put <b>{name}</b> on air, {ZONE_WORDS[action.zone as Zone]}.
            </>
          )}
        </div>
        {float}
      </>
    )
  }
  if (action.type === 'desk/tab') {
    const into = d.windows.find((w) => w.id === action.into)
    const b = into ? tabTarget(rectPx(into.rect), drag.tabsEnd[into.id] ?? 0) : null
    return (
      <>
        {b && (
          <div className="sm-tab-target" style={{ left: b.x, top: b.y, width: b.width, height: b.height }}>
            <span>Add {name} as a tab</span>
          </div>
        )}
        {float}
      </>
    )
  }
  const g = landed ? rectPx(landed.rect) : null
  return (
    <>
      {pv && <Ghosts s={s} before={d} after={pv.desk} except={landed?.id ?? null} />}
      {g && (
        <div className="sm-ghost" style={{ left: g.x, top: g.y, width: g.width, height: g.height }}>
          <span className="gl">{name}</span>
        </div>
      )}
      {float}
    </>
  )
}

/** Right-click on a title bar (look.md 5): on air in a part of the frame, off air, or minimized. */
function WindowMenu({ at, w, onClose }: { at: Point; w: DeskWindow; onClose: () => void }) {
  const pane = w.active
  const pick = (a: DeskAction) => () => {
    act(a)
    onClose()
  }
  const zones: [Zone, string][] = [
    ['fill', 'Fill'],
    ['left', 'Left'],
    ['right', 'Right'],
    ['top', 'Top'],
    ['bottom', 'Bottom'],
  ]
  return (
    <div
      className="sm-menu"
      style={{ left: Math.min(at.x, 1440 - 190), top: Math.min(at.y, 900 - 250) }}
      onPointerDown={(e) => e.stopPropagation()}
      role="menu"
    >
      <span className="sm-menu-head">On air</span>
      {zones.map(([z, label]) => (
        <button key={z} role="menuitem" onClick={pick({ type: 'desk/air', pane, zone: z })}>
          {label}
        </button>
      ))}
      <hr />
      <button role="menuitem" onClick={pick({ type: 'desk/air', pane, zone: 'off' })}>
        Off air
      </button>
      <button role="menuitem" onClick={pick({ type: 'desk/minimize', window: w.id })}>
        Minimize
      </button>
    </div>
  )
}
