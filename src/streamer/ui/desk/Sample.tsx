// A window alone on a part page, in one of the forms the desk gives it: the size it has on the stream of this browser window.
import type { ReactNode } from 'react'
import { kindOf } from '../../sim/systems/desk'
import type { PaneId } from '../../sim/systems/desk/types'
import { bodyFor } from '../windows/registry'
import { grid } from './grid'
import type { Form } from './stream'
import './desk.css'
import './row.css'

const SHARE: Record<Form, number> = { whole: 1, wide: 2 / 3, half: 1 / 2, narrow: 1 / 3 }

export function Sample({ pane, form, focused = false, k = 1 }: { pane: PaneId; form: Form; focused?: boolean; k?: number }) {
  const g = grid()
  const Body = bodyFor(kindOf(pane))
  return (
    <figure className={`sm-part ${kindOf(pane)}${focused ? ' focus' : ''}`} style={{ position: 'relative', flex: 'none', margin: 0, width: g.sw * SHARE[form] * k, height: g.sh * k }}>
      <div className="sm-part-body">
        <Body pane={pane} form={form} onAir focused={focused} />
      </div>
    </figure>
  )
}

/** A thing of the work row, at one of its three places. */
export function Place({ children }: { children: ReactNode }) {
  const g = grid()
  return <div style={{ position: 'relative', flex: 'none', display: 'grid', width: (g.sw - 2 * g.gap) / 3, height: g.row }}>{children}</div>
}
