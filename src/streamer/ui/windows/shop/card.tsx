// The shop's page in the work row, where the terminals were: who has the game, and under that the last review as it comes in, large enough to be read from the
// corner of an eye while the mouse rolls above it.
import { SHOP_TEXT } from '../../../content/screens'
import { useGrid } from '../../desk/grid'
import { Hand, Num } from '../../desk/AltKeys'
import type { Lift } from '../../desk/Row'
import type { GameState } from '../../../sim/types'
import { Head } from './Head'
import { Kettle } from './marks'
import { Numbers } from './Numbers'
import { Slip } from './Slip'
import './shop.css'

export function ShopCard({ s, small = false, onLift }: { s: GameState; small?: boolean; onLift: Lift }) {
  const { t20 } = useGrid()
  const [before, last] = s.shop.page.slice(-2).length === 2 ? s.shop.page.slice(-2) : [undefined, s.shop.page.at(-1)]
  const focused = s.desk.focus === 'shop'
  const press = { 'data-pane': 'shop', 'data-row': 'shop', onPointerDown: (e: React.PointerEvent) => onLift(e, 'shop') }
  if (small)
    return (
      <div className={`sm-place shop small${focused ? ' focus' : ''}`} title={SHOP_TEXT.name} {...press}>
        <Kettle />
        <Num pane="shop" small />
      </div>
    )
  return (
    <div className={`sm-place shop${focused ? ' focus' : ''}`} {...press}>
      <Head />
      <Numbers s={s} />
      <div className="sh-last" data-nofit>
        {before && <Slip key={before.id} r={before} most={1.04 * t20} className="gone" />}
        {last ? <Slip key={last.id} r={last} most={1.04 * t20} className="came" /> : <Kettle />}
      </div>
      <Num pane="shop" />
      {focused && <Hand onAir={false} />}
    </div>
  )
}
