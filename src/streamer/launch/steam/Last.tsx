import { memo, useId } from 'react'
import { BEST_SELLERS, BORED, GREG } from '../../content/steam'
import { out, pop, progress, Wash } from '../../builds/titles/frame'
import { fmtInt } from '../../ui/format'
import { launch, wishlistsAt } from '../timing'
import type { Launch } from '../../sim/systems/build/types'
import { Thumb } from './Marks'
import { Card, hoursOf } from './Shop'

/** How dark it is while somebody is still writing, 0 to 1: also over the reviews that lie outside of the window. */
export const hushed = (t: number): number => (t < launch.halts + 0.3 ? 0 : out(progress(t, launch.halts + 0.3, 0.5)) * (1 - progress(t, launch.slam, 0.45) ** 2))

/** Everything has stopped, and somebody is still writing. The thumb is down; then he thinks better of it, and it turns over. */
export function Writes({ t }: { t: number }) {
  if (t < launch.halts + 0.3 || t >= launch.slam + 0.5) return null
  const comes = pop(progress(t, launch.writes, 0.35))
  const wrote = t >= launch.bored, turns = pop(progress(t, launch.edits + 0.35, 0.4)), swept = progress(t, launch.slam, 0.45) ** 2
  return <>
    <div className="st-hush" style={{ opacity: hushed(t) }}/>
    {t >= launch.writes && <article className="st-bored" style={{ transform: `translateY(${(1 - comes) * 300 - swept * 1000}px) scale(${1 - swept * 0.3})` }}>
      <Thumb className="st-thumb" data-shown={wrote || undefined} style={{ transform: `rotate(${180 - 180 * turns}deg) scaleX(${1 - 2 * turns})`, color: turns > 0.5 ? 'var(--good)' : 'var(--red)' }}/>
      <div>
        <header>{BORED.who}<b>{hoursOf(BORED.hours)}</b></header>
        {!wrote ? <p className="st-dots">{[0, 1, 2].map((i) => <i key={i} style={{ transform: `translateY(${-14 * Math.max(0, Math.sin(t * 9 - i * 0.9))}px)` }}/>)}</p> : <p>{BORED.says}</p>}
        <footer style={{ opacity: t >= launch.edits ? 1 : 0 }}><span>Edited just now</span>{BORED.edited}</footer>
      </div>
    </article>}
  </>
}

/** What sells best goes by behind it, from the tail of the list up to him. */
const Sellers = memo(function Sellers() {
  return <ol>{BEST_SELLERS.map((name, i) => <li key={name} data-his={!i || undefined}><b>#{i + 1}</b><i style={{ background: i ? `hsl(${(i * 67 + 20) % 360} 38% 42%)` : undefined }}>{i ? name[0] : null}</i>{name}</li>)}</ol>
})

const FONT = { fontFamily: 'var(--sm-font)', fontWeight: 900, fontStretch: '100%' } as const
/** Letters as deep as those of its title: each `[how far down, which colour, how wide a line]`, the lowest first. */
const DEEP: readonly (readonly [number, string, number])[] = [[30, '#29152a', 39], [23, '#a23822', 26], [13, '#ea7324', 24], [0, '#30172b', 32], [0, '#ffbe32', 13]]
const Verdict = memo(function Verdict({ id }: { id: string }) {
  return <svg className="st-verdict" viewBox="0 0 1600 900" role="img" aria-label="Overwhelmingly Positive">
    <defs>
      <Wash id={id + 'milk'} colors={['#fffef2', '#fff9cf', '#ffdf69']}/><Wash id={id + 'enamel'} colors={['#ffd18b', '#ff8951', '#ed512a']}/>
      <g id={id + 'words'} style={FONT}>
        <text x="46" y="472" fontSize="203" textLength="1500" lengthAdjust="spacingAndGlyphs">OVERWHELMINGLY</text>
        <text x="276" y="742" fontSize="298" textLength="800" lengthAdjust="spacingAndGlyphs">POSITIVE</text>
      </g>
      <path id={id + 'thumb'} d="M20 99Q20 90 29 90H62V199H29Q20 199 20 190ZM79 94L110 62Q122 47 123 21Q123 9 139 11Q167 17 167 46L158 80H197Q221 80 214 107L195 178Q191 199 168 199H102L79 191Z"/>
    </defs>
    <g transform="rotate(-5 800 495)" strokeLinejoin="round">
      {DEEP.map(([y, c, w]) => <use key={y + c} href={`#${id}words`} y={y} fill={c} stroke={c} strokeWidth={w}/>)}
      <use href={`#${id}words`} fill={`url(#${id}milk)`} stroke="#fff5b8" strokeWidth="6"/>
      <g transform="translate(18 524) rotate(-7 120 110) scale(1.08)">
        <use href={`#${id}thumb`} y="17" fill="#28162c" stroke="#28162c" strokeWidth="31"/>
        <use href={`#${id}thumb`} y="8" fill="#fa932a" stroke="#fa932a" strokeWidth="24"/>
        <use href={`#${id}thumb`} fill="#321d37" stroke="#321d37" strokeWidth="24"/>
        <use href={`#${id}thumb`} fill={`url(#${id}enamel)`} stroke="#fff6ca" strokeWidth="9"/>
      </g>
    </g>
  </svg>
})

/** How many, and they do not fit: it goes on over the window's edge (LaunchShow.tsx draws it where nothing is cut). */
export function Sum({ t, l }: { t: number; l: Launch }) {
  const since = t - launch.slam - 0.5
  if (since < 0) return null
  // From where it had stopped it runs on to the last one.
  const from = wishlistsAt(l, launch.slam - 0.01), k = pop(progress(since, 0, 0.36)), text = fmtInt(Math.round(from + (l.wishlists - from) * out(progress(since, 0.1, 1.1)))), beat = 1 + 0.03 * Math.max(0, Math.sin(since * 15.7)) * progress(since, 0.4, 0.2)
  return <svg className="st-sum" viewBox="0 0 800 260" style={{ transform: `rotate(-5deg) scale(${(3 - 2 * k) * beat})`, opacity: Math.min(1, since * 8) }} aria-hidden>
    <g strokeLinejoin="round" style={FONT}>
      {([[14, '#29152a', 22], [8, '#b64d23', 14], [0, '#351a29', 14]] as const).map(([y, c, w]) => <text key={y} x="20" y={200 + y} fontSize="150" textLength="760" lengthAdjust="spacingAndGlyphs" fill={c} stroke={c} strokeWidth={w}>{text}</text>)}
      <text x="20" y="200" fontSize="150" textLength="760" lengthAdjust="spacingAndGlyphs" fill="#fff3c4">{text}</text>
    </g>
    <text x="28" y="66" fontSize="52" fill="#4e1a12" style={{ ...FONT, fontWeight: 800 }}>wishlists</text>
  </svg>
}

const shook = (since: number): number => (since < 0.16 ? 0 : Math.exp(-(since - 0.16) * 7) * Math.sin((since - 0.16) * 60))
/** What is behind him then. */
export function Finale({ t }: { t: number }) {
  const since = t - launch.slam, hit = since - 0.16
  if (since < 0) return null
  const list = 1 - (1 - progress(since, 0.6, 3)) ** 2.4
  return <div className="st-finale" style={{ opacity: Math.min(1, since / 0.14) }}>
    <div className="st-rays" style={{ transform: `scale(4) rotate(${since * 5}deg)` }}/>
    <div className="st-sellers"><div style={{ transform: `translateY(${(1 - list) * -820}px)` }}><Sellers/></div></div>
    {hit > 0 && hit < 0.3 && <div className="ln-flash" style={{ opacity: 0.85 * (1 - hit / 0.3) }}/>}
  </div>
}
/** And what comes down across everything, him too. */
export function Falls({ t }: { t: number }) {
  const id = useId(), since = t - launch.slam
  if (since < 0) return null
  const fell = Math.min(1, since / 0.16)
  return <div className="st-falls" style={{ transform: `translateY(${shook(since) * 16}px) scale(${1 + (1 - fell ** 2) * 1.9})`, opacity: Math.min(1, fell * 2) }}><Verdict id={id}/></div>
}

/** And when all of them have written there is one more, who has taken his time. */
export function Late({ t }: { t: number }) {
  const since = t - launch.slam - 2.9
  if (since < 0) return null
  return <div className="st-lies" data-late style={{ transform: `translate(420px, ${772 + 260 * (1 - pop(progress(since, 0, 0.4)))}px) rotate(2deg)` }}><Card r={GREG} loud={false}/></div>
}
