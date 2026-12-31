// What can wait is made while the browser has nothing else to do, and not in a picture: the finer nets of everybody took two of its milliseconds for as long as there were any left
// (2026-12-31: half of all our own time, on every machine, in the first minutes).

/** Milliseconds at a time; and after so many of them without a moment to spare it takes a little of one: whoever has no time needs what is lighter to draw most of all. */
const AT_ONCE = 6, WAITS = 250, LEAST = 1

/** `next` says what comes next, or null if there is nothing left. Whatever it is `yield`s often. */
export function spare(next: () => Generator<void> | null) {
  let work: Generator<void> | null = null, asked = false
  /** Goes on with it for so long. */
  const now = (ms: number): void => {
    const end = performance.now() + ms
    do {
      work ??= next()
      if (!work) return
      if (work.next().done) work = null
    } while (performance.now() < end)
  }
  const go = (ms: number): void => {
    asked = false
    now(ms)
  }
  return {
    now,
    /** Said in every picture as long as there is something left: a canvas that nobody looks at makes nothing. */
    later(): void {
      if (asked) return
      asked = true
      if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => go(d.didTimeout ? LEAST : Math.min(AT_ONCE, d.timeRemaining() - 1)), { timeout: WAITS })
      else setTimeout(go, 4, LEAST)
    },
  }
}
