// Your face in every expression the sim can report, cut out over the stream and with a half of it, talking and quiet:
// `?game=streamer&only=ui-windows-facecam`. Each is drawn by the real parts from a state set to that expression.
import { useState } from 'react'
import type { Expr } from '../../../sim/systems/senses/types'
import { Sample } from '../../desk/Sample'
import { Root } from '../../Root'
import { getState, refresh } from '../../store'
import { FaceOut } from './FaceOut'

const EXPRS: Expr[] = ['happy', 'frustrated', 'neutral', 'bored', 'away']

/** One frozen face: the store's state is set to the expression for the length of the render. */
function Face({ expr, talking, cut }: { expr: Expr; talking: boolean; cut: boolean }) {
  const s = getState()
  s.senses.expr = expr
  s.senses.talking = talking
  s.senses.silentSec = talking ? 0 : 6
  if (!cut) return <Sample pane="facecam" form="half" k={0.48} />
  return (
    <figure style={{ position: 'relative', flex: 'none', margin: 0, height: 'var(--face)', aspectRatio: '340 / 370' }}>
      <FaceOut s={{ ...s, senses: { ...s.senses } }} />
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
      <div className="sm-screen" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 40 }}>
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
        {[true, false].map((cut) => (
          <div key={String(cut)} style={{ display: 'flex', gap: 16 }}>
            {EXPRS.map((e) => (
              <Face key={e} expr={e} talking={talking} cut={cut} />
            ))}
          </div>
        ))}
      </div>
    </Root>
  )
}
