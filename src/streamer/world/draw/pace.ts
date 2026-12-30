// Give a slow screen fewer pixels. Leave a small window sharp even on the slowest machine.
const STEPS = [{ samples: 4, scale: 1 }, { samples: 2, scale: 0.82 }, { samples: 0, scale: 0.64 }] as const

export function easing() {
  const query = new URLSearchParams(location.search)
  const fixed = query.get('fine')
  const pinned = fixed === '0' || fixed === '1' || fixed === '2'
  const still = query.get('still') === '1' || '__play' in window
  const omit = new Set(query.get('without')?.split(','))
  let level = pinned ? Number(fixed) : 0
  let last = 0, since = 0, rest = 0
  const gaps: number[] = []
  return {
    level: () => level,
    still,
    use: (what: string, through = 2) => level <= through && !omit.has(what),
    now(time: number) {
      if (still || pinned) return STEPS[level]!
      const gap = time - last
      if (last && gap > 0 && gap < 900 && time >= rest) gaps.push(gap)
      else gaps.length = 0
      last = time
      if (gaps.length === 1) since = time
      // Ignore a single hitch or a tab that slept. Get down quickly, give it a good long run before going up.
      const crawling = gaps.length >= 2 && gap > 220 && gaps[gaps.length - 2]! > 220
      if (crawling || gaps.length >= 28 || time - since > 540 && gaps.length >= 4) {
        const ms = gaps.sort((a, b) => a - b)[gaps.length >> 1]!
        if (ms > 20 && level < 2) level = ms > 38 ? 2 : level + 1
        else if (ms < 12 && level > 0) {
          level--
          rest = time + 1500
        } else rest = time + 5000
        gaps.length = 0
      }
      return STEPS[level]!
    },
  }
}
export type Pace = ReturnType<typeof easing>
