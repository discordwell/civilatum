// A terminal on the stream: one Claude Code session at work on VIBESLOP, set large. The job and its seconds, the log with
// the player's own words big in it, and the line that is typed; what wants the player takes the log's foot in big type.
// The log writes round your face. Off the stream it is a card (card.tsx). Everything done here is an action.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CRASHES, WRONG_TURNS } from '../../../content/coding'
import { AGENTS, promptPower, showingTurn, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { Fit } from '../../desk/Fit'
import { useGrid } from '../../desk/grid'
import { keyCap } from '../../KeyCap'
import { loudOf } from '../../live/loud'
import { PROJECT } from '../../panes'
import { act, useGame } from '../../store'
import { camCover } from '../camCover'
import type { Cover } from '../camCover'
import type { BodyProps } from '../types'
import { FLASH_SEC, flashOf, installAgentsEvents } from './events'
import { Left, More, Passes, PromptLine, Tools, handsSay, jobName, turnLeft } from './parts'
import { Crash } from './scenes/Crash'
import { OneShot } from './scenes/OneShot'
import { useTypist } from './typist'
import { termState, toolParts } from './view'
import type { TermState } from './view'
import './terminal.css'

installAgentsEvents()

function LogLine({ l }: { l: Line }) {
  if (l.kind === 'tool') {
    const p = toolParts(l.text)
    if (p)
      return (
        <div className="tm-l tool">
          <b>{p.verb}</b>
          <span className="tm-arg">
            (
            {p.arg.split(/(?<=\/)/).map((x, i) => (
              <Fragment key={i}>
                <wbr />
                {x}
              </Fragment>
            ))}
            )
          </span>{' '}
          <Rest text={p.rest} />
        </div>
      )
  }
  // A permission prompt's line comes as "? Allow: ... [Y] [N]": the gutter draws the question mark for every question,
  // and the answers are 1 and 2 here (Y and N would be letters of the prompt), shown on the card over the log.
  const text = l.kind === 'ask' ? l.text.replace(/^\?\s*/, '').replace(/\s*\[Y\] \[N\]$/, '') : l.text
  return (
    <div className={`tm-l ${l.kind}`}>
      {text}
    </div>
  )
}

/** The rest of a tool line: "+88" in green and "-4" in red, as a diff stat. */
function Rest({ text }: { text: string }) {
  const parts = text.split(/(\+\d+|[−-]\d+\b)/)
  return (
    <span className="tm-rest">
      {parts.map((x, i) =>
        /^\+\d+$/.test(x) ? (
          <span key={i} className="add">
            {x}
          </span>
        ) : /^[−-]\d+$/.test(x) ? (
          <span key={i} className="del">
            {x}
          </span>
        ) : (
          x
        ),
      )}
    </span>
  )
}

interface CardProps {
  s: GameState
  t: Terminal
  keys: boolean // the keys are here: else the loud one wears the key that brings them
  most: number
}

const paneOf = (t: Terminal): TermId => `term:${t.id as 1 | 2 | 3 | 4}`
/** Of all that asks, on the stream and off it, one is loud (live/loud.ts); the others are outlines. */
const loudCard = ({ s, t }: CardProps): string => (loudOf(s) === paneOf(t) ? ' loud' : '')

/** The key that brings the keys here, on the one request that is loud. */
function KeyHere(p: CardProps) {
  return !p.keys && loudCard(p) ? <kbd className="sm-cap">{keyCap(paneOf(p.t))}</kbd> : null
}

/** The wrong turn on screen: what the agent is doing, big, and the seconds left to shout it down. */
function TurnCard(p: CardProps) {
  const { t, most } = p
  const turn = showingTurn(t.job)!
  const row = WRONG_TURNS.find((w) => w.id === turn.id)
  return (
    <div className={`tm-card turn${loudCard(p)}`} role="alert">
      <span className="tm-card-head">
        Wrong turn <em>{Math.ceil(turn.left)} s</em>
        <KeyHere {...p} />
      </span>
      <Fit className="tm-big" text={row?.turn ?? 'Going somewhere you did not ask for.'} most={most} />
      <span className="tm-left">
        <i style={{ width: `${100 * turnLeft(t)}%` }} />
      </span>
    </div>
  )
}

/** A permission prompt: the command in big type and the two answers, by key or by click. */
function AskCard(p: CardProps) {
  const { t, keys, most } = p
  return (
    <div className={`tm-card ask${loudCard(p)}`} role="alert">
      <span className="tm-card-head">
        Allow?
        <KeyHere {...p} />
      </span>
      <Fit className="tm-big" text={t.job!.pass.ask!.command} most={most} />
      <Answers t={t} keys={keys} />
    </div>
  )
}

/** Yes and No to a permission prompt; with the keys here, on 1 and 2 (Y and N would be letters of the prompt). */
export function Answers({ t, keys }: { t: Terminal; keys: boolean }) {
  const answer = (allow: boolean) => () => act({ type: 'agents/answer', term: t.id, allow })
  return (
    <span className="sm-yesno" data-keeps-keys>
      <button className="yes" onClick={answer(true)}>
        Yes{keys && <kbd className="sm-cap">1</kbd>}
      </button>
      <button className="no" onClick={answer(false)}>
        No{keys && <kbd className="sm-cap">2</kbd>}
      </button>
    </span>
  )
}

/**
 * Why a job is not working, in a bar at the log's foot, under the log's last line. It names the state while it lasts;
 * the log's own line said what happened when it began, in other words (verify-project-w2-r1: the same words twice).
 * Without money the log's line is the last there is, and says at what sum he goes on.
 */
function heldText(state: TermState): string | null {
  switch (state) {
    case 'paused':
      return 'Paused. Nothing burns.'
    case 'reread':
      return 'Re-reading from the top'
    default:
      return null
  }
}

/** A session that has printed nothing yet opens as Claude Code does: who it is, how it runs, where, and an ask. */
function Welcome({ s }: { s: GameState }) {
  return (
    <div className="tm-welcome">
      <b>✻ Claude</b> {s.agents.fast ? 'fast' : 'regular'}
      <br />
      ~/{PROJECT}
      <p>Tell me what to build.</p>
    </div>
  )
}

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Room kept between the facecam and the log's words, in px. */
const CAM_GAP = 10

/**
 * The log flows around the facecam where the cam lies over it, so no line is hidden (play3: a full-frame terminal's
 * log lines ran under the cam) and the room beside the cam is used (verify-desk-w3k-r1: the log started under the cam
 * across its whole width, and a full-frame terminal's top left stood empty): a float the cam's height on the cam's
 * side, from its edge to the log's, where the cam lies in the log as laid out. The log hangs from its foot, so where
 * its top lies turns on how its lines wrap beside the float: a few passes settle it, one read when nothing moved. It
 * runs on each draw and again as the log's box changes size, as it does while it glides to its new place.
 */
function useUnderCam(cover: Cover | null) {
  const log = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLDivElement>(null)
  const cam = useRef<HTMLElement>(null)
  const under = useRef(cover)
  const [fit] = useState(() => () => {
    const at = under.current
    const l = log.current
    const inner = lines.current
    const f = cam.current
    const root = l?.closest<HTMLElement>('.sm-term')
    if (!l || !inner || !f || !root) return
    if (!at) {
      f.style.display = ''
      delete f.dataset.at
      return
    }
    // The face stands still while the terminal glides to its new place under it (deskcheck4: for some frames the words ran
    // under the face).
    const part = root.closest<HTMLElement>('.sm-part')
    const cover = { ...at, x: at.x + (part ? parseFloat(part.style.left) - part.offsetLeft : 0) }
    const R = root.getBoundingClientRect()
    const k = R.height / (root.offsetHeight || 1) || 1
    const L = l.getBoundingClientRect()
    const pad = getComputedStyle(l)
    const left = (L.left - R.left) / k + parseFloat(pad.paddingLeft)
    const right = (L.left - R.left) / k + l.clientWidth - parseFloat(pad.paddingRight)
    const foot = (L.top - R.top) / k + l.clientHeight - parseFloat(pad.paddingBottom) // the lines hang from here
    const camTop = cover.y - CAM_GAP
    const camFoot = Math.min(foot, cover.y + cover.h + CAM_GAP)
    const onRight = cover.x + cover.w / 2 > (left + right) / 2
    const width = Math.ceil(onRight ? right - cover.x + CAM_GAP : cover.x + cover.w + CAM_GAP - left)
    // How far down the words reach, not the float: measured with it, a float left too long by longer lines stayed so, and
    // the words hung in the air over the log's foot.
    const last = inner.lastElementChild as HTMLElement
    const below = last === f ? 0 : parseFloat(getComputedStyle(last).marginBottom) || 0
    let least = Infinity
    for (let pass = 0; pass < 8; pass++) {
      const top = foot - (last === f ? 0 : last.offsetTop + last.offsetHeight + below - inner.offsetTop)
      let y0 = Math.max(0, camTop - top)
      // Words that wrap one way move the face's top so that they wrap the other, and back: from here it only goes up.
      if (pass > 2) y0 = least = Math.min(least, y0)
      const y1 = camFoot - top
      const want = width > 0 && y1 > y0 ? `${onRight ? 'right' : 'left'} ${width} ${Math.floor(y0)} ${Math.ceil(y1)}` : ''
      if (want === (f.dataset.at ?? '')) break
      f.dataset.at = want
      const [side, w, from, h] = want.split(' ')
      // It reaches from the first line; only the part of it your face covers turns the words.
      Object.assign(f.style, want ? { display: 'block', cssFloat: side, width: `${w}px`, height: `${h}px`, shapeOutside: `inset(${from}px 0 0 0)` } : { display: '' })
    }
  })
  useBeforePaint(() => {
    under.current = cover
    fit()
  })
  useEffect(() => {
    if (!log.current || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(fit)
    watch.observe(log.current)
    return () => watch.disconnect()
  }, [fit])
  return { log, lines, cam }
}

function Log(p: { s: GameState; t: Terminal; state: TermState; focused: boolean; cover: Cover | null; tight: boolean }) {
  const { s, t, state, focused } = p
  const flash = flashOf(s, t.id)
  const held = heldText(state)
  const g = useGrid()
  const most = p.tight ? g.t20 * 1.2 : g.t32
  const refs = useUnderCam(p.cover)
  return (
    <div className="tm-log-box">
      {/* A wrong turn, a permission prompt and a moment's flash end the log, in its flow, so the log's last lines move
          up over them rather than under them (play3: a wrong turn's card, and a red $0.00, lay over the log's lines). */}
      <div className="tm-log" data-nofit ref={refs.log}>
        <div className="tm-lines" ref={refs.lines}>
          <i className="tm-log-cam" ref={refs.cam} aria-hidden />
          {t.lines.length === 0 && <Welcome s={s} />}
          {/* The card says what it asks. */}
          {t.lines.map((l, i) => (state === 'ask' && l.kind === 'ask' && i === t.lines.length - 1 ? null : <LogLine key={i} l={l} />))}
          {flash && (
            <div key={flash.id} className={`tm-flash ${flash.tone}`} style={{ animationDuration: `${FLASH_SEC}s` }}>
              <b>{flash.head}</b>
              {flash.line && <span>{flash.line}</span>}
            </div>
          )}
          {held && <p className={`tm-held ${state}`}>{held}</p>}
          {state === 'steer' && <TurnCard s={s} t={t} keys={focused} most={most} />}
          {state === 'ask' && <AskCard s={s} t={t} keys={focused} most={most} />}
        </div>
      </div>
      {/* Over the log and not the prompt: the next one can be typed while he blows the smoke off. */}
      {t.scene?.kind === 'oneshot' && <OneShot sec={AGENTS.sceneSec - t.scene.left} cover={p.cover} />}
    </div>
  )
}

/** Typed characters the prompt shows before the cursor: about two of its three lines. */
const KEEP = 64
/** Beside a face with less room than this a line is no line: the terminal ends over the face instead. */
const LEAST_BESIDE = 170

export default function TerminalBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const typist = useTypist(pane as TermId)
  const box = useRef<HTMLDivElement>(null)
  const t = termOf(s, Number(pane.slice(5)))
  if (!t) return <div className="sm-term gone">This terminal is closed.</div>
  const state = termState(s, t)
  const cover = camCover(s, pane)
  const wide = box.current?.offsetWidth ?? Infinity
  const over = cover !== null && wide - cover.w < LEAST_BESIDE
  const hands = handsSay(s, t, typist)
  // The foot stands beside your face.
  const foot = cover && !over ? (cover.x > 8 ? { marginRight: cover.w } : { marginLeft: cover.w }) : undefined
  // Over the face there is room for what asks and one line to type, no more.
  const tight = over && (state === 'ask' || state === 'steer')
  return (
    <div className={`sm-term${tight ? ' tight' : ''}`} ref={box} data-state={state} style={over ? { paddingBottom: cover.h } : undefined}>
      <header className="tm-job" data-grip>
        <b>{jobName(s, t)}</b>
        <Left s={s} t={t} />
      </header>
      <Passes t={t} />
      <Log s={s} t={t} state={state} focused={focused} cover={over ? null : cover} tight={tight} />
      <div className="tm-foot" style={foot}>
        <PromptLine t={t} typist={typist} focused={focused} keep={tight ? 24 : KEEP} />
        <div className="tm-hands">
          <span className={hands.warn ? 'warn' : ''}>
            {t.prompt.at > 0 && `${Math.round(100 * promptPower(t.prompt.at))}% · `}
            {hands.text}
          </span>
          <More s={s} />
          <Tools s={s} t={t} typist={typist} />
        </div>
      </div>
      {t.scene?.kind === 'crash' && <Crash words={CRASHES[t.scene.pick % CRASHES.length]!} sec={AGENTS.sceneSec - t.scene.left} cover={cover} over={over} />}
    </div>
  )
}
