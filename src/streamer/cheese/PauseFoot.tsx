import { useState, type FC } from 'react'
import { useHands } from '../world/hands'
import { wordsOf } from '../world/games/bigCheese/rounds'
import type { Foot } from '../world/isle/trashfoot'
import { PRESS } from '../world/isle/trashkeys'
import { clip } from './clip'
import { choose, set } from './save'
import './pause.css'

const PICTURES = { auto: 'automatic', better: 'better', faster: 'faster' } as const
const NEXT = { auto: 'better', better: 'faster', faster: 'auto' } as const

interface Asked {
  again(): void
  /** How often the button on the top has been down, once it has been in this run: starting again is another round then. */
  next(): number | null
  film(): void
}
/** What one can press and set in the pause. */
export const pauseFoot = ({ again, next, film }: Asked): Foot => function PauseFoot({ s, press }) {
  const [sure, ask] = useState(false)
  const hands = useHands(), round = next()
  return <footer className="cheese-foot">
    <button type="button" className="trash-go" autoFocus={hands !== 'fingers'} onClick={() => press(PRESS.resume)}>Go on</button>
    {s.inside && <button type="button" onClick={() => press(PRESS.leave)}>Leave this game</button>}
    {clip() && <button type="button" className="cheese-clip" onClick={film}>Clip that</button>}
    <Switch name="Music" on={set.music > 0} set={(on) => choose({ music: Number(on) })} />
    <Switch name="Noises" on={set.noises > 0} set={(on) => choose({ noises: Number(on) })} />
    <button type="button" onClick={() => choose({ picture: NEXT[set.picture] })}>Graphics <em>{PICTURES[set.picture]}</em></button>
    {hands !== 'keys' && <Switch name="Left-handed" on={set.left} set={(left) => choose({ left })} />}
    <button type="button" className="cheese-again" onBlur={() => ask(false)} onClick={() => (sure ? again() : ask(true))}>{sure ? 'Are you sure?' : round === null ? 'Start again' : `Again, ${wordsOf(round)}`}</button>
    <a href="../">Make this game yourself: <b>Streamer Mode</b></a>
  </footer>
}

const Switch: FC<{ name: string; on: boolean; set(on: boolean): void }> = ({ name, on, set }) =>
  <button type="button" aria-pressed={on} onClick={() => set(!on)}>{name} <em>{on ? 'on' : 'off'}</em></button>
