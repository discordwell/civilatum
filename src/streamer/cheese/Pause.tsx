import { useEffect, useState, type FC } from 'react'
import { useHands } from '../world/hands'
import { Bar } from '../world/isle/TrashBar'
import type { Foot } from '../world/isle/trashfoot'
import { PRESS, type Paused } from '../world/isle/trashkeys'
import type { Look, State, World } from '../world/types'
import { trash, wordsOf } from './big'
import { clip } from './clip'
import { choose, set } from './save'
import './pause.css'

/** It lies in the folder island/ of the finished one's page; the dev server has both at one address. */
const at = (path: string): string => (import.meta.env.DEV ? (path === '../' ? '?game=cheese' : '?game=streamer') : path)
const PICTURES = { auto: 'automatic', better: 'better', faster: 'faster' } as const
const NEXT = { auto: 'better', better: 'faster', faster: 'auto' } as const

interface Asked {
  again(): void
  /** How often the button on the top has been down, once it has been in this run: starting again is another round then. */
  next(): number | null
  film(): void
  go(): void
  /** The window is there. */
  seen(): void
}
/** What one can press and set in the pause. */
export const pauseFoot = ({ again, next, film, go, seen }: Asked): Foot => function PauseFoot({ s, press }) {
  const [sure, ask] = useState(false)
  const hands = useHands(), round = next()
  useEffect(seen, [])
  return <footer className="cheese-foot">
    <button type="button" className="trash-go" autoFocus={hands !== 'fingers'} onClick={go}>Go on</button>
    {s.inside && <button type="button" onClick={() => press(PRESS.leave)}>Leave this game</button>}
    {clip() && <button type="button" className="cheese-clip" onClick={film}>Clip that</button>}
    <Switch name="Music" on={set.music > 0} set={(on) => choose({ music: Number(on) })} />
    <Switch name="Noises" on={set.noises > 0} set={(on) => choose({ noises: Number(on) })} />
    <button type="button" onClick={() => choose({ picture: NEXT[set.picture] })}>Graphics <em>{PICTURES[set.picture]}</em></button>
    {hands !== 'keys' && <Switch name="Left-handed" on={set.left} set={(left) => choose({ left })} />}
    <button type="button" className="cheese-again" onBlur={() => ask(false)} onClick={() => (sure ? again() : ask(true))}>{sure ? 'Are you sure?' : round === null ? 'Start again' : `Again, ${wordsOf(round)}`}</button>
    <a href={at('../')}>This is an old version. <b>The finished one</b></a>
    <a href={at('../../')}>Make this game yourself: <b>Streamer Mode</b></a>
  </footer>
}

const Switch: FC<{ name: string; on: boolean; set(on: boolean): void }> = ({ name, on, set }) =>
  <button type="button" aria-pressed={on} onClick={() => set(!on)}>{name} <em>{on ? 'on' : 'off'}</em></button>

/** The window called Trash for whoever opens it before all of the island is on the page. It needs that only as it is built (`next`), and not on the graphics card, where it comes much later; until
 * then it is the same window, and a cheese goes round in it. */
export const Opens: FC<{ p: Paused; s: State; next?: World | null; look: Look; Foot: Foot; press(key: string): void }> = ({ p, s, next, look, Foot, press }) => {
  const Trash = trash()
  if (next && Trash) return <Trash p={p} been={[]} s={s} w={next} look={look} press={press} />
  return <div className="trash-back">
    <section className="trash-win" role="dialog" aria-label="Trash" style={{ ['--i' as string]: 0 }}>
      <Bar close={() => press(PRESS.resume)} />
      <div className="trash-scroll"><div className="trash-map cheese-opens"><svg viewBox="0 0 32 32" aria-hidden><path d="M29.6 12.6A14 14 0 1 0 24.6 27L16 16Z" /><circle cx="10" cy="11" r="2.8" /><circle cx="11" cy="21" r="2.4" /><circle cx="19" cy="8" r="1.7" /></svg></div></div>
      <Foot p={p} s={s} press={press} />
    </section>
  </div>
}
