// The pause of Big Cheese: the picture stands, he eats, and three things to choose from. With pauseSoftlock they are
// one thing three times, and it does not do it.
import type { CSSProperties } from 'react'
import { ASKS } from './aside'
import { ITEMS, locked, type Item } from './menu'
import { useEars } from './sound'
import type { Box } from './places'
import type { State } from './types'

const SAYS: Record<Item, string> = { resume: 'Resume', bottom: 'From the bottom', sound: 'Sound' }

/**
 * The buttons stand over your face and what viewers ask there. A face that has grown to the top leaves them the room
 * between him and it. For the style sheet: from the right, and the most that a letter may be high.
 */
function clear(face: Box | null): CSSProperties {
  if (!face || face.x < 8) return {}
  const [w, h] = [face.x + face.w, face.y + face.h]
  const over = face.y - ASKS * face.h - 0.07 * h
  if (over > 0.2 * h) return { '--most': `${(over / 6.8).toFixed(1)}px` } as CSSProperties
  return { right: face.w + 12, '--most': `${((face.x - 0.42 * w) / 10.6).toFixed(1)}px` } as CSSProperties
}

export function Pause({ s, face, press }: { s: State; face: Box | null; press?: (key: string) => void }) {
  const ears = useEars()
  const m = s.menu!
  const stuck = locked(s)
  const no = m.refused === undefined ? 1 : (m.age - m.refused) / 60
  const shake = no < 0.4 ? 9 * Math.sin(no * 55) * (1 - no / 0.4) : 0
  return (
    <div className={`roll-pause${stuck ? ' stuck' : ''}`} onPointerDown={(e) => stuck || e.stopPropagation()}>
      <ul style={{ ...clear(face), transform: `translateX(${shake.toFixed(1)}px)` }}>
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
