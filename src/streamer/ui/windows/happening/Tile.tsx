// A small picture that comes up over his head, with what somebody in it says under it: the camera of the doorbell, a phone, a meeting.
import type { CSSProperties, ReactNode } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import type { GameState } from '../../../sim/types'
import { useGrid } from '../../desk/grid'
import { faceBox } from '../../desk/stream'
import { Typed } from '../chat/Line'

/** What they said stays this long after it has been said, in seconds of the scene. */
const STAYS = 4.5

export function saysNow({ says, t }: Scene): { who: string; text: string } | null {
  return says && t - says.at < STAYS ? says : null
}

export function Tile({ s, className, says, children }: { s: GameState; className: string; says?: { who?: string; text: string } | null; children: ReactNode }) {
  const face = faceBox(s, useGrid())
  return (
    <aside className={`sm-hap-tile ${className}`} style={{ left: face.x, width: face.w } as CSSProperties} aria-hidden>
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
