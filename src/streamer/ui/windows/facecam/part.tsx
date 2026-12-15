// The facecam in every expression the sim can report, at its corner size and at 3x3, talking and quiet:
// `?game=streamer&only=ui-windows-facecam`. Each face is drawn by the real body from a state set to that expression.
import { useState } from 'react'
import type { Expr } from '../../../sim/systems/senses/types'
import { Root } from '../../Root'
import { getState, refresh } from '../../store'
import FacecamBody from './body'
import '../../desk/desk.css'

const EXPRS: Expr[] = ['happy', 'frustrated', 'neutral', 'bored', 'away']

/** One frozen face: the store's state is set to the expression for the length of the render. */
function Face({ expr, talking, cells }: { expr: Expr; talking: boolean; cells: { w: number; h: number } }) {
  const s = getState()
  s.senses.expr = expr
  s.senses.talking = talking
  s.senses.silentSec = talking ? 0 : 6
  return (
    <figure className="sm-face-sample" style={{ width: 118 * cells.w - 8, height: 104 * cells.h - 8 - 28 }}>
      <FacecamBody pane="facecam" cells={cells} onAir focused={false} />
    </figure>
  )
}

export default function FacecamPart() {
  const [talking, setTalking] = useState(true)
  const s = getState()
  s.clock.phase = 'live'
  s.senses.config = { mic: 'off', camera: false }
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={talking}
            onChange={(e) => {
              setTalking(e.target.checked)
              refresh()
            }}
          />
          Talking
        </label>
        {[{ w: 2, h: 2 }, { w: 3, h: 3 }].map((cells) => (
          <div key={cells.w} style={{ display: 'flex', gap: 16 }}>
            {EXPRS.map((e) => (
              <Face key={e} expr={e} talking={talking} cells={cells} />
            ))}
          </div>
        ))}
      </div>
    </Root>
  )
}
