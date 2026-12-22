// The pop over an item you just dealt with ("Fast", "Just in time", "Wrong call"): it jumps, floats up and fades. It says
// how well it went; how much it moved your job security is said at that meter, in the same colours
// (shell/SecurityCell.tsx). Its text and tone come from WorkScreen, which reads them off the sim's own events.
import { cx } from '../kit'
import type { Pop } from './memory'

/** How long a pop stays on screen, in seconds of play. */
export const POP_SEC = 1.8

export function PopTag({ pop, now, className }: { pop: Pop; now: number; className?: string }) {
  if (now - pop.at > POP_SEC || now < pop.at) return null
  return (
    <span className={cx('wpop', `wpop-${pop.tone}`, className)} role="status">
      {pop.text}
    </span>
  )
}
