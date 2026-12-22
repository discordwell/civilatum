// The work laptop: a painfully accurate government desktop. Mail or Slacker (one app in front at a time; user,
// 2026-11-30), the meeting bar and the SOC console, between two classification banners and above a taskbar. It fills its parent; the shell draws the
// bezel and the other laptop's glow around it, and this screen draws the work laptop's own toasts. The sim owns
// every rule: this screen reads useGame(), sends act(), and keeps only view state (WorkMemory).
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { INCIDENT_TUNING } from '../../sim/systems/incident'
import { workLocked } from '../../sim/systems/work'
import { canUse, isLookingAt } from '../../sim/util'
import type { Action, Email, GameEvent, SystemNode, Toast as SimToast, View, WorkApp } from '../../sim/types'
import { playSound, sfx } from '../audio'
import type { SoundId } from '../audio'
import { Toast, cx, fmtTimer } from '../kit'
import { digitOf, isTypingKey, useViewKeys } from '../shell/keys'
import { act, getState, inputMode, onEvents, useGame } from '../store'
import { clearMark, keyedOn, marked, typeKey, typedReply, typingRatio } from '../typing/hands'
import { waitsOnSpace } from '../typing/model'
import { Conferral } from './Conferral'
import { LockScreen } from './LockScreen'
import { Desktop, Taskbar } from './Chrome'
import type { TaskId } from './Chrome'
import { Inbox } from './Inbox'
import { MailDock, PREVIEW_SEC, Slacker, SlackerDock } from './Slacker'
import { forget, memoryOf } from './memory'
import type { Pop } from './memory'
import type { CheckRun } from './model'
import { ARCHIVE_ARM_MS, chatQueue, enterTarget, foldCount, frontPing, liveMeeting, nextMark, replyView, routeWorkKey, settled, showPing, showSelection, sortInbox, speedWord, slipOf } from './model'
import { Soc } from './Soc'
import { LAND_MS, WhileOut } from './WhileOut'
import { useBreachRate, useFlash, useJokes } from './hooks'
import './WorkScreen.css'

export function WorkScreen() {
  usePreviewLook()
  const s = useGame()
  // (user, 2026-11-27) Signing back in: the lock screen stands in for the desktop, so it cannot be read meanwhile.
  // A locked laptop you are not sitting at (walking away from it) shows its lock screen too.
  if (s.work.signin || (workLocked(s) && !isLookingAt(s, 'work'))) return <LockScreen s={s} signin={s.work.signin} />
  return <WorkLaptop />
}

/**
 * (user, 2026-11-27) Response time is the grade. The pop over an item you just answered: how fast you were, by the share
 * of its clock you had left. What it did to your job security shows at that meter, as every change does
 * (shell/SecurityCell.tsx).
 */
const answerPop = (shareLeft: number, right: boolean, wrongWord: string, at: number): Pop =>
  right ? { text: speedWord(shareLeft), tone: 'good', at } : { text: wrongWord, tone: 'bad', at }

const share = (left: number, total: number) => (total > 0 ? Math.max(0, Math.min(1, left / total)) : 0)

function WorkLaptop() {
  const s = useGame()
  const m = memoryOf(s)
  forget(m, s)
  const [, redraw] = useReducer((n: number) => n + 1, 0)

  // ---- view state ----
  const app = s.work.app
  const sorted = sortInbox(s.work.emails, s.clock.elapsedSec, m.sortKeys, m.sort)
  const now = performance.now()
  // Each app's front item comes up by itself only while you see it: an email that replaced yours while Slacker was in
  // front comes up when you Tab back, and waits SHOWN_ARM_MS from then. (Rules re-check, round 3) It came up unseen,
  // and the Backspace you meant for the email you had left archived it.
  if (app === 'mail') m.picked = showSelection(sorted, m.picked, now)
  const selectedId = m.picked.id
  if (selectedId && app === 'mail') m.read.add(selectedId)
  const selected = sorted.find((e) => e.id === selectedId) ?? null
  const queue = chatQueue(s.work.pings)
  if (app === 'chat') m.focus = showPing(s.work.pings, m.focus, now)
  const front = frontPing(s.work.pings, m.focus.id)
  // The keys that act on the front item unread (Enter, Backspace, Slacker's digits) light when they would act on it,
  // as a card's option numbers do at home.
  const keysLit = settled(app === 'mail' ? m.picked : m.focus, now)
  // (user, 2026-11-30) A message that arrives while the mail is in front shows a brief preview in Slacker's corner.
  const preview = app === 'mail' && m.preview && s.clock.elapsedSec - m.preview.at <= PREVIEW_SEC ? (queue.find((p) => p.id === m.preview!.pingId) ?? null) : null

  const [mash, setMash] = useState(0) // keystrokes into the selected email, for the field's flicker
  const flash = useFlash<TaskId>()
  const raise = useCallback(
    (id: TaskId) => {
      sfx('open', 'work')
      flash.set(id)
    },
    [flash.set],
  )
  const [jolt, setJolt] = useState(0)
  const jokes = useJokes<WorkApp>()
  const rate = useBreachRate(s.incident.breach, s.clock.elapsedSec)

  // (user, 2026-12-22) "when you go online it should feel a bit frenetic; you do have to deal with things that have come up
  // during your time away": it all lands at once, a ding each, with a slip that says how long you were gone.
  const [slip] = useState(() => (m.slip = slipOf(s, m.leftAt)))
  useEffect(() => {
    const dings: SoundId[] = slip ? [...Array(slip.emailed).fill('mail'), ...Array(slip.messaged).fill('ping'), ...Array(slip.hacked).fill('probe')] : []
    const timers = dings.slice(0, 8).map((id, i) => window.setTimeout(() => playSound(id, 'work'), 140 + i * LAND_MS))
    return () => {
      timers.forEach((t) => window.clearTimeout(t))
      const st = getState()
      memoryOf(st).leftAt = { day: st.clock.day, minute: st.clock.minute }
    }
  }, [slip])

  // Sitting down to unread chat: its preview shows again, so coming back to the laptop never hides a message.
  useEffect(() => {
    const st = getState()
    const first = chatQueue(st.work.pings)[0]
    if (first && st.work.app === 'mail') memoryOf(st).preview = { pingId: first.id, at: st.clock.elapsedSec }
  }, [])

  // Events the sim raises while one of our own actions runs (dispatch delivers them before act() returns).
  const heard = useRef<GameEvent[] | null>(null)
  useEffect(
    () =>
      onEvents((ev, st) => {
        heard.current?.push(ev)
        if (ev.type === 'calledOn') setJolt((n) => n + 1)
        else if (ev.type === 'pingArrived') memoryOf(st).preview = { pingId: ev.pingId, at: st.clock.elapsedSec }
        else if (ev.type === 'nodeContained') {
          // A containment finishes on a tick, not on a click. A blocked probe's pop reads the probe's clock from
          // when you started holding (it stands still while you hold); an isolated system just says so.
          const mem = memoryOf(st)
          const left = mem.holdLeft.get(ev.nodeId)
          mem.holdLeft.delete(ev.nodeId)
          const blocked = st.incident.nodes.find((n) => n.id === ev.nodeId)?.state === 'ok' && left !== undefined
          const pop: Pop = blocked
            ? { text: `${speedWord(share(left, INCIDENT_TUNING.probeWindowSec))}, ${fmtTimer(left)} to spare`, tone: 'good', at: st.clock.elapsedSec }
            : { text: 'Isolated', tone: 'good', at: st.clock.elapsedSec }
          mem.pops.set(`node:${ev.nodeId}`, pop)
        }
      }),
    [],
  )
  const send = useCallback((a: Action): GameEvent[] => {
    heard.current = []
    act(a)
    const evs = heard.current
    heard.current = null
    return evs
  }, [])

  // ---- actions ----
  const switchApp = useCallback(
    (to: WorkApp, pingId: string | null = null) => {
      if (pingId) m.focus = { id: pingId, at: -Infinity }
      if (to === s.work.app) {
        if (pingId) redraw()
        return
      }
      send({ type: 'work/app', app: to })
      sfx(getState().work.app === to ? 'open' : 'deny', 'work')
      flash.set(to === 'mail' ? 'mail' : 'chat')
      redraw()
    },
    [s, m, send, flash.set],
  )
  // Every move but a Shift+arrow, every click on a box and every archive ends a Shift+arrow run (model shiftCheck).
  const select = useCallback(
    (id: string | null, run?: CheckRun) => {
      m.trail = run ? run.trail : null
      if (run) m.checked = new Set(run.checked)
      const same = id === m.picked.id
      m.picked = { id, at: -Infinity } // picked: no wait for Backspace and Enter (model settled)
      if (same && !run) return
      if (id) sfx('open', 'work')
      redraw()
    },
    [m],
  )
  const toggleCheck = useCallback(
    (id: string) => {
      if (m.checked.has(id)) m.checked.delete(id)
      else m.checked.add(id)
      m.trail = null
      sfx('click', 'work')
      redraw()
    },
    [m],
  )
  const clearChecks = useCallback(() => {
    m.checked.clear()
    m.trail = null
    sfx('close', 'work')
    redraw()
  }, [m])
  const toggleSort = useCallback(() => {
    m.sort = m.sort === 'due' ? 'newest' : 'due'
    sfx('click', 'work')
    redraw()
  }, [m])
  const typeInto = useCallback(
    (e: Email) => {
      if (!canUse(s, 'work') || e.state !== 'open') return
      sfx('key', 'work')
      m.typedAt = performance.now()
      act({ type: 'work/typeReply', emailId: e.id, keys: 1 })
      setMash((n) => n + 1)
    },
    [s, m],
  )
  /**
   * (user, 2026-11-30) "type the words instead of keyboard mashing": one key of type mode into the email's reply. Only
   * the next letter types; a wrong one buzzes small and is marked; the reply keeps all it had.
   */
  const typeWords = useCallback(
    (e: Email, key: string) => {
      if (!canUse(s, 'work') || e.state !== 'open') return
      m.typedAt = performance.now()
      const { text, at } = typedReply(e)
      const r = typeKey('work', e.id, text, at, key, typingRatio(s, 'work'))
      if (r.kind === 'right' || r.kind === 'complete') {
        sfx('key', 'work')
        act({ type: 'work/typeReplyText', emailId: e.id, chars: r.to - at })
        setMash((n) => n + 1)
      } else if (r.kind === 'wrong' || r.kind === 'done') sfx('typo', 'work')
    },
    [s, m],
  )
  /** Pop each email a respond or an archive settled: how fast. */
  const popEmails = useCallback(
    (evs: readonly GameEvent[], shares: ReadonlyMap<string, number>): boolean => {
      const done = evs.filter((ev) => ev.type === 'emailHandled')
      for (const ev of done) {
        const left = shares.get(ev.emailId) ?? 0
        const pop: Pop = evs.some((x) => x.type === 'phishClicked' && x.emailId === ev.emailId)
          ? { text: 'Phished', tone: 'bad', at: s.clock.elapsedSec }
          : ev.result === 'unneeded'
            ? { text: 'Not needed', tone: 'info', at: s.clock.elapsedSec }
            : answerPop(left, ev.result === 'right', 'Wrong call', s.clock.elapsedSec)
        m.pops.set(`email:${ev.emailId}`, pop)
      }
      return done.length > 0
    },
    [s, m],
  )
  const respondTo = useCallback(
    (e: Email) => {
      const shares = new Map([[e.id, share(e.timeLeft, e.timeTotal)]])
      if (!popEmails(send({ type: 'work/respond', emailId: e.id }), shares)) return sfx('deny', 'work')
      sfx('send', 'work')
    },
    [send, popEmails],
  )
  const archiveIds = useCallback(
    (ids: readonly string[]) => {
      const shares = new Map(s.work.emails.filter((e) => ids.includes(e.id)).map((e) => [e.id, share(e.timeLeft, e.timeTotal)] as const))
      if (!popEmails(send({ type: 'work/archive', emailIds: [...ids] }), shares)) return sfx('deny', 'work')
      for (const id of ids) m.checked.delete(id)
      m.trail = null
      sfx('click', 'work')
      redraw()
    },
    [s, m, send, popEmails],
  )
  /** One question of a letter from Congress. The sim's event makes the sound. */
  const answerLetter = useCallback(
    (e: Email, choice: number) => {
      if (!send({ type: 'work/letter', emailId: e.id, choice }).some((ev) => ev.type === 'letterAnswered')) sfx('deny', 'work')
      redraw()
    },
    [send],
  )
  const answerPing = useCallback(
    (pingId: string, reply: number) => {
      const p = s.work.pings.find((x) => x.id === pingId && x.state === 'open')
      if (!p) return sfx('deny', 'work')
      const left = share(p.timeLeft, p.timeTotal)
      const evs = send({ type: 'work/ping', pingId, reply })
      const handled = evs.find((ev) => ev.type === 'pingHandled')
      if (!handled || handled.type !== 'pingHandled') return sfx('deny', 'work')
      m.chosen.set(pingId, reply)
      sfx('send', 'work')
      const at = s.clock.elapsedSec
      m.pops.set(`ping:${pingId}`, handled.grade === 'fine' ? { text: 'Fair enough', tone: 'info', at } : answerPop(left, handled.grade === 'right', 'Bad reply', at))
    },
    [s, m, send],
  )
  const focusPing = useCallback(
    (pingId: string | null) => {
      sfx('open', 'work')
      m.focus = { id: pingId, at: -Infinity }
      redraw()
    },
    [m],
  )
  const joinCall = useCallback(
    (meetingId: string) => {
      const evs = send({ type: 'work/joinMeeting', meetingId })
      sfx(evs.some((ev) => ev.type === 'meetingJoined') ? 'open' : 'deny', 'work')
    },
    [send],
  )
  const answerCall = useCallback(
    (meetingId: string) => {
      const c = s.work.meetings.find((x) => x.id === meetingId)?.callout
      const left = c ? share(c.timeLeft, c.timeTotal) : 0
      const evs = send({ type: 'work/answerCallout', meetingId })
      if (!evs.some((ev) => ev.type === 'calloutAnswered')) return sfx('deny', 'work')
      sfx('send', 'work')
      m.pops.set(`call:${meetingId}`, answerPop(left, true, '', s.clock.elapsedSec))
    },
    [s, m, send],
  )
  /** HR waits: call in to the improvement plan's call, which has the whole board (ui/call). */
  const callIn = useCallback(() => {
    const evs = send({ type: 'job/joinCall' })
    if (!evs.some((ev) => ev.type === 'callStarted')) sfx('deny', 'work')
  }, [send])
  const contain = useCallback(
    (n: SystemNode) => {
      const probeLeft = n.state === 'probed' ? n.timer : null
      act({ type: 'incident/contain', nodeId: n.id })
      const started = s.incident.containing?.nodeId === n.id
      if (started && probeLeft !== null) m.holdLeft.set(n.id, probeLeft)
      else m.holdLeft.delete(n.id)
      sfx(started ? 'click' : 'deny', 'work')
    },
    [s, m],
  )
  const restore = useCallback(
    (n: SystemNode) => {
      act({ type: 'incident/restore', nodeId: n.id })
      sfx(n.state === 'ok' ? 'click' : 'deny', 'work') // the sim moves the node in place
    },
    [],
  )
  const joke = useCallback(
    (text: string) => {
      sfx('deny', 'work') // every decorative button is a bureaucratic no
      jokes.say(text, getState().work.app)
    },
    [jokes.say],
  )

  useViewKeys('work', (e) => {
    // Typing the words, Backspace after a typo takes the mark away, as in any editor, and archives nothing.
    if ((e.key === 'Backspace' || e.key === 'Delete') && app === 'mail' && selected && inputMode() === 'type' && marked('work', selected.id, typedReply(selected).at)) {
      if (!e.repeat) clearMark('work', selected.id)
      return true
    }
    const keyed = inputMode() === 'type' ? keyedOn('work') : null
    const r = routeWorkKey(s, { selectedId, frontPingId: front?.id ?? null, checked: m.checked, trail: m.trail, keyed }, sorted, {
      key: e.key,
      shift: e.shiftKey,
      repeat: e.repeat,
      typing: isTypingKey(e),
      digit: digitOf(e),
      armed: performance.now() - m.typedAt >= ARCHIVE_ARM_MS,
      settled: settled(app === 'mail' ? m.picked : m.focus, performance.now()),
    })
    if (r === null) return false
    if (r === 'eat') return true
    if (r === 'deny') {
      sfx('deny', 'work')
      return true
    }
    if ('refuse' in r) {
      joke(r.refuse)
      return true
    }
    if ('select' in r) {
      select(r.select, r.run)
      return true
    }
    if ('ping' in r) {
      focusPing(r.ping)
      return true
    }
    if (r.type === 'work/typeReply') {
      const email = sorted.find((x) => x.id === r.emailId)
      if (email && inputMode() === 'type') typeWords(email, e.key)
      else if (email) typeInto(email)
    } else if (r.type === 'work/respond') {
      const email = sorted.find((x) => x.id === r.emailId)
      if (email) respondTo(email)
    } else if (r.type === 'work/letter') {
      const email = sorted.find((x) => x.id === r.emailId)
      if (email) answerLetter(email, r.choice)
    } else if (r.type === 'work/archive') archiveIds(r.emailIds)
    else if (r.type === 'work/app') switchApp(r.app)
    else if (r.type === 'work/ping') answerPing(r.pingId, r.reply)
    else if (r.type === 'work/joinMeeting') joinCall(r.meetingId)
    else if (r.type === 'job/joinCall') callIn()
    else if (r.type === 'work/answerCallout') {
      answerCall(r.meetingId)
      // Typing the words, the Space that unmutes you is also the one between two words of your reply: it types it
      // too, or every letter after it would be a typo (user, 2026-12-01: "keys weren't being registered").
      if (inputMode() === 'type' && app === 'mail' && selected) {
        const { text, at } = typedReply(selected)
        if (waitsOnSpace(text, at)) typeWords(selected, ' ')
      }
    } else act(r)
    return true
  })

  const live = liveMeeting(s.work.meetings)
  const enterTo = enterTarget(s, selected)
  const away = s.work.presence === 'away'
  const next = nextMark(s)
  const workToasts = s.toasts.filter((t) => t.side === 'work')

  return (
    <div className={`ws${live?.kind === 'callout' ? ' ws-called' : ''}`} data-view="work" data-app={app}>
      <div className="ws-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      <Desktop s={s} joke={joke} notices={workToasts.length > 0 ? <WorkToasts toasts={workToasts} /> : null}>
        <WhileOut s={s} slip={slip} />
        <div className="ws-top">
          <Conferral s={s} live={live} enterTo={enterTo} jolt={jolt} next={next} pops={m.pops} onJoin={joinCall} onAnswer={answerCall} onCallIn={callIn} />
        </div>
        {app === 'mail' ? (
          <Inbox
            s={s}
            sorted={sorted}
            selectedId={selectedId}
            checked={m.checked}
            sort={m.sort}
            onSelect={select}
            onCheck={toggleCheck}
            onClearChecks={clearChecks}
            onSort={toggleSort}
            onType={typeInto}
            onRespond={respondTo}
            onArchive={archiveIds}
            onAnswer={answerLetter}
            memory={m}
            reply={selected ? replyView(selected) : null}
            mash={mash}
            enterTo={enterTo}
            arming={!keysLit}
            next={next}
            raised={flash.on === 'mail'}
            status={jokes.line?.where === 'mail' ? jokes.line.text : null}
            joke={joke}
          />
        ) : (
          <Slacker s={s} front={front} queue={queue} memory={m} next={next} onAnswer={answerPing} onFocus={focusPing} arming={!keysLit} away={away} raised={flash.on === 'chat'} note={jokes.line?.where === 'chat' ? jokes.line.text : null} />
        )}
        <Soc s={s} rate={rate} raised={flash.on === 'soc'} next={next} pops={m.pops} onContain={contain} onRestore={restore} />
        {app === 'mail' ? (
          <SlackerDock queue={queue} preview={preview} next={next} onOpen={(id) => switchApp('chat', id)} />
        ) : (
          <MailDock s={s} open={sorted.filter((e) => e.state === 'open')} onOpen={() => switchApp('mail')} />
        )}
      </Desktop>
      <Taskbar s={s} live={live} raised={flash.on} onRaise={raise} onApp={switchApp} joke={joke} />
      <div className="ws-classif">{s.incident.publicKnown ? 'UNCLASSIFIED // ALSO ON THE NEWS' : 'UNCLASSIFIED // FOR OFFICIAL USE ONLY'}</div>
    </div>
  )
}

// ---------- toasts ----------

/**
 * The sim's toasts for the work side, drawn on the work laptop itself (the shell leaves them to this screen):
 * every one the sim keeps (TOAST.perSide), newest last, since their clocks wait while you look away. They take
 * the Agency Notice's place while any are up, so they never cover something you can click.
 * After a mishandled phish the sim's toast carries the tell; it gets a line of its own so it reads as the lesson.
 * When they do not all fit open, the oldest fold to a title bar that keeps their headline (foldCount), measured
 * once per new set of toasts.
 */
function WorkToasts({ toasts }: { toasts: readonly SimToast[] }) {
  const box = useRef<HTMLDivElement>(null)
  const ids = toasts.map((t) => t.id).join(' ')
  const [fold, setFold] = useState({ ids: '', n: 0 })
  const folded = fold.ids === ids ? fold.n : 0
  useLayoutEffect(() => {
    const el = box.current
    if (!el || fold.ids === ids || el.clientHeight === 0) return
    const open = [...el.children].map((c) => (c as HTMLElement).offsetHeight)
    const bar = el.querySelector<HTMLElement>('.k-toast-title')?.offsetHeight ?? 0
    setFold({ ids, n: foldCount(open, el.clientHeight, bar, parseFloat(getComputedStyle(el).rowGap) || 0) })
  })
  return (
    <div ref={box} className={cx('k-toasts', 'ws-toasts')} aria-live="polite">
      {toasts.map((t, i) => {
        const cut = t.text.indexOf(TELL)
        const head = cut < 0 ? t.text : t.text.slice(0, cut + 1)
        const shut = i < folded
        return (
          <Toast key={t.id} tone={t.tone} world="gov" leaving={t.ttl < 0.45} title={shut ? head : undefined} className={shut ? 'ws-toast-folded' : undefined}>
            {cut < 0 ? (
              t.text
            ) : (
              <>
                {head}
                <b className="ws-tell">{t.text.slice(cut + 2)}</b>
              </>
            )}
          </Toast>
        )
      })}
    </div>
  )
}
const TELL = '. The tell:'

// ---------- ?only=work ----------

/**
 * App frames `?only=work` in a laptop on the Stage. This turns your eyes to the work laptop there so its buttons
 * work (a fixture may have you looking elsewhere); `&look=0` leaves the fixture's view alone (to see Away).
 */
function usePreviewLook(): void {
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    if (q.get('only') !== 'work' || q.get('look') === '0') return
    const go = () => act({ type: 'player/look', view: 'work' satisfies View })
    go()
    const t = window.setTimeout(go, 50) // after the first tick, if the day had not started yet
    return () => window.clearTimeout(t)
  }, [])
}
