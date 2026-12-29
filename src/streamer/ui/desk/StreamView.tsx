// The stream: what viewers see. One thing fills it or two share it, your face is cut out over a corner, and the corner
// marks stand round it. Nothing on it yet: (user, 2026-12-14) "there's a box that takes up the left-hand side of your
// screen and that just says, 'This is streaming.'" The owner's words: keep them.
import { memo, useEffect, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { firstDesk } from '../../sim/dayOne'
import { kindOf, shownOn } from '../../sim/systems/desk'
import type { PaneId } from '../../sim/systems/desk/types'
import type { Launch as LaunchOf } from '../../sim/systems/build/types'
import { gameWaits, handsOnGame } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'
import { keyCap } from '../KeyCap'
import { backToTheGame } from '../line'
import { hushed, leaving } from '../live/loud'
import { paneTitle } from '../panes'
import { act, onEvents } from '../store'
import { BodyBoundary } from '../windows/BodyBoundary'
import { CallColumn } from '../windows/call/CallColumn'
import { FaceOut, Mood } from '../windows/facecam/FaceOut'
import { hidesAim, hidesOne } from '../windows/deadwatch/hides'
import { OnStream } from '../windows/happening/OnStream'
import { Launch, switchingOff } from '../windows/roblox/Launch'
import { bodyFor } from '../windows/registry'
import { Hand, Num } from './AltKeys'
import { useGrid } from './grid'
import { NewBuild } from './NewBuild'
import type { Lift } from './Row'
import { faceBox, faceCut, peopleWide, roomIn, signOnChest, slots } from './stream'
import type { Box, Form, Slot } from './stream'

const BodyHost = memo(function BodyHost({ pane, form, focused }: { pane: PaneId; form: Form; focused: boolean }) {
  const Body = bodyFor(kindOf(pane))
  return (
    <BodyBoundary label={kindOf(pane)}>
      <Body pane={pane} form={form} onAir focused={focused} />
    </BodyBoundary>
  )
})

/** A press inside an element marked data-keeps-keys acts where it is and takes no keys. */
export const keepsKeys = (t: EventTarget): boolean => t instanceof Element && t.closest('[data-keeps-keys]') !== null

function Part({ s, slot, alt, onLift }: { s: GameState; slot: Slot; alt: boolean; onLift: Lift }) {
  const { pane } = slot
  const focused = s.desk.focus === pane
  const face = pane === 'facecam'
  const types = focused && s.senses.line.open !== null
  const { left, right, cover } = roomIn(s, slot)
  // The number stands clear of your face.
  const mid = cover ? (cover.x > slot.w / 2 - cover.w ? cover.x / 2 : (cover.x + cover.w + slot.w) / 2) : slot.w / 2
  return (
    <section
      className={`sm-part ${kindOf(pane)}${focused ? ' focus' : ''}${hushed(s) ? ' hushed' : ''}${focused && gameWaits(s) ? ' waits' : ''}`}
      style={{ left: slot.x, width: slot.w, '--mid': `${mid}px` } as CSSProperties}
      data-pane={pane}
      data-air={pane}
      onPointerDownCapture={(e) => {
        if (alt || (e.target instanceof Element && e.target.closest('[data-grip]'))) return onLift(e, pane)
        if (!keepsKeys(e.target) && !focused && !face) act({ type: 'desk/focus', pane })
        // A click on the game he types over: his hands are there again.
        if (types) backToTheGame(s).forEach(act)
      }}
      onMouseDown={face ? (e) => e.preventDefault() : undefined}
    >
      <div className="sm-part-body" style={{ left, right }}>
        <BodyHost pane={pane} form={slot.form} focused={focused} />
      </div>
      <span className="sm-grip" data-grip>
        <i />
        {paneTitle(pane, s).title}
      </span>
      <Num pane={pane} />
      {focused && <Hand onAir />}
    </section>
  )
}

/** Nothing on the stream yet. On day 2, the first with a desk to fill, it says what goes here. */
function Standby({ s }: { s: GameState }) {
  return (
    <div className="sm-standby" data-frame-empty>
      <h1>This is streaming.</h1>
      {firstDesk(s) && <p>Viewers see what you put here. Drag something up.</p>}
    </div>
  )
}

/**
 * Chat walks out: the seconds left, and the key that wins it back. Once that is played, over the other thing on the
 * stream. It keeps clear of your face's column, where you may be answering somebody; with your face filling the place it
 * is under that.
 */
function Last({ s, left, parts, face, wide }: { s: GameState; left: number; parts: Slot[]; face: Box; wide: number }) {
  const on = handsOnGame(s) === 'deadwatch'
  const other = on ? parts.find((p) => p.pane !== 'deadwatch') : undefined
  const alone = on && !other
  const count = String(Math.ceil(left))
  let from = other?.x ?? 0
  let to = other ? other.x + other.w : wide
  // On a third there is no room beside your face, and there you answer to the side (FaceOut.tsx toTheSide).
  if (faceCut(s) && !alone && other?.form !== 'narrow') {
    if (face.x === 0) from = Math.max(from, face.w)
    else to = Math.min(to, face.x)
  }
  return (
    <div
      className={`sm-last${on ? ' playing' : ''}${alone ? ' alone' : ''}${faceCut(s) ? '' : ' low'}`}
      style={{ ...(!alone && { left: from, right: 'auto', width: to - from }), '--n': count.length } as CSSProperties}
      role="alert"
      data-leaving
    >
      <b>{count}</b>
      <div>
        <p>Chat is leaving</p>
        <span>
          <kbd className="sm-cap">{on ? 'T' : keyCap('deadwatch')}</kbd>
          {on ? 'Shoot and talk' : 'Play Deadwatch'}
        </span>
      </div>
    </div>
  )
}

/** The marks flash for 90 ms when what is on air changes: a broadcast cut. */
function useCut(): boolean {
  const [cut, setCut] = useState(false)
  useEffect(() => {
    let timer = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'desk/cut') return
      setCut(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setCut(false), 90)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return cut
}

/** His game comes out: the show has all of the stream, a guest's column too. Your face stands in it, under the light's sign. */
function Show({ s, out }: { s: GameState; out: LaunchOf }) {
  const g = useGrid()
  const you = { x: (g.sw * 2) / 3, y: g.sh / 4, w: g.sw / 3, h: (g.sh * 3) / 4 }
  return (
    <main className="sm-stream" data-frame data-launch>
      <div className="sm-air">
        <Launch s={s} out={out} />
      </div>
      <i className="mark tl" />
      <i className="mark tr" />
      <i className="mark bl" />
      <i className="mark br" />
      {!switchingOff(s) && <Mood s={s} over={you} />}
    </main>
  )
}

export function Stream({ s, alt, onLift, onSeam }: { s: GameState; alt: boolean; onLift: Lift; onSeam: (e: PointerEvent) => void }) {
  const g = useGrid()
  const cut = useCut()
  if (s.build.launch) return <Show s={s} out={s.build.launch} />
  const parts = slots(s, g)
  const left = leaving(s)
  const face = faceBox(s, g)
  // A light's word hangs at the top; over a terminal, whose top is where Claude is, it lies on your chest.
  const low = parts.some((x) => kindOf(x.pane) === 'terminal' && x.x < face.x + face.w && face.x < x.x + x.w)
  return (
    <main className={`sm-stream${cut ? ' cut' : ''}${low ? ' low' : ''}`} style={{ '--you': `${face.x + face.w / 2}px` } as CSSProperties} data-frame>
      <div className="sm-air">
        {parts.map((slot) => (
          <Part key={slot.pane} s={s} slot={slot} alt={alt} onLift={onLift} />
        ))}
        {shownOn(s.desk).length === 0 && <Standby s={s} />}
        {parts.length === 2 && s.clock.day > 1 && <span className="sm-seam" style={{ left: parts[1]!.x }} onPointerDown={onSeam} />}
        {peopleWide(s, g) > 0 && <CallColumn s={s} width={peopleWide(s, g)} alone={!faceCut(s)} />}
        <OnStream s={s} />
        <NewBuild s={s} width={g.sw - peopleWide(s, g)} />
        {left !== null && <Last s={s} left={left} parts={parts} face={face} wide={g.sw} />}
      </div>
      <i className="mark tl" />
      <i className="mark tr" />
      <i className="mark bl" />
      <i className="mark br" />
      {faceCut(s) && (
        <div
          className={`sm-you${face.x === 0 ? ' left' : ''}`}
          style={{ left: face.x, top: face.y, width: face.w, height: face.h }}
          data-pane="facecam"
          data-thin={hidesOne(s) || hidesAim(s) || undefined}
          onPointerDown={(e) => onLift(e, 'facecam')}
          // It takes no keys: a game under it keeps the keyboard.
          onMouseDown={(e) => e.preventDefault()}
        >
          <FaceOut s={s} />
          <Num pane="facecam" />
        </div>
      )}
      {faceCut(s) && left === null && <Mood s={s} over={face} worn={signOnChest(s)} />}
    </main>
  )
}
