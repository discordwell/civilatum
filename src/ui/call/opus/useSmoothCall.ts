// useCall, with two joins taken out. A new line starts from nothing, where the hook's first frame of it still has the
// last line's count; and the chat opens by itself once she has asked for questions, without her asking twice.
import { useEffect, useRef, useState } from 'react'
import type { CallScript } from '../script'
import { useCall } from '../useCall'
import type { CallView } from '../useCall'

const BEFORE_CHAT_MS = 350

export function useSmoothCall(script: CallScript, onEnd: () => void): CallView {
  const c = useCall(script, onEnd)
  const { text } = c.line
  const [drawn, setDrawn] = useState(text)
  useEffect(() => setDrawn(text), [text])

  const next = useRef(c.next)
  next.current = c.next
  const invites = script.questions.length > 0 && c.index === script.lines.length - 1
  const invited = c.stage === 'lines' && invites && !c.talking
  useEffect(() => {
    if (!invited) return
    const timer = window.setTimeout(() => next.current(), BEFORE_CHAT_MS)
    return () => window.clearTimeout(timer)
  }, [invited])
  // In the chat the invitation has been said already.
  const again = c.stage === 'questions' && c.answering === null
  useEffect(() => {
    if (again && c.talking) next.current()
  }, [again, c.talking])

  if (again) return { ...c, said: text, talking: false }
  return drawn !== text ? { ...c, said: '', talking: true } : c
}
