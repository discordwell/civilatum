// The shop's page of his game on the stream, for everybody to read: the numbers large, the last review larger, and those before it. Up and Down go through them,
// and Enter has him read the one he is at out loud (sim/systems/shop).
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { TitleCard, still } from '../../../builds/titles'
import { FINISHED_BUILD } from '../../panes'
import { usePaneKeys } from '../../keys'
import { act, getState, useGame } from '../../store'
import { grid } from '../../desk/grid'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'
import { Head } from './Head'
import { Numbers } from './Numbers'
import { Slip } from './Slip'
import './shop.css'

/** So many of them have room, the last one with the size of two. */
const ROWS: Record<BodyProps['form'], number> = { whole: 4, wide: 4, half: 3, narrow: 3 }

export default function ShopBody({ pane, form, focused }: BodyProps) {
  const s = useGame()
  /** The one he is at, by its number; null: always the last. */
  const [at, setAt] = useState<number | null>(null)
  const cover = camCover(s, pane)
  // In a narrow one your face takes the foot of it, and the last review has what is left.
  const page = s.shop.page.slice(form === 'narrow' && cover ? -1 : -ROWS[form]).reverse()
  const here = page.findIndex((r) => r.id === at)
  usePaneKeys('shop', (k) => {
    if (k.key === 'ArrowDown' || k.key === 'ArrowUp') {
      const to = Math.max(0, Math.min(page.length - 1, Math.max(0, here) + (k.key === 'ArrowDown' ? 1 : -1)))
      setAt(to === 0 ? null : (page[to]?.id ?? null))
      return true
    }
    if (k.key !== 'Enter') return false
    const r = page[Math.max(0, here)]
    if (r && !k.repeat) act({ type: 'shop/read', id: r.id })
    return true
  })
  const { t20, t32 } = grid()
  const now = getState().clock
  return (
    <div
      className={`sh-page ${form}${cover ? (cover.x > 8 ? ' right' : ' left') : ''}`}
      style={{ '--face': `${cover?.w ?? 0}px`, '--face-h': `${cover?.h ?? 0}px` } as CSSProperties}
    >
      <div className="sh-top" data-grip>
        <div className="sh-about">
          <Head />
          <Numbers s={s} />
        </div>
        <div className="sh-art" aria-hidden="true">
          <TitleCard build={FINISHED_BUILD} at={still} loading />
        </div>
      </div>
      <div className="sh-list">
        {page.map((r, i) => (
          <Slip key={r.id} r={r} className={i === 0 ? 'came first' : 'old'} most={i === 0 ? 0.95 * t32 : 1.05 * t20} ago={r.day === now.day ? now.sec - r.at : undefined} read={focused && i === Math.max(0, here)} />
        ))}
      </div>
    </div>
  )
}
