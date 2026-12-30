import type { ears as Ears } from '../world/noise'

// What the world's view asks for its ears on this page (vite.config.ts, earsLater): the same ones, fetched when there is something to see.

type Ear = ReturnType<typeof Ears>
let fetched: Promise<typeof Ears> | null = null
const fetchThem = (): Promise<typeof Ears> => (fetched ??= import('../world/noise').then((m) => m.ears))

export function ears(): Ear {
  let real: Ear | null = null
  let [asked, gone] = [false, false]
  return {
    listen(...what) {
      if (real) return real.listen(...what)
      if (asked) return
      asked = true
      // The first picture is on its way; its neighbours first.
      window.setTimeout(() => void fetchThem().then((make) => { if (!gone) real = make() }, () => { asked = false }), 250)
    },
    mouth: () => real?.mouth() ?? null,
    voices: () => real?.voices() ?? { now: 0, most: 0 },
    close() {
      gone = true
      real?.close()
    },
  }
}
