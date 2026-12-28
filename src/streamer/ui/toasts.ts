// Private toasts: notices for the player only (chat leaving, a mail that ran out, a guest who came). They sit at the top
// of chat, in its flow. At most two at a time, five seconds each.
import { useSyncExternalStore } from 'react'
import { MAIL_BY_ID } from '../content/mail'
import { MAIL_TEXT } from '../content/screens'
import type { GameEvent, GameState } from '../sim/types'
import { fmtMoney } from './format'

export type ToastTone = 'info' | 'good' | 'wait' | 'bad'

export interface ToastInput {
  title: string
  detail?: string
  tone?: ToastTone
  /**
   * A selector for the element this toast is about: while it is drawn, the toast sits just above it instead of in the
   * column (verify-teach-w3g-r2: P's publish question showed at the top of chat, 700 px from the Publish button).
   */
  near?: string
}

export interface Toast {
  id: number
  title: string
  detail?: string
  tone: ToastTone
  near?: string
}

export const TOAST_MS = 5000
export const MAX_TOASTS = 2

let toasts: Toast[] = []
let nextId = 1
const subs = new Set<() => void>()
const shown = new Set<(t: Toast) => void>()
const changed = (): void => {
  for (const l of subs) l()
}

/** Show a toast. Any part of the game may call this. The oldest goes when a third arrives. Returns its id. */
export function toast(t: ToastInput): number {
  const one: Toast = {
    id: nextId++,
    title: t.title,
    tone: t.tone ?? 'info',
    ...(t.detail ? { detail: t.detail } : {}),
    ...(t.near ? { near: t.near } : {}),
  }
  toasts = [...toasts, one].slice(-MAX_TOASTS)
  changed()
  for (const l of shown) l(one)
  if (typeof window !== 'undefined')
    window.setTimeout(() => {
      toasts = toasts.filter((x) => x.id !== one.id)
      changed()
    }, TOAST_MS)
  return one.id
}

/** Called for each toast as it shows (the audio engine chimes). Returns the unsubscribe. */
export function onToast(cb: (t: Toast) => void): () => void {
  shown.add(cb)
  return () => void shown.delete(cb)
}

export function useToasts(): readonly Toast[] {
  return useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    () => toasts,
    () => toasts,
  )
}

/** The toast a sim event earns, if any: the shell's own events. Other parts call toast() for theirs. */
export function toastFor(ev: GameEvent, s: GameState): ToastInput | null {
  switch (ev.type) {
    case 'audience/zero':
      if (s.clock.phase !== 'live') return null
      return { title: 'Chat is leaving', detail: 'Win them back within 15 seconds.', tone: 'bad' }
    case 'money/refused':
      return { title: 'Not enough money', detail: `That costs ${fmtMoney(ev.amount)}.`, tone: 'bad' }
    case 'inbox/chose': {
      // A guest's invite turned down, by key or click: the screen says so (play3: one Backspace lost the visit unseen).
      const d = MAIL_BY_ID[ev.def]
      const c = d?.choices[ev.choice]
      if (d?.kind !== 'invite' || c?.verb !== 'archive') return null
      return { title: MAIL_TEXT.declined.replace('{name}', d.from.name), detail: c.does, tone: 'wait' }
    }
    default:
      return null
  }
}
