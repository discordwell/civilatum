// Finding your way: a small cutaway of the building for the HUD, top to bottom the roof, your floor, the lobby and
// the basement, with the street out front. A dot for you (along the level you are on), one for where the errand
// you owe sends you, and one at your door when someone knocks. No words on it. A click on a level walks you there;
// on the errand's dot, to the errand; on the knock's, to your door.
import { ENTRY, PLACES, placeOf } from '../../sim/world'
import type { GameState, Place, SpotId } from '../../sim/types'
import { cx } from '../kit'
import { answerTheDoor, walkTo } from '../shell/keys'
import { LEVELS, mapDots } from './places'
import type { Level } from './places'
import './Cutaway.css'

const W = 78
const H = 50
/** Each level's band: its top and bottom, and its left and right across. The street is out front, at the lobby's feet. */
const BAND: Record<Level, { y0: number; y1: number; x0: number; x1: number }> = {
  roof: { y0: 2, y1: 11, x0: 6, x1: 48 },
  floor: { y0: 11, y1: 22, x0: 6, x1: 48 },
  lobby: { y0: 22, y1: 33, x0: 6, x1: 48 },
  basement: { y0: 34, y1: 46, x0: 6, x1: 48 },
  street: { y0: 24, y1: 33, x0: 50, x1: 76 },
}
/** Where a click on each level walks you to: the stairs, the street's door, or home. */
const GO: Record<Level, SpotId> = { roof: ENTRY.roof, floor: ENTRY.room, lobby: ENTRY.lobby, basement: ENTRY.laundry, street: ENTRY.street }
const PLACE_OF_LEVEL: Record<Level, Place> = { roof: 'roof', floor: 'hallway', lobby: 'lobby', basement: 'laundry', street: 'street' }
/** Your apartment's door along your floor, as a share of the hallway's width. */
const HOME_AT = 100 / PLACES.hallway.width

const along = (lv: Level, share: number): number => {
  const b = BAND[lv]
  return b.x0 + 3 + (b.x1 - b.x0 - 6) * Math.min(1, Math.max(0, share))
}
const mid = (lv: Level): number => (BAND[lv].y0 + BAND[lv].y1) / 2

export function Cutaway({ s }: { s: GameState }) {
  const dots = mapDots(s)
  const place = placeOf(s.player.view)
  const youX = dots.home ? along('floor', HOME_AT) : along(dots.you, s.player.x / PLACES[place].width)
  const go = (lv: Level) => walkTo(GO[lv], false)
  const goErrand = () => {
    if (s.neighbors.errand) walkTo(s.neighbors.errand.spot)
  }
  return (
    <svg className="cw" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="group" aria-label="The building">
      {/* the sky over the roof, the ground line, the street */}
      <rect x="0" y="33" width={W} height={H - 33} fill="#1a1218" />
      <path d={`M0 33.5 H${W}`} stroke="#6b5a7a" strokeWidth="1" />
      {LEVELS.map((lv) => {
        const b = BAND[lv]
        return (
          <rect
            key={lv}
            className={cx('cw-band', `cw-${lv}`, dots.you === lv && 'cw-here')}
            x={b.x0}
            y={b.y0}
            width={b.x1 - b.x0}
            height={b.y1 - b.y0}
            rx="1.5"
            role="button"
            aria-label={PLACES[PLACE_OF_LEVEL[lv]].name}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(lv)}
          />
        )
      })}
      {/* the stairwell, down the building's left side, and the water tank on the roof */}
      <path d="M11 4 V45" stroke="#2b2433" strokeWidth="3" strokeDasharray="2 1.4" pointerEvents="none" />
      <path d="M38 2 h7 v6 h-7z M39 8 v3 M44 8 v3" fill="#3a3046" stroke="#3a3046" strokeWidth="1" pointerEvents="none" />
      {/* your door on your floor, and the front door and the bodega's awning */}
      <rect x={along('floor', HOME_AT) - 1.5} y="14" width="3" height="7" fill="#9c7bff" opacity="0.8" pointerEvents="none" />
      <rect x="45" y="26" width="3" height="7" fill="#d9b46a" pointerEvents="none" />
      <path d="M62 24 h12 l-1.5 3 h-9z" fill="#3e8f5e" pointerEvents="none" />
      {dots.knock && <circle className="cw-knock" cx={along('floor', HOME_AT)} cy={mid('floor')} r="5.5" role="button" aria-label="Your door" onMouseDown={(e) => e.preventDefault()} onClick={() => answerTheDoor()} />}
      {dots.errand && <rect className="cw-errand" x={along(dots.errand, 0.75) - 4} y={mid(dots.errand) - 4} width="8" height="8" transform={`rotate(45 ${along(dots.errand, 0.75)} ${mid(dots.errand)})`} role="button" aria-label="The errand" onMouseDown={(e) => e.preventDefault()} onClick={goErrand} />}
      <circle className="cw-you" cx={youX} cy={mid(dots.you)} r="4" pointerEvents="none" />
    </svg>
  )
}
