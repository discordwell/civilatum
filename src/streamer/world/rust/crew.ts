// A few hands beside the page. Each is a worker with the Rust in it and a memory of its own, and does one thing after the other; what they are asked for stands in jobs.ts.
import { plans } from './index'
import type { Jobs } from './jobs'

type Name = keyof Jobs
export interface Crew {
  readonly hands: number
  /** Whoever of `who` is free does it, or of all. `over`: what goes over to them for good, and is empty here afterwards. */
  ask<K extends Name>(what: K, of: Jobs[K]['of'], over?: Transferable[], who?: readonly number[]): Promise<Jobs[K]['gives']>
  /** Some of them, each for itself: what everybody has to know. Without `who` all. */
  tell<K extends Name>(what: K, of: Jobs[K]['of'], who?: readonly number[]): Promise<Jobs[K]['gives'][]>
  leave(): void
}

/** The page and the card's own thread keep two of the machine's; more than four get in each other's way. */
const MANY = (): number => Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2))

/** Nobody, where the browser allows no workers or the Rust does not come: whoever asks has to do without. */
export async function crew(hands = MANY()): Promise<Crew | null> {
  if (typeof Worker === 'undefined') return null
  const module = await plans().catch(() => null)
  if (!module) return null
  let last = 0
  const asked = new Map<number, { yes(v: unknown): void; no(e: Error): void }>()
  const all = Array.from({ length: hands }, () => {
    const w = new Worker(new URL('./crew.worker.ts', import.meta.url), { type: 'module', name: 'alp' })
    w.postMessage(module)
    w.onmessage = ({ data }: MessageEvent<{ id: number; gives?: unknown; wrong?: string }>) => {
      const one = asked.get(data.id)
      asked.delete(data.id)
      if (data.wrong === undefined) one?.yes(data.gives)
      else one?.no(new Error(data.wrong))
    }
    return { w, busy: 0 }
  })
  const send = (to: (typeof all)[number], what: Name, of: unknown, over: Transferable[] = []): Promise<never> => new Promise((yes, no) => {
    const id = last++, done = (then: (v: never) => void) => (v: unknown) => { to.busy--; then(v as never) }
    to.busy++
    asked.set(id, { yes: done(yes), no: done(no) })
    to.w.postMessage({ id, what, of }, over)
  })
  return {
    hands,
    ask: (what, of, over, who = all.map((_, i) => i)) => send(who.map((i) => all[i]!).reduce((a, b) => (b.busy < a.busy ? b : a)), what, of, over),
    tell: (what, of, who = all.map((_, i) => i)) => Promise.all(who.map((i) => send(all[i]!, what, of))),
    leave() {
      for (const { w } of all) w.terminate()
      for (const { no } of asked.values()) no(new Error('the crew has left'))
      asked.clear()
    },
  }
}
