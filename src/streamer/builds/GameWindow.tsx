// The frame round either game: which build it is, and the AUTOPILOT tag while the bot plays it between playtests.
import type { ReactNode } from 'react'
import type { PlayState } from './types'
import type { BuildViewProps } from './usePlaytest'

export function GameWindow({ s, props, noGl, className = '', children }: {
  s: PlayState
  props: BuildViewProps
  noGl: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`bv bv-${s.build}${props.demo ? ' bv-demo' : ''} ${className}`} data-phase={s.phase}>
      {children}
      {props.demo && <b className="bv-demo-tag">AUTOPILOT</b>}
      {noGl && <p className="bv-nogl">This browser cannot draw the game (no WebGL2).{!props.demo && ' The playtest still runs.'}</p>}
    </div>
  )
}
