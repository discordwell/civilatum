// The work laptop: a painfully accurate government desktop. Mail, chat pings, the meeting bar and the SOC
// console, between two classification banners and above a taskbar. It fills its parent; the shell draws the
// bezel and the other laptop's glow around it, and this screen draws the work laptop's own toasts. The sim owns
// every rule: this screen reads useGame(), sends act(), and keeps only view state (WorkMemory).
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { INCIDENT_TUNING } from '../../sim/systems/incident'
import { workLocked } from '../../sim/systems/work'
import { canUse, isLookingAt } from '../../sim/util'
import type { Action, Email, EmailAction, GameEvent, SystemNode, Toast as SimToast, View } from '../../sim/types'
import { sfx } from '../audio'
import { Toast, cx, fmtTimer, signed } from '../kit'
import { digitOf, isTypingKey, useViewKeys } from '../shell/keys'
import { act, onEvents, useGame } from '../store'
import { Conferral } from './Conferral'
import { LockScreen } from './LockScreen'
import { Desktop, Taskbar } from './Chrome'
import type { TaskId } from './Chrome'
import { Inbox } from './Inbox'
import { Messenger } from './Messenger'
import { forget, memoryOf } from './memory'
import type { Pop } from './memory'
import { enterTarget, foldCount, frontPing, liveMeeting, nextMark, pickSelection, replyView, routeWorkKey, sortInbox, speedWord } from './model'
import { Soc } from './Soc'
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

/** The sum of the job-security changes among `evs`, or null when there were none. */
function securityOf(evs: readonly GameEvent[]): number | null {
  let sum: number | null = null
  for (const ev of evs) if (ev.type === 'security') sum = (sum ?? 0) + ev.delta
  return sum
}

/**
 * (user, 2026-11-27) Response time is the grade. The pop over an item you just answered: how fast you were, by
 * the share of its clock you had left, and what the sim did to your job security for it.
 */
function answerPop(evs: readonly GameEvent[], shareLeft: number, right: boolean, wrongWord: string, at: number): Pop {
  const sec = securityOf(evs)
  const num = sec === null ? '' : ` ${signed(sec, (a) => a.toFixed(1))}`
  return right ? { text: `${speedWord(shareLeft)}${num}`, tone: 'good', at } : { text: `${wrongWord}${num}`, tone: 'bad', at }
}

const share = (left: number, total: number) => (total > 0 ? Math.max(0, Math.min(1, left / total)) : 0)

function WorkLaptop() {
  const s = useGame()
  const m = memoryOf(s)
  forget(m, s)
  const [, redraw] = useReducer((n: number) => n + 1, 0)

  // ---- view state ----
  const sorted = sortInbox(s.work.emails, s.clock.elapsedSec, m.sortKeys)
  const selectedId = pickSelection(sorted, m.pickedId)
  m.pickedId = selectedId
  if (selectedId) m.read.add(selectedId)
  const selected = sorted.find((e) => e.id === selectedId) ?? null
  const front = frontPing(s.work.pings, m.focusPingId)

  const [mash, setMash] = useState(0) // keystrokes into the selected email, for the field's flicker
  const [task, setTask] = useState<TaskId>('mail')
  const flash = useFlash<TaskId>()
  const raise = useCallback(
    (id: TaskId) => {
      sfx('open', 'work')
      setTask(id)
      flash.set(id)
    },
    [flash.set],
  )
  const [jolt, setJolt] = useState(0)
  const jokes = useJokes()
  const rate = useBreachRate(s.incident.breach, s.clock.elapsedSec)

  // Events the sim raises while one of our own actions runs (dispatch delivers them before act() returns).
  const heard = useRef<GameEvent[] | null>(null)
  useEffect(
    () =>
      onEvents((ev, st) => {
        heard.current?.push(ev)
        if (ev.type === 'calledOn') setJolt((n) => n + 1)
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
  const select = useCallback(
    (id: string | null) => {
      if (id === m.pickedId) return
      m.pickedId = id
      if (id) sfx('open', 'work')
      redraw()
    },
    [m],
  )
  const typeInto = useCallback(
    (e: Email) => {
      if (!canUse(s, 'work') || e.state !== 'open') return
      sfx('key', 'work')
      act({ type: 'work/typeReply', emailId: e.id, keys: 1 })
      setMash((n) => n + 1)
    },
    [s],
  )
  const actOn = useCallback(
    (e: Email, action: EmailAction) => {
      const left = share(e.timeLeft, e.timeTotal)
      const evs = send({ type: 'work/email', emailId: e.id, action })
      const handled = evs.find((ev) => ev.type === 'emailHandled')
      if (!handled || handled.type !== 'emailHandled') return sfx('deny', 'work')
      const phish = evs.some((ev) => ev.type === 'phishClicked')
      m.did.set(e.id, { action, phish })
      sfx(action === 'reply' ? 'send' : 'click', 'work')
      m.pops.set(`email:${e.id}`, phish ? { text: 'Phished', tone: 'bad', at: s.clock.elapsedSec } : answerPop(evs, left, handled.correct, 'Wrong call', s.clock.elapsedSec))
    },
    [s, m, send],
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
      m.pops.set(`ping:${pingId}`, answerPop(evs, left, handled.good, 'Bad reply', s.clock.elapsedSec))
    },
    [s, m, send],
  )
  const focusPing = useCallback(
    (pingId: string | null) => {
      sfx('open', 'work')
      m.focusPingId = pingId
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
      m.pops.set(`call:${meetingId}`, answerPop(evs, left, true, '', s.clock.elapsedSec))
    },
    [s, m, send],
  )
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
      jokes.say(text)
    },
    [jokes.say],
  )

  useViewKeys('work', (e) => {
    const r = routeWorkKey(s, { selectedId, frontPingId: front?.id ?? null }, sorted, {
      key: e.key,
      shift: e.shiftKey,
      repeat: e.repeat,
      typing: isTypingKey(e),
      digit: digitOf(e),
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
      select(r.select)
      return true
    }
    if (r.type === 'work/typeReply') {
      const email = sorted.find((x) => x.id === r.emailId)
      if (email) typeInto(email)
    } else if (r.type === 'work/email') {
      const email = sorted.find((x) => x.id === r.emailId)
      if (email) actOn(email, r.action)
    } else if (r.type === 'work/ping') answerPing(r.pingId, r.reply)
    else if (r.type === 'work/joinMeeting') joinCall(r.meetingId)
    else if (r.type === 'work/answerCallout') answerCall(r.meetingId)
    else act(r)
    return true
  })

  const live = liveMeeting(s.work.meetings)
  const enterTo = enterTarget(s, selected)
  const away = s.work.presence === 'away'
  const next = nextMark(s)
  const workToasts = s.toasts.filter((t) => t.side === 'work')

  return (
    <div className={`ws${live?.kind === 'callout' ? ' ws-called' : ''}`} data-view="work">
      <div className="ws-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      <Desktop s={s} joke={joke} notices={workToasts.length > 0 ? <WorkToasts toasts={workToasts} /> : null}>
        <div className="ws-top">
          <Conferral s={s} live={live} enterTo={enterTo} jolt={jolt} next={next} pops={m.pops} onJoin={joinCall} onAnswer={answerCall} />
        </div>
        <Inbox
          s={s}
          sorted={sorted}
          selectedId={selectedId}
          onSelect={select}
          onType={typeInto}
          onAct={actOn}
          memory={m}
          reply={selected ? replyView(selected) : null}
          mash={mash}
          enterTo={enterTo}
          next={next}
          raised={flash.on === 'mail'}
          status={jokes.line}
          joke={joke}
        />
        <Soc s={s} rate={rate} raised={flash.on === 'soc'} next={next} pops={m.pops} onContain={contain} onRestore={restore} />
        <Messenger s={s} front={front} memory={m} next={next} onAnswer={answerPing} onFocus={focusPing} away={away} raised={flash.on === 'chat'} />
      </Desktop>
      <Taskbar s={s} live={live} raised={task} onRaise={raise} joke={joke} />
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
