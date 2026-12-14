// The speech sense's pure core: recognition results in, the sense's events out. No DOM and no timers; the browser
// adapter (speech.ts) feeds it results and calls tick() once a second. A transcript is matched as it arrives and
// kept only as words for the 15 s that the topic and the talk rate look back over.
import { createSpotter, topicOf, words } from './match'
import type { SpeechEvent, SpokenName, TopicWords } from './types'

/** How far back the topic and the talk rate look. */
export const WINDOW_MS = 15_000

/** One result of a recognition event: its index in the session's result list, its best transcript, and if settled. */
export interface Result {
  readonly index: number
  readonly text: string
  readonly final: boolean
}

export interface Ears {
  setNames(names: readonly SpokenName[]): void
  setTopics(topics: TopicWords): void
  /** A new recognition session began. Its result indexes start again from 0. */
  session(id: number, at: number): void
  /** One recognition event's results, from its resultIndex on. */
  hear(results: readonly Result[], at: number): SpeechEvent[]
  /** Once a second while listening: the talk rate, and the topic as the window slides on. */
  tick(at: number): SpeechEvent[]
  /** True while a result is unsettled: the player is mid-sentence, so this is no moment to restart. */
  midSentence(): boolean
  /** When a result last arrived, or when the session began. */
  lastHeardAt(): number
}

export function createEars(names: readonly SpokenName[], topics: TopicWords): Ears {
  const spotter = createSpotter()
  spotter.setNames(names)
  let sessionId = 0
  /** Settled words, by when they settled. */
  let settled: { at: number; tokens: string[] }[] = []
  /** Unsettled results of the current session, by index. */
  let open = new Map<number, { text: string; tokens: string[] }>()
  let topic: string | null = null
  let lastWordAt: number | null = null
  let lastResultAt = 0

  const recent = (at: number): string[] => {
    settled = settled.filter((s) => at - s.at < WINDOW_MS)
    return [...settled.flatMap((s) => s.tokens), ...[...open.values()].flatMap((o) => o.tokens)]
  }

  function topicEvent(at: number): SpeechEvent[] {
    const now = topicOf(recent(at), topics)
    if (now === topic) return []
    topic = now
    return [{ type: 'topic', topic, at }]
  }

  return {
    setNames: (next) => spotter.setNames(next),
    setTopics(next) {
      topics = next
    },
    session(id, at) {
      sessionId = id
      // A session that ends drops its unsettled results without settling them (Chrome's on-device engine does).
      open = new Map()
      spotter.newSession()
      lastResultAt = at
      lastWordAt ??= at
    },
    hear(results, at) {
      const out: SpeechEvent[] = []
      lastResultAt = at
      for (const r of results) {
        const tokens = words(r.text)
        if (tokens.length > (open.get(r.index)?.tokens.length ?? 0)) lastWordAt = at
        for (const s of spotter.spot(`${sessionId}:${r.index}`, tokens, r.final, at))
          out.push({ type: 'shoutout', id: s.id, heard: s.heard, sure: s.score, final: s.final, at })
        if (r.final) {
          open.delete(r.index)
          if (tokens.length) settled.push({ at, tokens })
          if (tokens.length) out.push({ type: 'caption', text: r.text.trim(), final: true, at })
        } else open.set(r.index, { text: r.text.trim(), tokens })
      }
      const line = [...open.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, o]) => o.text)
        .join(' ')
      out.push({ type: 'caption', text: line, final: false, at })
      return [...out, ...topicEvent(at)]
    },
    tick(at) {
      const wordsPerMinute = Math.round((recent(at).length * 60_000) / WINDOW_MS)
      const quietMs = Math.max(0, at - (lastWordAt ?? at))
      return [{ type: 'talk', wordsPerMinute, quietMs, at }, ...topicEvent(at)]
    },
    midSentence: () => open.size > 0,
    lastHeardAt: () => lastResultAt,
  }
}
