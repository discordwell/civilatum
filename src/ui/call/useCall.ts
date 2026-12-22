// How a call runs, for whatever draws it: the line being said, how much of it has been said so far, the questions,
// and the keys. Space, Enter or a click finishes the line and then goes to the next, at the player's own pace. The
// 1, 2 and 3 keys put a question in the chat. Esc (or the skip button) goes to the script's terms, never past them.
import { useEffect, useRef, useState } from 'react'
import { useScreenKeys } from '../screens/hooks'
import type { KeyGate } from '../screens/hooks'
import type { CallLine, CallScript } from './script'

/** Characters a second, as captions roll, and how long a comma and a full stop hold them up, in characters. */
const PACE = { cps: 46, comma: 6, stop: 14 }
// A call can come while you mash: it takes no key until you have stopped for a moment.
export const CALL_GATE: KeyGate = { minMs: 900, quietMs: 600 }

const reducedMotion = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** When each character of a line is said, in ms from the line's start. */
export function timing(text: string): number[] {
  const ms = 1000 / PACE.cps
  let at = 0
  return [...text].map((c, i) => {
    const prev = text[i - 1]
    if (prev && c === ' ') at += ms * (/[.?!]/.test(prev) ? PACE.stop : prev === ',' ? PACE.comma : 0)
    return (at += ms)
  })
}

/** How long you see yourself joining before she speaks. */
const JOINING_MS = 1500
const BEFORE_CHAT_MS = 350

/**
 * joining: HR's call is connecting (it goes on by itself). ringing: your phone, until you pick up. Then the lines, the
 * questions (HR's call), and her last words.
 */
export type CallStage = 'joining' | 'ringing' | 'lines' | 'questions' | 'close'
export interface CallView {
  stage: CallStage
  line: CallLine
  said: string // the part of the line said so far; empty while it rings or connects
  talking: boolean // the line is still being said
  held: boolean // the line is said, and there is something on the slide to wait for (CallLine.hold)
  index: number // of the script's lines
  asked: ReadonlySet<number> // the questions put in the chat so far
  answering: number | null // the question the line answers
  ready: boolean // keys act (the mouse always does)
  next: () => void // pick up, finish the line, or go to the next
  ask: (question: number) => void
  leave: () => void // no more questions: she closes, and then the call ends
  skip: (() => void) | null // to the plan's terms, while they are still to come
}

export function useCall(script: CallScript, onEnd: () => void): CallView {
  const [index, setIndex] = useState(0)
  const [stage, setStage] = useState<CallStage>(script.who === 'boss' ? 'ringing' : 'joining')
  const [answering, setAnswering] = useState<number | null>(null)
  const [asked, setAsked] = useState<ReadonlySet<number>>(new Set())
  const [so, setSo] = useState({ key: '', chars: 0, heldUntil: 0 })
  const last = script.lines.length - 1

  const spoken: CallLine =
    stage === 'close' ? script.close
    : answering !== null ? { who: 'hr', text: script.questions[answering]!.answer, slide: script.lines[last]!.slide, at: null }
    : script.lines[index]!
  const text = spoken.text

  const waiting = stage === 'joining' || stage === 'ringing'
  useEffect(() => {
    if (stage !== 'joining') return
    const timer = window.setTimeout(() => setStage('lines'), JOINING_MS)
    return () => window.clearTimeout(timer)
  }, [stage])

  // The words come out at talking pace, on the wall clock: the sim stands still during a call. `key` is the line's own, so
  // a new line starts at nothing on its first frame, and one that stays up while the stage changes is not said again.
  const key = stage === 'close' ? 'close' : answering !== null ? `answer ${answering}` : `line ${index}`
  const full = [...text].length
  const hold = reducedMotion() ? 0 : (spoken.hold ?? 0)
  useEffect(() => {
    if (waiting) return
    const t0 = performance.now()
    const heldUntil = t0 + hold
    if (reducedMotion()) return setSo({ key, chars: full, heldUntil })
    const at = timing(text)
    let raf = requestAnimationFrame(function step(now) {
      const next = at.findIndex((ms) => ms > now - t0)
      const n = next < 0 ? full : next
      const more = next >= 0 || now < heldUntil
      setSo((c) => {
        const chars = Math.max(c.key === key ? c.chars : 0, n)
        return more && c.key === key && c.chars === chars ? c : { key, chars, heldUntil }
      })
      if (more) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [key, text, full, hold, waiting])

  const chars = so.key === key ? so.chars : 0
  const talking = !waiting && chars < full
  // Once she has asked for questions the chat opens by itself.
  const invited = stage === 'lines' && !talking && index === last && script.questions.length > 0
  useEffect(() => {
    if (!invited) return
    const timer = window.setTimeout(() => setStage('questions'), BEFORE_CHAT_MS)
    return () => window.clearTimeout(timer)
  }, [invited])
  const held = !waiting && !talking && hold > 0 && performance.now() < so.heldUntil
  const { terms } = script
  const end = useRef(onEnd)
  end.current = onEnd

  const next = () => {
    if (waiting) return setStage('lines')
    if (talking) return setSo((c) => ({ ...c, key, chars: full }))
    if (held) return
    if (stage === 'close') return end.current()
    if (stage === 'questions') return
    if (index < last) return setIndex(index + 1)
    if (script.questions.length > 0) return setStage('questions')
    setStage('close')
  }
  const ask = (q: number) => {
    if (stage !== 'questions' || !script.questions[q]) return
    setAnswering(q)
    setAsked(new Set(asked).add(q))
  }
  const leave = () => {
    setAnswering(null)
    setStage('close')
  }
  const skip = stage === 'lines' && terms !== null && terms > index ? () => setIndex(terms) : null

  const ready = useScreenKeys((e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (stage === 'questions' && !talking) leave()
      else next()
      return true
    }
    if (e.key === 'Escape') {
      skip?.()
      return true
    }
    const digit = Number(e.key)
    if (stage === 'questions' && digit >= 1 && digit <= script.questions.length) {
      ask(digit - 1)
      return true
    }
  }, CALL_GATE)

  return { stage, line: spoken, said: [...text].slice(0, chars).join(''), talking, held, index, asked, answering, ready, next, ask, leave, skip }
}
