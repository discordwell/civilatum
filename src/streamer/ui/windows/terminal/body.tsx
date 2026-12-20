// A terminal: one Claude Code session working on VIBESLOP (harness.md 4, 10 and 11; look.md 4 and 9). The header says
// what it is on, how far that feature is, the harness as a row of pips with the lit card's seconds, and the job's cost.
// The log scrolls in the mono face with the player's own words in it. The prompt line shows xQc's suggested prompt
// with what the player has typed over it, after the spell chip. A wrong turn, a permission prompt and the funny moments
// take the log's space in big type, so they read from across the desk. Everything the player does here is an action.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { FEATURES } from '../../../builds'
import { WRONG_TURNS } from '../../../content/coding'
import { pressKey } from '../../../../ui/typing/model'
import {
  AGENTS,
  agentsWanted,
  gauges,
  harnessOf,
  promptPower,
  showingTurn,
  termOf,
} from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import { bugsOf } from '../../../sim/systems/build'
import { tokenPrice, workerCap } from '../../../sim/systems/upgrades'
import type { GameState } from '../../../sim/types'
import { fmtCompact, fmtMoney, fmtTimer } from '../../format'
import { Icon } from '../../icons'
import { usePaneKeys } from '../../keys'
import { PROJECT } from '../../panes'
import { act, getState, useGame } from '../../store'
import { camCover } from '../camCover'
import type { Cover } from '../camCover'
import type { BodyProps } from '../types'
import { FLASH_SEC, flashOf, installAgentsEvents, refusalOf } from './events'
import { useTypingMode } from './typing'
import {
  busyNote,
  featureOf,
  keysToSend,
  pips,
  promptParts,
  steerTail,
  termState,
  terminalKey,
  ticketLabel,
  toolParts,
} from './view'
import type { BusyNote, SteerTail, TermState } from './view'
import './terminal.css'

installAgentsEvents()

/** A wrong key in type mode, struck through before the letter it missed until a right key or Backspace. */
interface Mark {
  text: string
  at: number
  key: string
  n: number
}

/** What a job on this chip's harness costs, about: a few dozen seeded jobs, kept per arrangement and mode. */
const costMemo = new Map<string, number>()
function jobCost(s: GameState, t: Terminal): number {
  const h = harnessOf(s, t.chip)
  const fast = s.agents.fast
  const price = tokenPrice(s)
  const cap = workerCap(s)
  const key = `${t.chip}|${h.head}|${h.slots.join()}|${fast}|${price}|${cap}`
  let v = costMemo.get(key)
  if (v === undefined) {
    const g = gauges(h, { jobs: 60, fast, price, cap, conductor: h.head })
    v = g.points * g.costPerPoint
    costMemo.set(key, v)
  }
  return v
}

const SPELL_OF = (s: GameState, chip: number): string => (chip === 0 ? 'RAW' : harnessOf(s, chip).spell)

function Header({ s, t, state }: { s: GameState; t: Terminal; state: TermState }) {
  const f = featureOf(s, t)
  const { dept, name } = ticketLabel(f)
  const x = f ? s.build.features[f] : null
  const done = f && x ? Math.min(1, x.done / FEATURES[f].points) : 0
  const known = f ? bugsOf(s, f, 'known').length : 0
  const job = t.job
  return (
    <div className="tm-head">
      <span className="tm-dept">{dept}</span>
      <span className="tm-feat">{name}</span>
      {known > 0 && <span className="tm-bugs">{known === 1 ? '1 bug' : `${known} bugs`}</span>}
      {x?.stamped && <span className="tm-stamp">✓</span>}
      <span className="tm-bar" title={`${Math.floor(done * 100)}%`}>
        <i style={{ width: `${done * 100}%` }} />
      </span>
      {t.auto && <span className="tm-auto">ON ITS OWN</span>}
      <span className={`tm-pips ${state}`} aria-label="The harness">
        {pips(s, t).map((p, i) => (
          <span key={i} className={`tm-pip ${p.state}`}>
            {p.label}
            {p.agents > 1 && <sub>{p.agents}</sub>}
            {p.left !== null && p.state === 'lit' && <em>{Math.ceil(p.left)}s</em>}
          </span>
        ))}
      </span>
      <span className={`tm-cost${s.agents.fast ? ' fast' : ''}`} title={job ? 'This job so far' : 'About what a job costs'}>
        {s.agents.fast && <Icon name="bolt" size={10} />}
        {job ? fmtMoney(job.cost) : `~${fmtCompact(jobCost(s, t))}`}
      </span>
    </div>
  )
}

const TAGS = 9

function LogLine({ l }: { l: Line }) {
  const tag = l.tag !== undefined && <b className={`tm-tag t${((l.tag - 1) % TAGS) + 1}`}>{l.tag}</b>
  if (l.kind === 'tool') {
    const p = toolParts(l.text)
    if (p)
      return (
        <div className="tm-l tool">
          {tag}
          <b>{p.verb}</b>
          <span className="tm-arg">({p.arg})</span> <Rest text={p.rest} />
        </div>
      )
  }
  // A permission prompt's line comes as "? Allow: ... [Y] [N]": the gutter draws the question mark for every question,
  // and the answers are 1 and 2 here (Y and N would be letters of the prompt), shown on the card over the log.
  const text = l.kind === 'ask' ? l.text.replace(/^\?\s*/, '').replace(/\s*\[Y\] \[N\]$/, '') : l.text
  return (
    <div className={`tm-l ${l.kind}`}>
      {tag}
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

/** The wrong turn on screen: what the agent is doing, big, and the seconds left to shout it down. */
function TurnCard({ t }: { t: Terminal }) {
  const turn = showingTurn(t.job)!
  const row = WRONG_TURNS.find((w) => w.id === turn.id)
  return (
    <div className="tm-card turn" role="alert">
      <span className="tm-card-head">
        Wrong turn <em>{Math.ceil(turn.left)}s</em>
      </span>
      <p className="tm-big">{row?.turn ?? 'Going somewhere you did not ask for.'}</p>
      <span className="tm-left">
        <i style={{ width: `${(100 * turn.left) / AGENTS.steerSec}%` }} />
      </span>
    </div>
  )
}

/**
 * A permission prompt: the command in big type and the two answers, by key or by click. `busy`: the player is typing
 * the next prompt into this compact terminal, where the band's own row would leave the card no room: what Enter would
 * do is said here, under the answers, in short.
 */
function AskCard({ t, busy }: { t: Terminal; busy: BusyNote | null }) {
  const ask = t.job!.pass!.ask!
  const answer = (allow: boolean) => () => act({ type: 'agents/answer', term: t.id, allow })
  return (
    <div className="tm-card ask" role="alert">
      <span className="tm-card-head">Allow?</span>
      <p className="tm-big">{ask.command}</p>
      <span className="tm-answers">
        <button onClick={answer(true)}>
          <kbd className="sm-key">1</kbd>Yes
        </button>
        <button onClick={answer(false)}>
          <kbd className="sm-key">2</kbd>No
        </button>
      </span>
      {busy && (
        <span className="tm-ask-busy" role="status">
          {`${interruptsWhen(busy)}: ${busy.reread} s re-read, billed.`}
        </span>
      )}
    </div>
  )
}

/**
 * Why a job is not working, in a bar at the log's foot, under the log's last line. It names the state while it lasts;
 * the log's own line said what happened when it began, in other words (verify-project-w2-r1: the same words twice).
 */
function heldText(s: GameState, t: Terminal, state: TermState): string | null {
  switch (state) {
    case 'paused':
      return 'Paused. Nothing burns.'
    case 'money':
      // Held jobs start again once the balance carries them AGENTS.resumeSec (build-rules-w3i): money is in hand till then.
      return `On hold till the money carries ${AGENTS.resumeSec} s`
    case 'reread':
      return 'Re-reading from the top'
    case 'agents': {
      const w = agentsWanted(s, t.job!)
      if (w.behind) return `On hold: in line behind terminal ${w.behind}`
      const busy = w.busy >= w.cap ? `all ${w.cap}` : `${w.busy} of ${w.cap}`
      return `On hold: ${busy} agents busy, this step needs ${w.need}`
    }
    default:
      return null
  }
}

/** A session that has printed nothing yet opens as Claude Code does: who it is, how it runs, where, and an ask. */
function Welcome({ s, t }: { s: GameState; t: Terminal }) {
  return (
    <div className="tm-welcome">
      <b>✻ Claude</b> {s.agents.fast ? 'fast mode' : 'regular mode'}
      <br />
      harness <b>{SPELL_OF(s, t.chip)}</b>
      <br />
      ~/{PROJECT}
      <p>Tell me what to build.</p>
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
 * its top lies turns on how its lines wrap beside the float: a few passes settle it, one read when nothing moved. It
 * runs on each draw and again as the log's box changes size, as it does while a window glides to its new cells.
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
    const width = Math.ceil(onRight ? right - cover.x + CAM_GAP : cover.x + cover.w + CAM_GAP - left)
    for (let pass = 0; pass < 4; pass++) {
      const top = foot - inner.offsetHeight
      const y0 = Math.max(0, camTop - top)
      const y1 = camFoot - top
      const want = width > 0 && y1 > y0 ? `${onRight ? 'right' : 'left'} ${width} ${Math.floor(y0)} ${Math.ceil(y1 - y0)}` : ''
      if (want === (f.dataset.at ?? '')) break
      f.dataset.at = want
      const [side, w, m, h] = want.split(' ')
      Object.assign(f.style, want ? { display: 'block', cssFloat: side, width: `${w}px`, marginTop: `${m}px`, height: `${h}px` } : { display: '' })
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

function Log(p: { s: GameState; t: Terminal; state: TermState; busy: BusyNote | null; cover: Cover | null }) {
  const { s, t, state, busy } = p
  const flash = flashOf(s, t.id)
  const held = heldText(s, t, state)
  const refs = useUnderCam(p.cover)
  return (
    <div className={`tm-log-box${held ? ' held' : ''}`}>
      {/* A wrong turn, a permission prompt and a moment's flash end the log, in its flow, so the log's last lines move
          up over them rather than under them (play3: a wrong turn's card, and a red $0.00, lay over the log's lines). */}
      <div className="tm-log" data-nofit ref={refs.log}>
        <div className="tm-lines" ref={refs.lines}>
          <i className="tm-log-cam" ref={refs.cam} aria-hidden />
          {t.lines.length === 0 && <Welcome s={s} t={t} />}
          {t.lines.map((l, i) => (
            <LogLine key={i} l={l} />
          ))}
          {flash && (
            <div key={flash.id} className={`tm-flash ${flash.tone}`} style={{ animationDuration: `${FLASH_SEC}s` }}>
              <b>{flash.head}</b>
              {flash.line && <span>{flash.line}</span>}
            </div>
          )}
          {state === 'steer' && <TurnCard t={t} />}
          {state === 'ask' && <AskCard t={t} busy={busy} />}
        </div>
      </div>
      {held && <span className={`tm-held ${state}`}>{held}</span>}
    </div>
  )
}

interface PromptProps {
  s: GameState
  t: Terminal
  focused: boolean
  mark: Mark | null
  state: TermState
  keep: number // typed characters shown before the cursor (promptParts)
  busy: boolean // typed into while a job runs: the band over it says what Enter would do
}

/**
 * Between the log and the prompt of a busy terminal while the player types into it: Enter now would interrupt the job
 * (play-w3f: a new player sent the next prompt mid-job by accident and lost it). Said before it happens, with the sim's
 * figures. It takes its own row, so nothing at the log's foot is under it, and it says what holds the job, since
 * waiting does nothing while the job waits for the player (verify-teach-w3g-r2: drawn over the log's foot, it covered a
 * permission prompt's 1 Yes and 2 No, and said "Wait, then ↵" while the job waited for that answer).
 */
/** Under the shortest prompt, Enter is refused and interrupts nothing: say when it starts to (verify-teach-w3g-r1). */
const interruptsWhen = (note: BusyNote): string =>
  note.short > 0 ? `After ${moreKeys(note.short)}, ↵ interrupts it` : '↵ now interrupts it'

function BusyBand({ note, state }: { note: BusyNote; state: TermState }) {
  const left = fmtTimer(note.left)
  const when = interruptsWhen(note)
  const [now, then] =
    state === 'ask'
      ? [`Waiting for your answer (1 or 2), then ${left} of work.`, 'Answer, wait, then ↵.']
      : state === 'paused'
        ? [`Paused, ${left} of work left.`, 'Resume, wait, then ↵.']
        : state === 'agents' || state === 'money'
          ? [`On hold, then ${left} of work.`, 'Wait, then ↵.']
          : [`Still working, ${left} left.`, 'Wait, then ↵.']
  return (
    <span className="tm-busy" role="status">
      {`${now} ${when}: this prompt is spent and the agent re-reads ${note.reread} s, billed. ${then}`}
    </span>
  )
}

function Prompt({ s, t, focused, mark, state, keep, busy }: PromptProps) {
  const p = t.prompt
  const parts = promptParts(p, keep)
  const steer = p.kind === 'steer'
  const turn = steer ? showingTurn(t.job) : null
  const marked = mark && mark.text === p.text && mark.at === p.at ? mark : null
  const nextChip = (): void => act({ type: 'agents/chip', term: t.id, chip: (t.chip + 1) % (s.agents.harnesses.length + 1) })
  const chip = SPELL_OF(s, t.chip)
  return (
    <div className={`tm-prompt${steer ? ' steer' : ''}${focused ? ' focus' : ''}${busy ? ' busy' : ''}`}>
      <button className={`tm-chip${t.chip === 0 ? ' raw' : ''}`} onClick={nextChip} title="The harness this prompt runs: [ and ]">
        {chip}
      </button>
      {/* Its tail is a preview, cut at its last line on purpose: the fit check skips it and checks the next letter. */}
      <p className="tm-text" data-nofit>
        <span className="tm-caret">›</span>
        {parts.cut && <span className="tm-dim">…</span>}
        <span className="tm-typed">{parts.typed}</span>
        {parts.filled && <span className="tm-typed">{parts.filled}</span>}
        {marked && <s className="tm-typo">{marked.key === ' ' ? '␣' : marked.key}</s>}
        {parts.next && (
          <span key={marked ? `m${marked.n}` : 'n'} className={`tm-next${focused ? ' on' : ''}${marked ? ' wrong' : ''}`}>
            {parts.next}
          </span>
        )}
        <span className="tm-dim">{parts.rest}</span>
      </p>
      {turn && (
        <span className="tm-left steer">
          <i style={{ width: `${(100 * turn.left) / AGENTS.steerSec}%` }} />
        </span>
      )}
      {!turn && <Power at={p.at} busy={state !== 'idle'} />}
    </div>
  )
}

/** Prompt power as the characters go in: the ticks are the shortest prompt Enter sends and a full one. */
function Power({ at, busy }: { at: number; busy: boolean }) {
  const max = promptPower(AGENTS.rambleChars)
  const pos = (chars: number): string => `${(100 * promptPower(chars)) / max}%`
  return (
    <span className={`tm-power${at >= AGENTS.minChars ? ' ok' : ''}${busy ? ' busy' : ''}`} aria-hidden>
      <i style={{ width: at > 0 ? pos(at) : 0 }} />
      <b style={{ left: pos(AGENTS.minChars) }} />
      <b style={{ left: pos(AGENTS.fullChars) }} />
    </span>
  )
}

/** The foot of a terminal without the keys: what it is doing, in a word or two. */
const STATUS: Record<TermState, string> = {
  idle: 'Idle',
  work: 'Working',
  reread: 'Working',
  agents: 'Waiting',
  money: 'Waiting',
  ask: 'Asking you',
  steer: 'Wrong turn',
  paused: 'Paused',
}

interface FootProps {
  s: GameState
  t: Terminal
  state: TermState
  focused: boolean
  band: boolean // the busy band is up, with the figures
  late: boolean // keys meant for a steer that landed were just dropped
}

// play-first10: "12 more to send" never said more of what, so the player guessed words.
/**
 * Keys, not letters: the count is the keys to press, spaces between words included, and each key types one in either
 * mode (verify-day1-w3h-r3: "4 more letters to send" with two letters and two spaces left); punctuation fills itself in
 * and is not counted (view.ts keysToSend).
 */
const moreKeys = (n: number) => `${n} more key${n === 1 ? '' : 's'}`

function Foot({ s, t, state, focused, band, late }: FootProps) {
  const refused = refusalOf(s, t.id)
  const p = t.prompt
  let hint: ReactNode
  if (late) hint = <span className="tm-refused">Too late: the wrong turn landed</span>
  else if (refused) hint = <span className="tm-refused">{refused}</span>
  else if (p.kind === 'steer') hint = <span className="tm-steer-hint">Type the steer, ↵ before it lands</span>
  else if (state !== 'idle') {
    // play-w3f: it said "it starts over", which it does not: the work stays, the prompt and a re-read are the cost.
    // The re-read is said here only until the band says it, and not in a narrow terminal, where the line was cut
    // mid-word ("10 more, then ↵ interrupts: 1 s r...", verify-teach-w3g-r2).
    const note = busyNote(s, t)
    const when = note && note.short > 0 ? `${moreKeys(note.short)}, then ↵ interrupts` : '↵ interrupts'
    hint = (
      <span className="tm-warn-hint">
        {when}
        {!band && <span className="tm-hint-more">{`: ${note?.reread ?? 1} s re-read`}</span>}
      </span>
    )
  }
  else if (keysToSend(p) > 0) hint = <span>{moreKeys(keysToSend(p))} to send</span>
  else hint = <span>↵ sends</span>
  const power = Math.round(100 * promptPower(p.at))
  return (
    <div className="tm-foot">
      {focused ? hint : <span className="tm-dim">{STATUS[state]}</span>}
      <span className="tm-gap" />
      {p.at > 0 && <span className="tm-num">{power}%</span>}
      <button
        className="tm-form"
        onClick={() => act({ type: 'agents/form', term: t.id, form: t.form === 'short' ? 'long' : 'short' })}
        title="Shout or ramble: \"
      >
        {t.form === 'short' ? 'Shout' : 'Ramble'}
      </button>
      {t.auto && (
        <button className="tm-stop" onClick={() => act({ type: 'agents/stop', term: t.id })}>
          Stop
        </button>
      )}
      {t.job && (
        <button
          className={`tm-pause${s.agents.paused ? ' on' : ''}`}
          onClick={() => act({ type: 'agents/pause', paused: !s.agents.paused })}
        >
          {s.agents.paused ? 'Resume' : 'PAUSE IT'}
        </button>
      )}
    </div>
  )
}

/**
 * Typed characters the prompt shows before the cursor: about two of its three lines in a terminal, and one of a
 * compact terminal's two, so the next letter to type is never under the cut at its last line (a 64-character window
 * put it on a third line in a 3x2 terminal).
 */
const KEEP = 64
const KEEP_COMPACT = 28

export default function TerminalBody({ pane, cells, onAir, focused }: BodyProps) {
  const s = useGame()
  const id = Number(pane.slice(5))
  const mode = useTypingMode()
  const [mark, setMark] = useState<Mark | null>(null)
  const tail = useRef<SteerTail | null>(null)
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!late) return
    const id = setTimeout(() => setLate(false), 2000)
    return () => clearTimeout(id)
  }, [late])
  usePaneKeys(pane, (k) => {
    if (k.key === 'Backspace') {
      // A struck wrong key goes first; then Backspace takes back the last letter, Option+Backspace the word (keys.ts
      // takeBack).
      const t = termOf(getState(), id)
      const struck = mark !== null && t !== undefined && mark.text === t.prompt.text && mark.at === t.prompt.at
      setMark(null)
      return struck && !k.alt
    }
    const now = getState()
    const out = terminalKey(k, now, id, mode)
    if (!out) return false
    const t = termOf(now, id)!
    const after = steerTail(tail.current, t, k, out, performance.now())
    tail.current = after.tail
    setLate(after.drop)
    if (after.drop) return true
    const typed = out[0]?.type === 'agents/key'
    if (typed) {
      const r = pressKey(t.prompt.text, t.prompt.at, k.key)
      setMark(r.kind === 'wrong' ? { text: t.prompt.text, at: t.prompt.at, key: k.key, n: (mark?.n ?? 0) + 1 } : null)
    }
    for (const a of out) act(a)
    return true
  })
  const t = termOf(s, id)
  if (!t) return <div className="sm-term gone">This terminal is closed.</div>
  const state = termState(s, t)
  const compact = cells.h <= 2
  const busy = focused && t.prompt.at > 0 ? busyNote(s, t) : null
  return (
    <div
      className={`sm-term${compact ? ' compact' : ''}${onAir ? ' air' : ''}${mode === 'mash' ? ' mash' : ''}`}
      data-state={state}
      data-cols={cells.w}
    >
      <Header s={s} t={t} state={state} />
      {/* In a compact terminal that asks, the card says it in short: the band's row would leave the card no room. */}
      <Log s={s} t={t} state={state} busy={compact ? busy : null} cover={camCover(s, pane)} />
      {busy && !(compact && state === 'ask') && <BusyBand note={busy} state={state} />}
      <Prompt
        s={s}
        t={t}
        focused={focused}
        mark={mark}
        state={state}
        keep={compact ? KEEP_COMPACT : KEEP}
        busy={busy !== null}
      />
      {!compact && <Foot s={s} t={t} state={state} focused={focused} band={busy !== null} late={late} />}
    </div>
  )
}
