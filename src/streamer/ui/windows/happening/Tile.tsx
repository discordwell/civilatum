// A small picture that comes up at the top of the stream, over his head as a rule, with what somebody in it says under it: the camera of the doorbell, a phone, a meeting.
import type { CSSProperties, ReactNode } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import type { GameState } from '../../../sim/types'
import { useGrid } from '../../desk/grid'
import { faceBox, slots } from '../../desk/stream'
import { Typed } from '../chat/Line'

/** What they said stays this long after it has been said, in seconds of the scene. */
const STAYS = 4.5

/** And for as long as an answer is waited for, what was asked last. */
export const saysNow = ({ says, t, ask }: Scene): { who: string; text: string } | null => (says && (ask || t - says.at < STAYS) ? says : null)

export function Tile({ s, className, says, children }: { s: GameState; className: string; says?: { who?: string; text: string } | null; children: ReactNode }) {
  const g = useGrid()
  const face = faceBox(s, g)
  // With his face on the left the corner over it is a match's round and score: it goes to the other end of what he stands on.
  const under = face.x === 0 ? slots(s, g)[0] : undefined
  const x = under && under.w > face.w * 1.6 ? under.x + under.w - face.w : face.x
  return (
    <aside className={`sm-hap-tile ${className}`} style={{ left: x, width: face.w } as CSSProperties} aria-hidden>
      {children}
      {says && (
        <p key={says.text}>
          {says.who && <b>{says.who}</b>}
          <Typed text={says.text} />
        </p>
      )}
    </aside>
  )
}
