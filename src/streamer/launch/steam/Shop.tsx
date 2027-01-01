import { memo } from 'react'
import { MOM, REVIEWS, type Review } from '../../content/steam'
import { out, pop, progress } from '../../builds/titles/frame'
import { fmtInt } from '../../ui/format'
import { DINGS, launch, ratingAt, reviewsAt, wishlistsAt } from '../timing'
import type { Launch } from '../../sim/systems/build/types'
import { COMES } from './found'
import { Cricket, Daisies, Heart, Kettle, Thumb } from './Marks'

// The shop's own side: his game in the dark margin, and beside it a very large, very empty page. Then his mom has all of that page; then everybody.

/** 1 at the bell, and gone a moment later. */
const since = (t: number, at: number): number => (t < at ? 0 : Math.max(0, 1 - (t - at) / 0.35))
export const hoursOf = (h: number): string => `${fmtInt(Math.floor(h))}${(h % 1).toFixed(1).slice(1)} hours on record`

/** The page behind whatever is written, and what stands on it until the first one is. */
export function Shop({ t, l, name }: { t: number; l: Launch; name: string }) {
  // The margin goes as soon as there is something to read.
  const goes = out(progress(t, launch.mom - 0.1, 0.45)), empty = t < launch.mom
  const wishes = wishlistsAt(l, t), hop = Math.max(...DINGS.map((d) => since(t, d)))
  return <main className="st-shop">
    <aside style={{ transform: `translateX(${-460 * goes}px)` }}>
      <div className="st-brand"><Kettle className="st-mark"/><b>Steam</b></div>
      <h1>Big Cheese</h1>
      <p>{name}</p>
      <div className="st-buy">Buy for $9.99</div>
    </aside>
    {empty && <section className="st-empty">
      <header><h2>Reviews</h2>
        <span><Heart style={{ transform: `scale(${1 + 0.5 * hop})`, color: wishes ? 'var(--red)' : 'var(--faint)' }}/><b>{wishes}</b> {wishes === 1 ? 'wishlist' : 'wishlists'}</span><span><b>1</b> playing</span></header>
      <p>No reviews.</p>
      {t >= launch.cricket && <Cricket className="st-cricket" style={{ transform: `translate(${-190 + 190 * progress(t, launch.cricket - 0.4, 0.4)}px, ${Math.sin(progress(t, launch.cricket - 0.4, 0.4) * Math.PI) * -46}px) rotate(${(t - launch.cricket) % 1.03 < 0.52 ? Math.sin(t * 90) * 1.6 : 0}deg)` }}/>}
    </section>}
    {!empty && <Mom t={t}/>}
  </main>
}

function Mom({ t }: { t: number }) {
  const comes = out(progress(t, launch.mom, 0.4))
  const [first, then] = MOM.says.split(/(?<=\.) /)
  // She has had her say: the page is empty again for the next one.
  const goes = progress(t, launch.rolls - 0.15, 0.4) ** 2
  return goes < 1 && <article className="st-mom" style={{ transform: `translate(${(1 - comes) * 900}px, ${-820 * goes}px)` }}>
    <header><Daisies/><div><b>{MOM.who}</b>{hoursOf(MOM.hours)}</div><Thumb/></header>
    <p>{first}<br/>{then}</p>
  </article>
}

const SHARES = { Positive: 100, 'Mostly Positive': 78, 'Very Positive': 94 } as Readonly<Record<string, number>>
/** The line over them, as it changes. When it stops at 94 somebody has drawn a ring round that. */
export function Rating({ t, l }: { t: number; l: Launch }) {
  if (t < launch.mom || t >= launch.slam + 0.4) return null
  const rating = ratingAt(Math.min(t, launch.slam - 0.01))!, reviews = reviewsAt(l, Math.min(t, launch.slam - 0.01)), hop = Math.max(...DINGS.map((d) => since(t, d)))
  const ring = progress(t, launch.halts + 0.25, 0.5), swept = progress(t, launch.slam, 0.4) ** 2
  return <header className="st-rating" style={{ transform: `translateY(${(1 - out(progress(t, launch.mom, 0.35))) * -220 - swept * 260}px)` }}>
    <Thumb/>
    <div><b key={rating}>{rating}</b><span>{fmtInt(reviews)} {reviews === 1 ? 'review' : 'reviews'}</span></div>
    {t >= launch.rolls && <strong>{SHARES[rating]}%
      {ring > 0 && <svg viewBox="0 0 240 130" aria-hidden><path pathLength="1" strokeDasharray="1" strokeDashoffset={1 - ring} d="M190 24C120 0 22 12 12 62C4 112 92 126 152 118C216 110 240 74 222 44C204 14 130 2 70 20"/></svg>}</strong>}
    <div className="wish"><b style={{ transform: `scale(${1 + 0.14 * hop})` }}><Heart/>{fmtInt(wishlistsAt(l, Math.min(t, launch.slam - 0.01)))}</b><span>{wishlistsAt(l, t) === 1 ? 'wishlist' : 'wishlists'}</span></div>
  </header>
}

export const Card = memo(function Card({ r, loud }: { r: Review; loud: boolean }) {
  return <article className="st-card" data-down={r.down} data-loud={loud || undefined}>
    <Thumb/>
    <div><header><b>{r.who}</b>{hoursOf(r.hours)}</header><p>{r.says}</p></div>
  </article>
})

/** Where each of them comes to rest on the sheet: its left upper corner and how crooked it lies. The first ones beside each other, that they can be read; then over those, over the window's edge, and over his face. */
const LIES: readonly (readonly [x: number, y: number, turn: number])[] = [
  [230, 400, -3], [40, 640, 1.4], [640, 640, -1.6], [60, 250, 1.2], [-40, 770, -2.4], [690, 300, 2.2],
  [430, 770, -1.2], [-70, 450, 2.6], [900, 740, 1.8], [300, 660, -2], [780, 262, -1.2], [180, 822, 2.2], [1060, 560, -2.6], [560, 520, 1], [-90, 640, -1.6], [1010, 840, 1.4], [1130, 380, 3],
]
/** The first of them is large, and has the page to itself for a moment. */
const LOUD = 0
const lies = (i: number): readonly [number, number, number] => {
  const known = LIES[i]
  if (known) return known
  const n = i - LIES.length, dice = (k: number): number => Math.abs((Math.sin((n + 1) * k) * 43758.5) % 1)
  return [-110 + dice(12.99) * 1290, 268 + dice(78.23) * 590, (dice(37.7) - 0.5) * 8]
}

/** They lie over everything, and nothing of the window holds them back. All of them are there before the first one is seen: with each that was put in, the browser asked anew how all of the desk looks (desk.css and others say
 * `:has`), 17 ms a picture. */
export function Reviews({ t, dark }: { t: number; dark: number }) {
  if (t < launch.mom + 1 || t >= launch.slam + 0.7) return null
  // When it comes down across everything they are swept off.
  const swept = progress(t, launch.slam, 0.6) ** 2
  return <div style={dark ? { filter: `brightness(${1 - 0.8 * dark})` } : undefined}>{REVIEWS.map((r, i) => {
    const at = COMES[i]!, [x, y, turn] = lies(i), u = pop(progress(t, at, 0.34))
    return <div key={i} className="st-lies" style={{ visibility: t < at ? 'hidden' : undefined, transform: `translate(${x + swept * (x - 500) * 2}px, ${y + (1 - u) * 520 + swept * 1100}px) rotate(${turn + (1 - u) * 5 + swept * turn * 12}deg)` }}><Card r={r} loud={i === LOUD}/></div>
  })}</div>
}
