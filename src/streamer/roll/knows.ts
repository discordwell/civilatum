import type { Knows } from './tells'

// What whoever plays in this browser has learned to do in the climb, so that nobody tells him again tomorrow. It is of the hands and not of the run.

const KEY = 'streamer/cheese/knows'

export function remembered(): Knows {
  let last: Partial<Knows> = {}
  try {
    last = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') ?? {}
  } catch {
    // Blocked storage, or something else has written there: he is told once more.
  }
  return { lean: Number(last.lean) || 0, jump: Number(last.jump) || 0 }
}
export function remember(knows: Knows): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(knows))
  } catch {
    // Blocked storage: it holds until the page is left.
  }
}
