// The pause of Big Cheese: the picture stands, he eats, and three things to choose from. With pauseSoftlock they are
// one thing three times, and it does not do it.
import { ITEMS, locked, type Item } from './menu'
import { useEars } from './sound'
import type { State } from './types'

const SAYS: Record<Item, string> = { resume: 'Resume', bottom: 'From the bottom', sound: 'Sound' }

export function Pause({ s, press }: { s: State; press?: (key: string) => void }) {
  const ears = useEars()
  const m = s.menu!
  const stuck = locked(s)
  const no = m.refused === undefined ? 1 : (m.age - m.refused) / 60
  const shake = no < 0.4 ? 9 * Math.sin(no * 55) * (1 - no / 0.4) : 0
  return (
    <div className={`roll-pause${stuck ? ' stuck' : ''}`} onPointerDown={(e) => stuck || e.stopPropagation()}>
      <ul style={{ transform: `translateX(${shake.toFixed(1)}px)` }}>
        {ITEMS.map((item, i) => (
          <li key={item}>
            <button
              type="button"
              data-on={i === m.pick || undefined}
              tabIndex={-1}
              onPointerMove={() => {
                m.pick = i
              }}
              onPointerDown={(e) => {
                e.stopPropagation()
                m.pick = i
                press?.('Enter')
              }}
            >
              {stuck ? SAYS.resume : SAYS[item]}
              {item === 'sound' && !stuck && <em>{ears ? 'on' : 'off'}</em>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
