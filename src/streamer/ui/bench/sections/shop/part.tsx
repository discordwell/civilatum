// The shop section alone, as the bench draws it: `?game=streamer&only=ui-bench-sections-shop&money=<n>&fans=<n>`
// (defaults $26,000 and 61,000 fans). It plays: buying spends the state's money and the cards change.
import { createGame } from '../../../../sim/core'
import { Root } from '../../../Root'
import { loadState, useGame } from '../../../store'
import { fmtInt, fmtMoney } from '../../../format'
import ShopSection, { title } from './section'

const q = new URLSearchParams(location.search)
const s = createGame(5)
s.clock.day = 4
s.money.balance = Number(q.get('money') ?? 26_000)
s.audience.fans = Number(q.get('fans') ?? 61_000)
loadState(s)

export default function ShopPart() {
  const g = useGame()
  return (
    <Root>
      <div className="sm-screen" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 760, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 style={{ fontSize: 24, fontWeight: 800, fontStretch: '125%' }}>{title}</h2>
            <span style={{ color: 'var(--sm-text-2)', fontSize: 14 }}>
              <b style={{ color: 'var(--sm-text)', fontSize: 22 }}>{fmtMoney(g.money.balance)}</b>{' '}
              {fmtInt(g.audience.fans)} fans
            </span>
          </header>
          <ShopSection />
        </div>
      </div>
    </Root>
  )
}
