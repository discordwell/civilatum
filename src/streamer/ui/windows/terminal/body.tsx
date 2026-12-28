// A terminal on the stream: one Claude Code session at work on VIBESLOP, set large. Claude on his bar, the job and
// its seconds, the log with the player's own words big in it, and the line that is typed; what wants the player takes
// the log's foot in big type. The log writes round your face. With nothing to do he sleeps where the log was. Off the
// stream it is a card (card.tsx). Everything done here is an action.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CRASHES, WRONG_TURNS } from '../../../content/coding'
import { AGENTS, showingTurn, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { keyCap } from '../../KeyCap'
import { loudOf } from '../../live/loud'
import { act, useGame } from '../../store'
import { faceBox, faceCut, peopleOn, slots } from '../../desk/stream'
import { FACE_HEAD, grid } from '../../desk/grid'
import { camCover } from '../camCover'
import type { Cover } from '../camCover'
import type { BodyProps } from '../types'
import { FLASH_SEC, finishedIn, flashOf, installAgentsEvents } from './events'
import { Finish, Left, Length, PromptLine, Tools, Work, handsSay, jobName, turnLeft } from './parts'
import { Crash } from './scenes/Crash'
import { Holds, SLEEPER, Sleeper } from './scenes/Guy'
import { OneShot } from './scenes/OneShot'
import { useTypist } from './typist'
import { justDone, lastSaid, questionOf, roomBeside, termState, toolParts } from './view'
import type { Room, TermState } from './view'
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
            (<wbr />
            {/* A long path breaks after a slash, and starts beside its bullet. */}
            {p.arg.split(/(?<=\/)/).map((x, i) => (
              <Fragment key={i}>
                {i > 0 && <wbr />}
                {x}
              </Fragment>
            ))}
            )
          </span>{' '}
          <Diff text={p.rest} />
        </div>
      )
  }
  return <div className={`tm-l ${l.kind}`}>{questionOf(l)}</div>
}

/** The rest of a tool line: "+88" in green and "-4" in red, as a diff stat. */
function Diff({ text }: { text: string }) {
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

/** The wrong turn on screen: what the agent is doing, big, and the seconds left to shout it down. */
function TurnCard({ t }: { t: Terminal }) {
  const turn = showingTurn(t.job)!
  const row = WRONG_TURNS.find((w) => w.id === turn.id)
  return (
    <div className="tm-card turn" role="alert">
      <span className="tm-card-head">
        Wrong turn <em>{Math.ceil(turn.left)} s</em>
      </span>
      <p className="tm-big">{row?.turn ?? 'Going somewhere you did not ask for.'}</p>
      <span className="tm-left">
        <i style={{ width: `${100 * turnLeft(t)}%` }} />
      </span>
    </div>
  )
}

/** A permission prompt: the command in big type and the two answers, by key or by click. */
function AskCard({ s, t, keys }: { s: GameState; t: Terminal; keys: boolean }) {
  const pane: TermId = `term:${t.id as 1 | 2 | 3 | 4}`
  return (
    <div className="tm-card ask" role="alert">
      <span className="tm-card-head">
        Allow?
        {!keys && loudOf(s) === pane && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
      </span>
      <p className="tm-big">{t.job!.pass.ask!.command}</p>
      <Answers s={s} t={t} keys={keys} />
    </div>
  )
}

/**
 * Yes and No to a permission prompt, and Claude between them, holding the question up; with the keys here they are on
 * 1 and 2 (Y and N would be letters of the prompt).
 */
export function Answers({ s, t, keys }: { s: GameState; t: Terminal; keys: boolean }) {
  const answer = (allow: boolean) => () => act({ type: 'agents/answer', term: t.id, allow })
  return (
    <span className="two" data-keeps-keys>
      <button className="yes" onClick={answer(true)}>
        Yes{keys && <kbd className="sm-cap">1</kbd>}
      </button>
      <Holds s={s} t={t} />
      <button className="no" onClick={answer(false)}>
        No{keys && <kbd className="sm-cap">2</kbd>}
      </button>
    </span>
  )
}

/**
 * Why a job is not working, in a bar at the log's foot, under the log's last line. It names the state while it lasts;
 * the log's own line said what happened when it began, in other words (verify-project-w2-r1: the same words twice).
 */
function heldText(state: TermState): string | null {
  switch (state) {
    case 'paused':
      return 'Paused. Nothing burns.'
    case 'money':
      return 'Out of money: on hold till there is enough to go on'
    case 'reread':
      return 'Re-reading from the top'
    default:
      return null
  }
}

/** The room over him for what he said and for the last receipt, in px. */
const WORDS = 150

/** Nothing to do: he sleeps in the middle of the free room, and the last thing he said hangs over him. */
function Rest({ s, t, at }: { s: GameState; t: Terminal; at: Room }) {
  const size = Math.max(1, Math.floor(Math.min((at.w - 40) / SLEEPER.w, (at.h - WORDS) / SLEEPER.h, 6)))
  const said = lastSaid(t)
  const receipt = [...t.lines].reverse().find((l) => l.kind === 'receipt')
  return (
    <div className="tm-rest-box" style={{ left: at.x, top: at.y, width: at.w, height: at.h }}>
      {receipt && <LogLine l={receipt} />}
      <p className={`tm-says ${said.kind}`}>{questionOf(said)}</p>
      <div className="tm-bed" style={{ height: size * SLEEPER.h, marginTop: 14 - size * SLEEPER.air }}>
        <Sleeper s={s} t={t} size={size} />
      </div>
    </div>
  )
}

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Room kept between the facecam and the log's words, in px. */
const CAM_GAP = 4

/**
 * The log flows around the facecam where the cam lies over it, so no line is hidden (play3: a full-frame terminal's
 * log lines ran under the cam) and the room beside the cam is used (verify-desk-w3k-r1: the log started under the cam
 * across its whole width, and a full-frame terminal's top left stood empty): a float the cam's height on the cam's
 * side, from its edge to the log's, where the cam lies in the log as laid out. The log hangs from its foot, so where
 * its top lies turns on how its lines wrap beside the float: from no float, a few passes settle it (a float left
 * standing from longer lines would hold the box open under shorter ones). It runs on each draw and again as the log's
 * box changes size, as it does while it glides to its new place.
 */
function useUnderCam(cover: Cover | null) {
  const log = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLDivElement>(null)
  const cam = useRef<HTMLElement>(null)
  const under = useRef(cover)
  const [fit] = useState(() => () => {
    const cover = under.current
    const l = log.current
    const inner = lines.current
    const f = cam.current
    const root = l?.closest<HTMLElement>('.sm-term')
    if (!l || !inner || !f || !root) return
    if (!cover) {
      f.style.display = ''
      delete f.dataset.at
      return
    }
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
    // On the left it also keeps clear what hangs out of a line's edge, its bullet, and the tip of an ear.
    const hangs = onRight ? 0 : 2.4 * parseFloat(pad.fontSize)
    const width = Math.ceil((onRight ? right - cover.x : cover.x + cover.w - left) + CAM_GAP + hangs)
    f.style.height = '0'
    f.dataset.at = ''
    for (let pass = 0; pass < 5; pass++) {
      const top = foot - inner.offsetHeight
      const y0 = Math.max(0, camTop - top)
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

function Log(p: { s: GameState; t: Terminal; state: TermState; focused: boolean; cover: Cover | null }) {
  const { s, t, state, focused } = p
  const flash = flashOf(s, t.id)
  const held = heldText(state)
  const refs = useUnderCam(p.cover)
  return (
    <div className="tm-log-box">
      {/* A wrong turn, a permission prompt and a moment's flash end the log, in its flow, so the log's last lines move
          up over them rather than under them (play3: a wrong turn's card, and a red $0.00, lay over the log's lines). */}
      <div className="tm-log" data-nofit ref={refs.log}>
        <div className="tm-lines" ref={refs.lines}>
          <i className="tm-log-cam" ref={refs.cam} aria-hidden />
          {/* The card says what it asks. */}
          {t.lines.map((l, i) => (state === 'ask' && l.kind === 'ask' && i === t.lines.length - 1 ? null : <LogLine key={i} l={l} />))}
          {flash && (
            <div key={flash.id} className={`tm-flash ${flash.tone}`} style={{ animationDuration: `${FLASH_SEC}s` }}>
              <b>{flash.head}</b>
              {flash.line && <span>{flash.line}</span>}
            </div>
          )}
          {held && <p className={`tm-held ${state}`}>{held}</p>}
          {state === 'steer' && <TurnCard t={t} />}
          {state === 'ask' && <AskCard s={s} t={t} keys={focused} />}
        </div>
      </div>
    </div>
  )
}

/** Typed characters the prompt shows before the cursor: about two of its three lines. */
const KEEP = 64
/** Beside a face with less room than this a line is no line: the terminal ends over the face instead. */
const LEAST_BESIDE = 170

/** What your face covers of this terminal at the size it has now, a light's size too: the scenes leave it free. */
function faceOver(s: GameState, pane: string): Room | null {
  const slot = slots(s).find((x) => x.pane === pane)
  if (!slot || !faceCut(s) || peopleOn(s)) return null
  const f = faceBox(s)
  const w = Math.round(f.h * FACE_HEAD)
  const from = Math.max(slot.x, f.x === 0 ? 0 : grid().sw - w)
  const to = Math.min(slot.x + slot.w, f.x === 0 ? w : grid().sw)
  return to - from < 8 ? null : { x: from - slot.x, y: f.y, w: to - from, h: f.h }
}

export default function TerminalBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const typist = useTypist(pane as TermId)
  const box = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const t = termOf(s, Number(pane.slice(5)))
  if (!t) return <div className="sm-term gone">This terminal is closed.</div>
  const state = termState(s, t)
  const cover = camCover(s, pane)
  const wide = box.current?.offsetWidth ?? Infinity
  const over = cover !== null && wide - cover.w < LEAST_BESIDE
  const hands = handsSay(s, t, typist)
  const scene = t.scene && { kind: t.scene.kind, pick: t.scene.pick, sec: AGENTS.sceneSec - t.scene.left }
  const made = scene ? null : finishedIn(s, t.id)
  const face = faceOver(s, pane)
  const idle = !t.job && !justDone(t)
  // The free room for him alone, between the top and the foot.
  const el = box.current
  const all: Room | null = el && {
    x: 0,
    y: (top.current?.offsetTop ?? 0) + (top.current?.offsetHeight ?? 0),
    w: el.offsetWidth,
    h: (foot.current?.offsetTop ?? el.offsetHeight) - (top.current?.offsetTop ?? 0) - (top.current?.offsetHeight ?? 0),
  }
  const beside = cover && !over ? (cover.x > 8 ? { marginRight: cover.w } : { marginLeft: cover.w }) : undefined
  return (
    <div className="sm-term" ref={box} data-state={state} style={over ? { paddingBottom: cover.h } : undefined}>
      <div className="tm-top" data-grip ref={top}>
        {!idle && <Work s={s} t={t} />}
        <header className="tm-job">
          <b>{jobName(s, t)}</b>
          <Left s={s} t={t} />
        </header>
      </div>
      {idle ? (
        <div className="tm-log-box" />
      ) : (
        <Log s={s} t={t} state={state} focused={focused} cover={over ? null : cover} />
      )}
      {/* The foot stands beside your face. */}
      <div className="tm-foot" ref={foot} style={beside}>
        <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
        <div className="tm-hands">
          {hands ? <span className="warn">{hands}</span> : <Length t={t} />}
          <Tools s={s} />
        </div>
      </div>
      {idle && all && !made && !scene && (
        <Rest s={s} t={t} at={roomBeside(all, over ? null : cover, SLEEPER.w, SLEEPER.h, WORDS)} />
      )}
      {made && all && (
        <div className="tm-made-box" style={{ top: all.y, height: all.h }}>
          <Finish s={s} f={made} at={roomBeside({ ...all, y: 0 }, face && { ...face, y: face.y - all.y }, 100, 92)} />
        </div>
      )}
      {/* Over the log and not the prompt: the next one can be typed while he blows the smoke off. */}
      {scene?.kind === 'oneshot' && all && <OneShot sec={scene.sec} face={face} tall={all.y + all.h} />}
      {scene?.kind === 'crash' && <Crash words={CRASHES[scene.pick]!} sec={scene.sec} face={face} />}
    </div>
  )
}
