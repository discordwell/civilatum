import { clamp } from '../../deadwatch/ending/mesh'
import { beat, mod, sing, type Band } from './band'
import type { Mixer } from './mixer'
import { BAR, minor, PARTS } from './tune'

// Flip Lot: surf guitar. The tune three steps down is in A minor, and played on the low strings, every note as many times as
// there are sixteenths in it, it is a wave coming in. In the air the drums are gone and there is only the guitar, trembling
// higher the higher he is; on touching everybody is back at once.

const PACE = (163 * 4) / 60

export function surf(mx: Mixer): Band {
  let last = 57
  let up = false
  let high = 0
  return {
    pace: () => PACE,
    step({ k, t, sec }, m) {
      const [n, i] = [mod(Math.floor(k / BAR), 24), mod(k, BAR)]
      // Twice the tune, and once only the band.
      const bars = n < 8 || n >= 16 ? PARTS.A : PARTS.B
      const [bar, solo] = [bars[n % 8], n >= 16]
      const root = minor(bar.root) - (minor(bar.root) > 42 ? 12 : 0)
      const strum = (key: number, gain: number, len = 1.1, cents = 0) =>
        sing(mx, 'surf', key, t, { len: sec * len, fade: 0.012, gain, pan: -0.15, take: i % 3, send: 0.3, cents })

      let e = i >> 1
      while (e > 0 && bar.line[e] === null) e--
      const key = bar.line[e]
      if (key !== null) last = minor(key) - 24
      if (m.air > 0.15) {
        // One note, for as long as he flies.
        strum(last, (i % 2 ? 0.34 : 0.55) + 0.12 * clamp(m.high / 10), 1.2, 200 * clamp(m.high / 14))
        return
      }
      if (solo ? i >= 12 : key !== null) strum(solo ? root + 24 + [0, 3, 5, 6][i - 12] : last, i - e * 2 ? 0.34 : 0.6, 1.1)
      else if (solo && i % 4 === 0) strum(root + 24, 0.42, 3)
      if (i % 2 === 0) sing(mx, 'low', root + (i === 6 || i === 14 ? 7 : i === 10 ? 12 : 0), t, { len: sec * 1.7, gain: i % 8 ? 0.36 : 0.5, pan: 0.1 })
      if (i === 0 || i === 8 || i === 10) beat(mx, 'kick', t, 0.6)
      if (i === 4 || i === 6 || i === 12) beat(mx, 'snare', t, i === 6 ? 0.3 : 0.5, { pan: 0.08 })
      if (n % 8 === 7 && i >= 12) beat(mx, 'snare', t, 0.45 + 0.1 * (i - 12), { pan: 0.25 - 0.12 * (i - 12) })
      if (i % 2 === 0) beat(mx, 'hat', t, i % 4 ? 0.6 : 1, { pan: 0.3 })
      if (i === 0 && n % 8 === 0) beat(mx, 'cymbal', t, 0.7, { pan: 0.25 })
    },
    look(t, m) {
      const flies = m.air > 0.15
      if (flies) high = Math.max(high, m.high)
      if (up && !flies && high > 1) {
        // Down: everybody at once, and somebody kicks the box with the spring in it.
        const k = clamp(high / 6, 0.4, 0.85)
        beat(mx, 'kick', t, k)
        beat(mx, 'cymbal', t, k)
        sing(mx, 'surf', 33, t, { gain: 0.75 * k, send: 0.45, cents: -30 })
        sing(mx, 'surf', 40, t, { gain: 0.6 * k, send: 0.45 })
      }
      if (!flies) high = 0
      up = flies
    },
    hush: (t) => mx.quiet(t, 'band'),
  }
}
