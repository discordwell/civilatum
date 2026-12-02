// One agent's terminal pane. What it shows depends on researched visibility (mods.agentVisibility):
//   0  the raw terminal: no status chip, no glow, no bars. Read the last line. Commands that would only appear for
//      one status (git reset --hard, switch account) sit in a toolbar that is always there, so they tell you nothing.
//      An agent going off the rails says so in its text and nowhere else.
//   1  a status chip, the pane glows in its status colour, those commands appear only when they apply, and an
//      OFF THE RAILS stamp lands on the pane when an incident fires.
//   2  momentum bar, run timer, a drift warning, and what a prompt bought popping off the header.
// Token Meter (mods.effMeter) puts the agent's efficiency in the header: output per usage unit (user, 2026-11-30:
// "there should be an 'agent efficiency' metric (I can do research to see it)").
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { agentEfficiency, canSend, closeRefusal, currentCard, draftQuality, inWorkflow } from '../../../sim/systems/agents'
import { agentSlots } from '../../../sim/systems/compute'
import { isHangry } from '../../../sim/systems/economy'
import { upgradeDef } from '../../../sim/systems/upgrades'
import { DAY_START_MIN } from '../../../sim/types'
import type { Agent, AgentTarget, GameState } from '../../../sim/types'
import { fmtClock } from '../../../sim/util'
import { Button, DevPane, HoldButton, Kbd, Meter, StatusPill, cx, fmtTimer } from '../../kit'
import { sfx } from '../../audio'
import { inputMode } from '../../store'
import { handOn, typedPrompt, typingRatio, useHands } from '../../typing/hands'
import { TypeAhead } from '../../typing/TypeAhead'
import { answer, mash, openTab, send, tap } from './hands'
import { ANSWER_KEYS } from './homeKeys'
import { LandingPop, OffRailsStamp, SendBurst } from './Arcade'
import type { OutcomePin, PaneJuice } from './juice'
import { accountTag, isSpent, momentumScale, sameTarget, statusView, switchBlock, targetLabel } from './model'
import { TermLines } from './TermLines'

const upgradeName = (id: string) => upgradeDef(id)?.name
/** Usage resets each morning, when the day starts. */
const RESET_AT = fmtClock(DAY_START_MIN)

const OUTCOME_TAG: Record<OutcomePin['by'], [right: string, wrong: string]> = {
  you: ['right call', 'wrong call'],
  punt: ['it guessed right', 'it guessed wrong'],
  agent: ['decided alone, right', 'decided alone, wrong'],
}

export interface AgentPaneProps {
  s: GameState
  agent: Agent
  focused: boolean
  /** The answer keys (homeKeys ANSWER_KEYS) answer this agent's permission prompt (see permissionTarget): lit once
   * armed, null for another's. */
  yn: 'armed' | 'arming' | null
  /** Index in the list, for the tmux-style window number. */
  index: number
  juice: PaneJuice
  /** Bring a deciding agent's card up (it may have been put off for later). */
  onOpenCard: (agentId: string) => void
  style?: CSSProperties
}

export function AgentPane({ s, agent: a, focused, yn, index, juice, onOpenCard, style }: AgentPaneProps) {
  const vis = s.mods.agentVisibility
  const view = statusView(a)
  const lit = vis >= 1
  const pin = juice.pin
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  const toggleMenu = () => {
    sfx(menu ? 'close' : 'open', 'home')
    setMenu(!menu)
  }
  const focus = () => {
    if (!focused) tap({ type: 'player/focusAgent', agentId: a.id })
  }
  return (
    <DevPane
      className={cx('ap', `ap-s-${a.status}`, lit && 'ap-lit', focused && 'ap-focused')}
      style={style}
      glow={lit && a.status !== 'offline' ? view.tone : undefined}
      pulse={lit && view.pulse}
      focused={focused}
      onClick={focus}
      label={`${a.name}${lit ? `, ${view.label}` : ''}`}
      bodyClassName="ap-body"
      header={<PaneHead s={s} a={a} index={index} juice={juice} menu={menu} onMenu={toggleMenu} />}
    >
      {vis >= 2 && a.status !== 'offline' && <StatsStrip s={s} a={a} />}
      <TermLines lines={a.lines} account={s.compute.accounts.find((x) => x.id === a.accountId)?.label ?? 'none'} keys={ANSWER_KEYS[inputMode()]} />
      {a.status === 'blocked' && a.permission && <PermissionBox a={a} yn={yn} />}
      {a.status === 'deciding' && a.decision && <DecisionPlate a={a} focused={focused} onOpen={() => onOpenCard(a.id)} />}
      {pin && a.lastOutcome && a.status !== 'deciding' && (
        <div className={cx('ap-outcome', pin.correct ? 'is-right' : 'is-wrong')}>
          <span className="ap-outcome-tag">{OUTCOME_TAG[pin.by][pin.correct ? 0 : 1]}</span>
          <span className="ap-outcome-text">{a.lastOutcome}</span>
        </div>
      )}
      {a.status !== 'offline' && (focused ? <PromptBox s={s} a={a} /> : a.draft && <DraftPeek a={a} />)}
      {a.status !== 'offline' && <Toolbar s={s} a={a} menu={menu} onMenu={toggleMenu} />}
      {a.status !== 'offline' && menu && <AgentMenu s={s} a={a} onClose={closeMenu} />}
      {a.status === 'offline' && <OfflinePlate s={s} a={a} />}
      {juice.burst && <SendBurst burst={juice.burst} />}
      {lit && juice.stamp && <OffRailsStamp stamp={juice.stamp} />}
    </DevPane>
  )
}

function PaneHead({ s, a, index, juice, menu, onMenu }: { s: GameState; a: Agent; index: number; juice: PaneJuice; menu: boolean; onMenu: () => void }) {
  const vis = s.mods.agentVisibility
  const view = statusView(a)
  const acct = s.compute.accounts.find((x) => x.id === a.accountId)
  return (
    <>
      {vis >= 1 && (
        <StatusPill tone={view.tone} tilt={view.tilt} className="ap-chip">
          <span className="ap-chip-long">{view.label}</span>
          <span className="ap-chip-short">{view.short}</span>
        </StatusPill>
      )}
      <span className="ap-name">
        <span className="ap-win">{index}:</span>
        {a.name}
      </span>
      <button
        type="button"
        className={cx('ap-target', menu && 'is-on')}
        title="What this agent works on: click to point it elsewhere"
        data-menu-toggle
        disabled={a.status === 'offline'}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation()
          onMenu()
        }}
      >
        <span className="ap-target-l">{targetLabel(a.target, upgradeName)}</span>
        <span className="ap-target-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      <span className={cx('ap-acct', acct && isSpent(acct) && 'is-spent')} title={acct ? `${acct.label}${isSpent(acct) ? ': spent' : ''}` : 'No account'}>
        {accountTag(s, a.accountId)}
      </span>
      {inWorkflow(a) && (
        <span
          className="ap-auto"
          title={a.autonomous ? `Long-running mode: never stops to ask, ${s.mods.orchestrated ? 'takes the next ticket' : 'drifts'} instead` : "The orchestrator's ticket: long-running until it ends"}
        >
          ∞
        </span>
      )}
      <span className="ap-head-gap" />
      {(vis >= 2 || s.mods.effMeter) && a.status !== 'offline' && <Efficiency s={s} a={a} pop={vis >= 2 ? juice.pop : undefined} />}
      <KillButton a={a} />
    </>
  )
}

function timerText(a: Agent): string {
  switch (a.status) {
    case 'working':
      return `${fmtTimer(a.runLeft)} left`
    case 'drifting':
      return a.drift > 0 ? `drift ${Math.round(a.drift * 100)}%` : 'on its own'
    case 'blocked':
      return `waited ${fmtTimer(a.permission?.waited ?? 0)}`
    case 'deciding':
      return `waited ${fmtTimer(a.decision?.waited ?? 0)}`
    case 'idle':
      return 'idle'
    case 'limited':
      return `resets ${RESET_AT}`
    case 'offline':
      return 'no slot'
  }
}

/**
 * With Token Meter: the agent's efficiency, big, as output per usage unit over the last moments (100% is a full prompt
 * on course, alone). At visibility 2, what a prompt bought pops off it ("+18% output"), or off an empty spot before
 * Token Meter. Below visibility 2 nothing pops: the meter is the only number.
 */
function Efficiency({ s, a, pop }: { s: GameState; a: Agent; pop: PaneJuice['pop'] }) {
  const eff = s.mods.effMeter ? agentEfficiency(a) : null
  const pct = eff === null ? null : Math.round(eff * 100)
  return (
    <span
      className={cx('ap-eff', pct !== null && pct >= 90 && 'is-good', pct !== null && pct < 60 && 'is-bad')}
      title={pct === null ? undefined : 'Efficiency: output per usage unit. 100% is a full prompt, on course, alone.'}
    >
      {pct !== null && (
        <>
          {pct}
          <small>%</small>
        </>
      )}
      {pop && <LandingPop pop={pop} />}
    </span>
  )
}

/**
 * Visibility 2: momentum and the run timer under the header. A drifting agent's strip turns coral, with the drift
 * growing out from the middle of its top edge.
 */
function StatsStrip({ s, a }: { s: GameState; a: Agent }) {
  const drifting = a.drift > 0 || a.momentum < 0
  return (
    <div className={cx('ap-strip', drifting && 'is-drifting', a.rate === 0 && a.momentum > 0 && 'is-held')}>
      {drifting && <i className="ap-drift" style={{ ['--v' as string]: Math.min(1, a.drift) }} />}
      <span className="ap-strip-label">momentum</span>
      <span className="ap-mom" title="Momentum: how hard the last prompt is still pushing">
        <Meter
          value={a.momentum < 0 ? -a.momentum / Math.max(0.1, -s.mods.driftFloor) : a.momentum / momentumScale(s)}
          tone={a.momentum < 0 ? 'bad' : 'good'}
          fromRight={a.momentum < 0}
          size="sm"
          label="Momentum"
        />
      </span>
      <span className={cx('ap-timer', drifting && 'is-bad')}>
        {drifting ? (
          <>
            drift {Math.round(a.drift * 100)}%<span className="ap-long">: making slop</span>
          </>
        ) : (
          timerText(a)
        )}
      </span>
    </div>
  )
}

/** Close the pane. Two clicks, so a stray one does not delete an agent mid-run. */
function KillButton({ a }: { a: Agent }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = window.setTimeout(() => setArmed(false), 2200)
    return () => window.clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      className={cx('ap-kill', armed && 'is-armed')}
      title={armed ? 'Click again to close this pane' : 'Close pane (kills the agent)'}
      aria-label={armed ? `Confirm: close ${a.name}` : `Close ${a.name}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation()
        if (armed) return tap({ type: 'agents/kill', agentId: a.id })
        sfx('click', 'home')
        setArmed(true)
      }}
    >
      {armed ? 'close?' : '×'}
    </button>
  )
}

function PermissionBox({ a, yn }: { a: Agent; yn: 'armed' | 'arming' | null }) {
  const p = a.permission!
  const keys = yn !== null ? ANSWER_KEYS[inputMode()] : null
  return (
    <div className={cx('ap-perm', yn === 'arming' && 'is-arming')} onClick={(e) => e.stopPropagation()}>
      <div className="ap-perm-q">
        Allow <code>{p.command}</code>?
      </div>
      <div className="ap-perm-yn">
        <Button size="sm" keyHint={keys?.allow} onClick={() => answer(a, true)}>
          allow
        </Button>
        <Button size="sm" keyHint={keys?.deny} onClick={() => answer(a, false)}>
          deny
        </Button>
        <span className="ap-perm-hint">judge it by the command</span>
      </div>
    </div>
  )
}

/** A deciding pane that is not showing its card: the question, and a way to open it (Enter, on the focused pane). */
function DecisionPlate({ a, focused, onOpen }: { a: Agent; focused: boolean; onOpen: () => void }) {
  const card = currentCard(a)
  return (
    <button
      type="button"
      className="ap-decide"
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
    >
      <span className="ap-decide-mark" aria-hidden="true">
        ◆
      </span>
      <span className="ap-decide-q">{card ? card.question : 'It wants a decision.'}</span>
      <span className="ap-decide-go">
        open card
        {focused && <Kbd k="Enter" size="sm" />}
      </span>
    </button>
  )
}

/**
 * The prompt being typed on the focused pane, against the dimmed rest of the prompt, with its quality. Typing the
 * words (user, 2026-11-30: "type the words instead of keyboard mashing"), the rest is the text to type, from the start.
 */
function PromptBox({ s, a }: { s: GameState; a: Agent }) {
  useHands()
  const { minPromptChars: min, fullPromptChars: full } = s.mods
  const len = a.draft.length
  const quality = draftQuality(s, a)
  const ready = canSend(s, a)
  const words = inputMode() === 'type'
  const tail = words ? 40 : 150 // typing the words, the text ahead matters more than what is behind
  const typed = len > tail ? `…${a.draft.slice(-tail)}` : a.draft
  const ghost = !words && a.draftGoal.startsWith(a.draft) ? a.draftGoal.slice(len, len + 80) : ''
  const ahead = words ? typedPrompt(s, a) : null
  const hand = ahead ? handOn('home', a.id, ahead.at) : null
  // A short pane caps the draft at a line or two: keep the caret's line in view, the start of the prompt scrolls off.
  const box = useRef<HTMLDivElement>(null)
  const caret = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const b = box.current
    const c = caret.current
    if (!b || !c) return
    const line = parseFloat(getComputedStyle(b).lineHeight) || 18
    const shown = Math.max(1, Math.round(b.clientHeight / line))
    b.scrollTop = Math.max(0, Math.floor(c.offsetTop / line) + 1 - shown) * line
  })
  return (
    <div className="ap-prompt" onClick={(e) => e.stopPropagation()}>
      <div className={cx('ap-draft', words && 'ap-draft-words')} ref={box}>
        <span className="ap-caret-mark">›</span>
        {len === 0 && !words ? (
          <span className="ap-placeholder">mash any letter to write a prompt</span>
        ) : (
          <span className="ap-typed">{typed}</span>
        )}
        <i className="ap-caret" aria-hidden="true" ref={caret} />
        {ghost && <span className="ap-ghost">{ghost}</span>}
        {ahead && hand && <TypeAhead className="ap-ahead" text={ahead.text} at={ahead.at} credit={hand.credit} ratio={typingRatio(s, 'home')} mark={hand.mark} fog={isHangry(s)} max={110} />}
      </div>
      <div className="ap-prompt-row">
        <span className="ap-q" title={`A prompt sends at ${min} characters and is at full strength at ${full}`}>
          <Meter
            value={quality}
            tone={quality >= 1 ? 'good' : ready ? 'info' : 'warn'}
            size="sm"
            marks={[{ at: min / Math.max(1, full), tone: 'neutral' }]}
            label="Prompt quality"
          />
          <span className="ap-q-text">{len >= min ? `quality ${Math.round(quality * 100)}%` : `${min - len} more to send`}</span>
        </span>
        {!words && (
          <HoldButton size="sm" onFire={() => mash(s, a)}>
            hold to type
          </HoldButton>
        )}
        <Button size="sm" variant={ready ? 'primary' : 'default'} keyHint="Enter" disabled={!ready} onClick={() => send(s, a)}>
          send
        </Button>
      </div>
    </div>
  )
}

function DraftPeek({ a }: { a: Agent }) {
  return (
    <div className="ap-peek">
      <span className="ap-caret-mark">›</span>
      {a.draft}
    </div>
  )
}

/** The toolbar under the prompt. Commands that only apply to one status show only then, once there is a status line. */
function Toolbar({ s, a, menu, onMenu }: { s: GameState; a: Agent; menu: boolean; onMenu: () => void }) {
  const lit = s.mods.agentVisibility >= 1
  const showReset = !lit || a.status === 'drifting'
  const showSwitch = !lit || a.status === 'limited'
  const offRails = statusView(a).tone === 'bad'
  const stuck = switchBlock(s, a)
  return (
    <div className="ap-tools" onClick={(e) => e.stopPropagation()}>
      <Button size="sm" className="ap-extra" active={menu} data-menu-toggle onClick={onMenu} title="Point this agent at the game, at cleaning up slop, or at a research">
        → {targetLabel(a.target, upgradeName)} ▾
      </Button>
      {s.mods.autonomousUnlocked && (
        <Button
          size="sm"
          className="ap-extra"
          active={a.autonomous}
          onClick={() => tap({ type: 'agents/setAutonomous', agentId: a.id, on: !a.autonomous })}
          title={`Long-running mode: the agent never stops to ask. ${s.mods.orchestrated ? 'The orchestrator hands it the next ticket' : 'It drifts'} instead.`}
        >
          ∞ long-running {a.autonomous ? 'on' : 'off'}
        </Button>
      )}
      <span className="ap-tools-gap" />
      {showReset && (
        <Button
          size="sm"
          variant={lit && offRails ? 'danger' : 'default'}
          className={cx(lit && offRails && 'ap-urgent')}
          onClick={() => tap({ type: 'agents/reset', agentId: a.id })}
          title="Throw away what it did since the last good commit"
        >
          git reset --hard
        </Button>
      )}
      {showSwitch && (
        <Button
          size="sm"
          variant={lit && !stuck ? 'warn' : 'default'}
          className={cx(lit && !stuck && 'ap-urgent')}
          disabled={stuck !== null}
          onClick={() => tap({ type: 'agents/switchAccount', agentId: a.id })}
          title={stuck ? `Nothing to switch to: ${stuck}` : 'Move this agent to an account with usage left'}
        >
          switch account
        </Button>
      )}
    </div>
  )
}

/**
 * What the agent works on, and long-running mode once researched. Opens from the toolbar or from the target in the
 * header, so a pane too short for its toolbar can still be pointed somewhere.
 */
function AgentMenu({ s, a, onClose }: { s: GameState; a: Agent; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: PointerEvent) => {
      const t = e.target as Element
      if (!root.current?.contains(t) && !t.closest?.('[data-menu-toggle]')) onClose()
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [onClose])
  const targets: AgentTarget[] = [{ kind: 'game' }, { kind: 'refactor' }, ...s.upgrades.active.map((r): AgentTarget => ({ kind: 'upgrade', id: r.id }))]
  return (
    <div ref={root} className="ap-picker" role="menu" onClick={(e) => e.stopPropagation()}>
      <div className="ap-picker-head">Point {a.name} at</div>
      {targets.map((t) => {
        const on = sameTarget(t, a.target)
        return (
          <button
            key={t.kind === 'upgrade' ? t.id : t.kind}
            type="button"
            role="menuitemradio"
            aria-checked={on}
            className={cx('ap-pick', on && 'is-on')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onClose()
              if (on) sfx('close', 'home')
              else tap({ type: 'agents/setTarget', agentId: a.id, target: t })
            }}
          >
            <b>{t.kind === 'game' ? 'The game' : t.kind === 'refactor' ? 'Refactor' : `Research: ${targetLabel(t, upgradeName)}`}</b>
            <small>{t.kind === 'game' ? 'output becomes progress' : t.kind === 'refactor' ? 'output cleans up slop' : 'output fills its agent work'}</small>
          </button>
        )
      })}
      {s.upgrades.active.length === 0 && <div className="ap-picker-none">Start a research to point agents at it.</div>}
      {s.mods.autonomousUnlocked && (
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={a.autonomous}
          className={cx('ap-pick', 'ap-pick-auto', a.autonomous && 'is-on')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => tap({ type: 'agents/setAutonomous', agentId: a.id, on: !a.autonomous })}
        >
          <b>∞ Long-running mode: {a.autonomous ? 'on' : 'off'}</b>
          <small>never stops to ask; {s.mods.orchestrated ? 'takes the next ticket' : 'drifts off the rails'} instead</small>
        </button>
      )}
    </div>
  )
}

function OfflinePlate({ s, a }: { s: GameState; a: Agent }) {
  const slots = agentSlots(s)
  // An agent waiting on your answer keeps its pane, offline or not (the sim refuses the close).
  const waiting = closeRefusal(a) !== null
  return (
    <div className="ap-offline" onClick={(e) => e.stopPropagation()}>
      <b>No machine slot</b>
      <span>
        All {slots} slot{slots === 1 ? ' is' : 's are'} taken, so {a.name} is not running.
        {waiting && ` It still waits on your ${a.permission ? 'permission' : 'decision'}: give it a slot back to answer.`}
      </span>
      <span className="ap-offline-acts">
        <Button size="sm" variant="primary" onClick={() => openTab(s.player.homeTab, 'cloud')}>
          Rent a cloud box
        </Button>
        <Button size="sm" disabled={waiting} title={waiting ? `${a.name} waits on your answer. Answer it before you close the pane.` : undefined} onClick={() => tap({ type: 'agents/kill', agentId: a.id })}>
          Close this pane
        </Button>
      </span>
    </div>
  )
}
