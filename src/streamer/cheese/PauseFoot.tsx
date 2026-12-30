import { useState, type FC } from 'react'
import { useHands } from '../world/hands'
import { wordsOf } from '../world/games/bigCheese/rounds'
import type { TrashFoot } from '../world/isle/Trash'
import { PRESS } from '../world/isle/trashkeys'
import { choose, set } from './save'

type Foot = NonNullable<Parameters<typeof TrashFoot.Provider>[0]['value']>
const PICTURES = { auto: 'by itself', better: 'better', faster: 'faster' } as const
const NEXT = { auto: 'better', better: 'faster', faster: 'auto' } as const

/** What one can set in the pause. `next`: the button on the top has been down, and so many times now: starting again is another round then. */
export const pauseFoot = (again: () => void, next: () => number | null): Foot => function PauseFoot({ s, press }) {
  const [sure, ask] = useState(false)
  const hands = useHands(), round = next()
  return <footer className="cheese-foot">
    <button type="button" className="trash-go" autoFocus onClick={() => press(PRESS.resume)}>Go on</button>
    {s.inside && <button type="button" onClick={() => press(PRESS.leave)}>Leave this game</button>}
    <Switch name="Music" on={set.music > 0} set={(on) => choose({ music: Number(on) })} />
    <Switch name="Noises" on={set.noises > 0} set={(on) => choose({ noises: Number(on) })} />
    <button type="button" onClick={() => choose({ picture: NEXT[set.picture] })}>Picture <em>{PICTURES[set.picture]}</em></button>
    {hands !== 'keys' && <Switch name="Left-handed" on={set.left} set={(left) => choose({ left })} />}
    <button type="button" onBlur={() => ask(false)} onClick={() => (sure ? again() : ask(true))}>{sure ? 'Are you sure?' : round === null ? 'Start again' : `Again, ${wordsOf(round)}`}</button>
    <a href="../">Make this game yourself: <b>Streamer Mode</b></a>
  </footer>
}

const Switch: FC<{ name: string; on: boolean; set(on: boolean): void }> = ({ name, on, set }) =>
  <button type="button" aria-pressed={on} onClick={() => set(!on)}>{name} <em>{on ? 'on' : 'off'}</em></button>
