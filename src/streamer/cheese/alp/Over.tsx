import { useEffect, useReducer, useRef, useState, type FC, type ReactNode } from 'react'
import { hands, useHands } from '../../world/hands'
import { Wood } from '../../world/games/alp/Over'
import { PRESS } from '../../world/isle/trashkeys'
import type { State } from '../../world/types'
import { clip } from '../clip'
import type { Does, Lies } from '../edition'
import { choose, set } from '../save'
import { climbsOut, inBin, through } from './bin'
import { game, rulesOf, sleeps } from './game'
import './alp.css'

// What lies over the alp on its page. The dark, the title, the keys and the twelve on their strap are the game's own (world/games/alp/Over.tsx). What one can press is cut from the same branch: a slice with a sign burnt into it,
// there when he stands or somebody reaches for it, and then gone; and in the pause four splits of it, and nothing else.

/** One thing to press, on a slice of a branch. */
const Slice: FC<{ name: string; on?: boolean; lit?: boolean; down?: boolean; act(): void; children: ReactNode }> = ({ name, on = true, lit, down, act, children }) => {
  const how = down ? { onPointerDown: act, 'data-press': '' } : { onClick: act }
  return <button type="button" className="alp-slice" aria-label={name} data-is={name.toLowerCase().split(' ')[0]} data-on={on || undefined} data-lit={lit || undefined} tabIndex={-1} {...how} onPointerUp={(e) => e.currentTarget.blur()}>
    <Wood long={false} /><svg viewBox="0 0 48 48" aria-hidden>{children}</svg>
  </button>
}

/** Ticks he has stood until they come; milliseconds they stay after a mouse has moved, and after he has squeaked: whoever does that does it again. */
const STANDS = 45, STAYS = 2200, AGAIN = 15000
const Hand: FC<{ s: State; does: Does }> = ({ s, does }) => {
  const at = useHands(), film = clip(), [, again] = useReducer((n: number) => n + 1, 0)
  const reached = useRef(-Infinity), squeaked = useRef(-Infinity), now = performance.now()
  useEffect(() => {
    const moves = (e: PointerEvent): void => {
      if (e.pointerType !== 'mouse') return
      reached.current = performance.now()
      again()
    }
    window.addEventListener('pointermove', moves)
    return () => window.removeEventListener('pointermove', moves)
  }, [])
  if (sleeps(s)) return null
  // Over the title nothing else is read.
  const r = rulesOf(s), stands = r.stood > STANDS && !r.title, there = stands || now - reached.current < STAYS, lit = !!film?.waiting()
  return <div className="alp-hand">
    <Slice name="Pause" on={there} act={() => does.taps('p')}><path d="M18.5 15.5Q18 24 18.6 32.5M29.4 15.5Q30 24 29.5 32.5" /></Slice>
    {film && <Slice name="Clip that" on={there} lit={lit} act={does.film}><path d="M13.5 22.5H34.6V34.2H13.5ZM13.5 22.5L14.8 17.2 33.6 14.6 34.3 18.9ZM20 21.5L21.8 16.4M27.2 20.4L29 15.4" /></Slice>}
    {film && <film.Ribbon press={does.film} />}
    {at === 'fingers' && <Slice name="Squeak" down on={stands || now - squeaked.current < AGAIN} act={() => { squeaked.current = performance.now(); does.squeak() }}>
      <path d="M12.6 21.2A4.4 4.4 0 1 1 18.6 17.2M21.2 17A4.4 4.4 0 1 1 27 21.6M12.6 21.2C10.6 25 11.6 31.6 19.8 33.6 27.4 31.8 29 26 27 21.6M17.2 24.4V25.4M22.6 24.4V25.4M17.8 29.2Q20 31.4 22.2 29.2M32.4 20.4Q35 24.6 32.6 28.8M36.2 17.4Q40.4 24.4 36.6 31.4" /></Slice>}
  </div>
}

/** `soon`: not yet, but it has its place: whoever reaches for another one hits that. */
const Board: FC<{ act(): void; main?: boolean; on?: boolean; soon?: boolean; left?(): void; children: string }> = ({ act, main, on, soon, left, children }) =>
  <button type="button" className="alp-board" data-main={main || undefined} aria-pressed={on} disabled={soon} autoFocus={main && hands() !== 'fingers'} onClick={act} onBlur={left}><Wood long fits /><span>{children}</span></button>

/** The picture stays, and he looks at you. */
const Pause: FC<{ does: Does }> = ({ does }) => {
  const [sure, ask] = useState(false), loud = set.music > 0 || set.noises > 0
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(does.seen, [])
  return <div className="alp-boards" role="dialog" aria-label="Pause"><footer>
    <Board main act={() => does.press(PRESS.resume)}>Go on</Board>
    <Board on={loud} act={() => { choose({ music: +!loud, noises: +!loud }); again() }}>Sound</Board>
    <Board act={does.film} soon={!clip()}>Film</Board>
    <Board left={() => ask(false)} act={() => (sure ? does.again() : ask(true))}>{sure ? 'Really?' : 'From the beginning'}</Board>
  </footer></div>
}

/** Out of the bin one comes into the version before; and whoever comes back from there stands beside it. */
function leaves(s: State): void {
  climbsOut(s)
  clip()?.touched()
  location.assign(import.meta.env.DEV ? '?game=cheese&island' : 'island/')
}

export const Over: FC<Lies> = ({ s, w, shot, look, shows, does }) => {
  const Own = game.Over!, r = rulesOf(s), dark = inBin(s), gone = through(s)
  useEffect(() => { if (gone) leaves(s) }, [gone, s])
  return <>
    {dark > 0 && <div className="alp-dark" style={{ opacity: dark }} />}
    <Own r={r} s={s} w={w} shot={shot} look={look} press={does.inside} />
    {!shows && (r.pause ? <Pause does={does} /> : <Hand s={s} does={does} />)}
  </>
}
