import type { FC } from 'react'
import type { State } from '../../types'

/** A moment of nothing as he falls through the floor. */
export const Dark: FC<{ s: State }> = ({ s }) => {
  const me = s.cast.under as { came: number } | undefined
  if (!me?.came) return null
  const t = s.tick - me.came
  const dark = t < 14 ? 1 : Math.max(0, 1 - (t - 14) / 16)
  return dark ? <div style={{ position: 'absolute', inset: 0, background: '#020403', opacity: dark, pointerEvents: 'none' }} /> : null
}
