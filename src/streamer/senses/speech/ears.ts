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
  /**
   * Results now come from recognition session `id`, whose indexes start from 0. Results at or below `skipThrough`
   * were heard by the session before it (the two overlapped) and are ignored.
   */
  session(id: number, skipThrough?: number): void
  /** One recognition event's results, from its resultIndex on. */
  hear(results: readonly Result[], at: number): SpeechEvent[]
  /** Results from a session that is still coming up beside the current one: shout-outs only. */
  spot(session: number, results: readonly Result[], at: number): SpeechEvent[]
  /** Once a second while listening: the talk rate, and the topic as the window slides on. */
  tick(at: number): SpeechEvent[]
  /** True while a result is unsettled: the player is mid-sentence. */
  midSentence(): boolean
}

export function createEars(names: readonly SpokenName[], topics: TopicWords, at: number): Ears {
  const spotter = createSpotter()
  spotter.setNames(names)
  let sessionId = 0
  let skip = -1
  /** Settled words, by when they settled. */
  let settled: { at: number; tokens: string[] }[] = []
  /** Unsettled results of the current session, by index. */
  let open = new Map<number, { text: string; tokens: string[] }>()
  let topic: string | null = null
  let lastWordAt = at

  const recent = (now: number): string[] => {
    settled = settled.filter((s) => now - s.at < WINDOW_MS)
    return [...settled.flatMap((s) => s.tokens), ...[...open.values()].flatMap((o) => o.tokens)]
  }

  function topicEvent(now: number): SpeechEvent[] {
    const next = topicOf(recent(now), topics)
    if (next === topic) return []
    topic = next
    return [{ type: 'topic', topic, at: now }]
  }

  const shoutouts = (
    session: number,
    r: Result,
    tokens: readonly string[],
    now: number,
    front?: readonly string[],
  ): SpeechEvent[] =>
    spotter
      .spot(`${session}:${r.index}`, tokens, r.final, now, front)
      .map((s) => ({ type: 'shoutout', id: s.id, heard: s.heard, sure: s.score, final: s.final, at: now }))

  /** The current session's unsettled words, in order. */
  const openWords = (): string[] =>
    [...open.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, o]) => o.tokens)

  return {
    setNames: (next) => spotter.setNames(next),
    setTopics(next) {
      topics = next
    },
    session(id, skipThrough = -1) {
      sessionId = id
      skip = skipThrough
      // A session that ends drops its unsettled results without settling them (Chrome's on-device engine does).
      open = new Map()
    },
    hear(results, now) {
      const out: SpeechEvent[] = []
      for (const r of results) {
        if (r.index <= skip) continue
        const tokens = words(r.text)
        if (tokens.length > (open.get(r.index)?.tokens.length ?? 0)) lastWordAt = now
        out.push(...shoutouts(sessionId, r, tokens, now))
        if (r.final) {
          open.delete(r.index)
          if (tokens.length) settled.push({ at: now, tokens })
          if (tokens.length) out.push({ type: 'caption', text: r.text.trim(), final: true, at: now })
        } else open.set(r.index, { text: r.text.trim(), tokens })
      }
      const line = [...open.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, o]) => o.text)
        .join(' ')
      out.push({ type: 'caption', text: line, final: false, at: now })
      return [...out, ...topicEvent(now)]
    },
    // A session that came up in the middle of a line did not hear its front; the current session's unsettled words
    // hold it ("Shout out to x" there, "To vexaroth" here: verify-speech-r2's handover).
    spot: (session, results, now) => {
      const front = openWords()
      return results.flatMap((r) => shoutouts(session, r, words(r.text), now, front))
    },
    tick(now) {
      const wordsPerMinute = Math.round((recent(now).length * 60_000) / WINDOW_MS)
      return [{ type: 'talk', wordsPerMinute, quietMs: Math.max(0, now - lastWordAt), at: now }, ...topicEvent(now)]
    },
    midSentence: () => open.size > 0,
  }
}
