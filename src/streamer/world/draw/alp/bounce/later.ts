// The light that comes back (index.ts) as the painter has it: it comes when somebody first draws the alp, and the island never asks for it.
import type { V3 } from '../../../types'
import type { GL, Pass } from '../../gpu'
import { SLOTS } from '../../slots'
import type { bounce } from './index'

type Bounce = ReturnType<typeof bounce>
export function bounced(gl: GL): Bounce {
  let it: Bounce | null = null, asked = false, gone = false
  const NONE: readonly [much: number, strong: V3] = [0, [0, 1, 0]]
  return {
    much: () => it?.much() ?? NONE,
    follow(...now) {
      if (it) it.follow(...now)
      else if (!asked && now[0].map.id === 'alp') {
        asked = true
        void import('./index').then((all) => { if (!gone) it = all.bounce(gl) })
      }
    },
    bind(p: Pass) {
      // Also while there is nothing in it: no two kinds of picture may be asked in one slot.
      p.int('bounced', SLOTS.bounced)
      it?.bind(p)
    },
    dispose() {
      gone = true
      it?.dispose()
    },
  }
}
