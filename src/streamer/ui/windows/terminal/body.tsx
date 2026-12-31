// A terminal on the stream: one Claude Code session at work on VIBESLOP, set large. Claude on his bar, the job and
// its seconds, the log with the player's own words big in it, and the line that is typed; what wants the player takes
// the log's foot in big type. The log writes round your face. With nothing to do he sleeps where the log was. Off the
// stream it is a card (card.tsx). Everything done here is an action.
import { Fragment, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { CRASHES } from '../../../content/coding'
import { afterwards } from '../../../sim/afterwards'
import { AGENTS, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { useBeforePaint } from '../../desk/Fit'
import { grid } from '../../desk/grid'
import { keyCap } from '../../KeyCap'
import { loudOf } from '../../live/loud'
import { useGame } from '../../store'
import { faceNow, grownOver } from '../camCover'
import type { Cover } from '../camCover'
import type { BodyProps } from '../types'
import { AskCard, TurnCard, Whole } from './asks'
import { ChairBody } from './DeckChair'
import { finishedIn, flashOf, flashSec, installAgentsEvents } from './events'
import { Finish, InLine, Left, PromptLine, Slip, Tools, Work, handsSay, headName } from './parts'
import { Crash } from './scenes/Crash'
import { SLEEPER, Sleeper } from './scenes/Guy'
import { OneShot } from './scenes/OneShot'
import { useTypist } from './typist'
import { headTop, justDone, lastSaid, questionOf, roomBeside, slipOf, termState, toolParts } from './view'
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

/** The room over him for what he said and for the last receipt, in px. */
const WORDS = 150

/**
 * Nothing to do: he sleeps in the middle of the free room, and the last thing he said hangs over him. Where the room is
 * low he has it: the receipt goes and the words are small, and over your grown head they go too.
 */
function Rest({ s, t, at }: { s: GameState; t: Terminal; at: Room }) {
  const { t14 } = grid()
  const low = at.h < 22 * t14
  const mute = at.h < 6 * t14 + SLEEPER.h
  const words = mute ? 0 : low ? 6 * t14 : WORDS
  const size = Math.max(1, Math.floor(Math.min((at.w - 40) / SLEEPER.w, (at.h - words) / SLEEPER.h, 6)))
  const said = lastSaid(t)
  const receipt = low ? undefined : [...t.lines].reverse().find((l) => l.kind === 'receipt')
  return (
    <div className={`tm-rest-box${low ? ' low' : ''}`} style={{ left: at.x, top: at.y, width: at.w, height: at.h }}>
      {receipt && <LogLine l={receipt} />}
      {!mute && <p className={`tm-says ${said.kind}`}>{questionOf(said)}</p>}
      <div className="tm-bed" style={{ height: size * SLEEPER.h, marginTop: mute ? 0 : 14 - size * SLEEPER.air }}>
        <Sleeper s={s} t={t} size={size} />
      </div>
    </div>
  )
}

/** Room kept between the facecam and the log's words, in px. */
const CAM_GAP = 10

/**
 * The log flows around the facecam where the cam lies over it, so no line is hidden (play3: a full-frame terminal's
 * log lines ran under the cam) and the room beside the cam is used (verify-desk-w3k-r1: the log started under the cam
 * across its whole width, and a full-frame terminal's top left stood empty): a float the cam's height on the cam's
 * side, from its edge to the log's, where the cam lies in the log as laid out. The log hangs from its foot, so where
 * its top lies turns on how its lines wrap beside the float: a few passes settle it. It runs on each draw and again as
 * the log's box changes size, as it does while it glides to its new place. A question over your head and your answer to it
 * are part of the shape: only their words know how high they stand, so they are measured. The job over the log steps
 * aside for them too.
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
    const job = root.querySelector<HTMLElement>('.tm-job')
    if (job) job.style.padding = ''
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
    // On the left it also keeps clear what hangs out of a line's edge, its bullet, and the tip of an ear.
    const hangs = onRight ? 0 : 2.4 * parseFloat(pad.fontSize)
    /** How far something reaches into the log from its side. */
    const reach = (x: number, w: number): number => Math.ceil((onRight ? right - x : x + w - left) + CAM_GAP + hangs)
    const said = document.querySelector('.sm-you .sm-qa:not(.side)')?.getBoundingClientRect()
    const face = reach(cover.x, cover.w)
    const over = said ? reach((said.left - R.left) / k, said.width / k) : face
    const saidTop = said ? (said.top - R.top) / k - CAM_GAP : camTop
    const saidFoot = said && over > face ? (said.bottom - R.top) / k + CAM_GAP : camTop
    const width = Math.max(face, over)
    if (said && job && job.offsetTop + job.offsetHeight > saidTop) job.style[onRight ? 'paddingRight' : 'paddingLeft'] = `${over}px`
    // How far down the words reach, not the float: measured with it, a float left too long by longer lines stayed so, and
    // the words hung in the air over the log's foot.
    const last = inner.lastElementChild as HTMLElement
    const below = last === f ? 0 : parseFloat(getComputedStyle(last).marginBottom) || 0
    let most = -Infinity
    for (let pass = 0; pass < 8; pass++) {
      const top = foot - (last === f ? 0 : last.offsetTop + last.offsetHeight + below - inner.offsetTop)
      // Words that wrap one way move the face's top so that they wrap the other, and back: from here it only goes up.
      if (pass > 2) most = Math.max(most, top)
      const down = (y: number): number => Math.floor(Math.max(0, y - Math.max(most, top)))
      const [y0, y1, h] = [down(saidTop), down(saidFoot), Math.ceil(camFoot - top)]
      // It reaches from the first line; only the part of it your face covers, and what stands over that, turns the words.
      const shape = [[over, y0], [0, y0], [0, h], [face, h], [face, y1], [over, y1]] as const
      const shapeOutside = `polygon(${shape.map(([x, y]) => `${onRight ? width - x : x}px ${y}px`).join(', ')})`
      const want = width > 0 && h > y0 ? `${width} ${h} ${shapeOutside}` : ''
      if (want === (f.dataset.at ?? '')) break
      f.dataset.at = want
      Object.assign(f.style, want ? { display: 'block', cssFloat: onRight ? 'right' : 'left', width: `${width}px`, height: `${h}px`, shapeOutside } : { display: '' })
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

/** `asks`: a permission prompt or a wrong turn stands at the log's foot, `loud` or not, with `cap`, the key that reaches it. */
function Log(p: {
  s: GameState
  t: Terminal
  state: TermState
  focused: boolean
  cover: Cover | null
  asks: boolean
  loud: boolean
  cap: ReactNode
}) {
  const { s, t, state, focused, asks } = p
  const flash = flashOf(s, t.id)
  const held = heldText(state)
  const slip = state === 'ask' || state === 'steer' ? null : slipOf(s, t)
  const refs = useUnderCam(p.cover)
  return (
    <div className="tm-log-box">
      {/* A wrong turn, a permission prompt and a moment's flash end the log, in its flow, so the log's last lines move
          up over them rather than under them (play3: a wrong turn's card, and a red $0.00, lay over the log's lines). */}
      <div className="tm-log" data-nofit ref={refs.log}>
        <div className="tm-lines" ref={refs.lines}>
          <i className="tm-log-cam" ref={refs.cam} aria-hidden />
          {/* The card says what it asks, and the slip what he has allowed himself. */}
          {t.lines.map((l, i) =>
            (state === 'ask' && l.kind === 'ask' && i === t.lines.length - 1) || (l.kind === 'own' && l.text === slip?.text) ? null : <LogLine key={i} l={l} />,
          )}
          {slip && <Slip slip={slip} most={1.3 * grid().t32} />}
          {flash && (
            <div key={flash.id} className={`tm-flash ${flash.tone}`} style={{ animationDuration: `${flashSec(flash)}s` }}>
              <b>{flash.head}</b>
              {flash.line && <span>{flash.line}</span>}
            </div>
          )}
          {held && <p className={`tm-held ${state}`}>{held}</p>}
          {asks && state === 'steer' && <TurnCard t={t} loud={p.loud} cap={p.cap} />}
          {asks && state === 'ask' && <AskCard s={s} t={t} keys={focused} loud={p.loud} cap={p.cap} />}
        </div>
      </div>
    </div>
  )
}

/** Typed characters the prompt shows before the cursor: about two of its three lines. */
const KEEP = 64
/** Beside a face with less room than this a line is no line: the terminal ends over the face instead. */
const LEAST_BESIDE = 170
/** What asks needs more: its words are large, and Claude stands by the answers. */
const LEAST_ASK = 240

export default function TerminalBody(p: BodyProps) {
  const s = useGame()
  return afterwards(s) ? <ChairBody s={s} pane={p.pane} focused={p.focused} /> : <Session {...p} />
}

function Session({ pane, focused }: BodyProps) {
  const s = useGame()
  const typist = useTypist(pane as TermId)
  const box = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const t = termOf(s, Number(pane.slice(5)))
  if (!t) return <div className="sm-term gone">This terminal is closed.</div>
  const state = termState(s, t)
  const wide = box.current?.offsetWidth ?? Infinity
  // All of it keeps clear of your face as it stands now. With no room beside it the terminal ends over the face, and what
  // asks takes all of that. Under a face grown for a light there is only him on his bar: nobody types there now
  // (desk/stream.ts wanted).
  const face = faceNow(s, pane)
  const over = face !== null && wide - face.w < LEAST_BESIDE
  const tight = face !== null && wide - face.w < LEAST_ASK
  const under = over && grownOver(s, pane)
  const cover = over && !under ? null : face
  const head = face && { ...face, y: headTop(face) }
  const scene = t.scene && { kind: t.scene.kind, pick: t.scene.pick, sec: AGENTS.sceneSec - t.scene.left }
  const asks = !scene && (state === 'ask' || state === 'steer')
  const whole = asks && tight && head !== null ? head.y : null
  const loud = loudOf(s) === pane
  const cap = asks && !focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>
  const made = scene ? null : finishedIn(s, t.id)
  // Not while he shows what he has made: it comes when he has put that down.
  const why = focused && !made && scene?.kind !== 'crash' ? handsSay(s, t, typist) : null
  const idle = !t.job && !justDone(t)
  // The free room for him alone, between the top and the foot.
  const el = box.current
  const all: Room | null = el && {
    x: 0,
    y: (top.current?.offsetTop ?? 0) + (top.current?.offsetHeight ?? 0),
    w: el.offsetWidth,
    h: (foot.current?.offsetTop ?? el.offsetHeight) - (top.current?.offsetTop ?? 0) - (top.current?.offsetHeight ?? 0),
  }
  // He lifts what he has made under his bar, or with your face in the way over your head.
  const lifts: Room | null = all && (tight && face ? { x: 0, y: 0, w: all.w, h: face.y + face.h } : all)
  const beside = cover ? (cover.x > 8 ? { marginRight: cover.w } : { marginLeft: cover.w }) : undefined
  // Over your face the switches stand beside it, along the terminal's edge.
  const side = over && !under && {
    '--tall': `${face.h}px`,
    '--from': face.x > 8 ? 'calc(var(--t14) * 1.4)' : `calc(${face.w}px + var(--t14) * 0.3)`,
    '--side': `${wide - face.w}px`,
    '--away': face.x > 8 ? 'flex-start' : 'flex-end',
  }
  const line = <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
  const cls = `sm-term${under ? ' under' : over ? ' over' : ''}`
  return (
    <div className={cls} ref={box} data-state={state} style={(side || undefined) as CSSProperties}>
      <div className="tm-top" data-grip ref={top}>
        {!idle && <Work s={s} t={t} />}
        <header className="tm-job">
          <b>{headName(s, t)}</b>
          <Left s={s} t={t} />
        </header>
      </div>
      {idle ? (
        <div className="tm-log-box" />
      ) : (
        <Log s={s} t={t} state={state} focused={focused} cover={cover} asks={asks && whole === null} loud={loud} cap={cap} />
      )}
      {/* Both stand beside your face. The log makes room for why, and the line that is typed stays where it is. */}
      {why && (
        <p className="tm-why" style={beside}>
          {why}
        </p>
      )}
      <div className="tm-foot" ref={foot} style={beside}>
        <InLine t={t} />
        {line}
        <Tools s={s} />
      </div>
      {idle && all && !made && !scene && (
        <Rest s={s} t={t} at={roomBeside(all, under ? head : cover, SLEEPER.w, SLEEPER.h, under ? 0 : WORDS)} />
      )}
      {whole !== null && (
        <div
          className={`sm-place term ask tm-whole${loud ? ' loud' : ''}${focused ? ' focus' : ''}`}
          data-state={state}
          style={{ height: whole, '--row': `${whole}px` } as CSSProperties}
        >
          <Whole s={s} t={t} keys={focused} cap={cap} line={line} most={1.7 * grid().t32} />
        </div>
      )}
      {made && lifts && (
        <div className="tm-made-box" style={{ top: lifts.y, height: lifts.h }}>
          <Finish s={s} f={made} at={roomBeside({ ...lifts, y: 0 }, head && { ...head, y: head.y - lifts.y }, 76, 92)} />
        </div>
      )}
      {/* Over the log and not the prompt: the next one can be typed while he blows the smoke off. */}
      {scene?.kind === 'oneshot' && all && <OneShot sec={scene.sec} face={face} tall={all.y + all.h} />}
      {scene?.kind === 'crash' && <Crash words={CRASHES[scene.pick % CRASHES.length]!} sec={scene.sec} face={face} />}
    </div>
  )
}
