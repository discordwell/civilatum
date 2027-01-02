import type { FC } from 'react'
import { TWELVE } from '../../alp/bells'
import { Cap, useHands, type KeyName } from '../../hands'
import type { Look, Shot, State, World } from '../../types'
import { shut } from './day'
import { Name } from './Name'
import { STRAP } from './rules'
import type { Rules } from './state'
import { asks, dark, TITLE } from './wake'

// All that ever lies over the picture: the dark it begins in, the title, a key when one needs it, and the twelve on their strap for as long as it takes to look at them.

/** In and out again, 0 to 1. */
const shown = (t: number, long: number, comes: number, goes: number): number => Math.max(0, Math.min(1, t / comes, (long - t) / goes))
const soft = (u: number): number => u * u * (3 - 2 * u)

/** The title: two words, for as long as one needs to read them. It comes and goes quickly, for half of it is glass. */
const Title: FC<{ t: number }> = ({ t }) => {
  const u = soft(shown(t, TITLE, 45, 40)), drift = t / TITLE
  return <Name style={{ opacity: u, letterSpacing: `${0.2 + 0.05 * drift}em` }} />
}

/** A slice of a branch, as whoever wants a lift has one round his neck (alp/slice.ts), and what the key is called is burnt into it; the long key is a split of it. */
export const Wood: FC<{ long: boolean; /** As long as whatever stands on it. */ fits?: boolean }> = ({ long, fits }) => long
  ? <svg viewBox="0 0 132 48" aria-hidden preserveAspectRatio={fits ? 'none' : undefined}><rect x="1.5" y="3" width="129" height="42" rx="13" fill="#4a3524" /><rect x="5" y="6.5" width="122" height="35" rx="10" fill="#d9b98a" /><path d="M8 15Q40 11 66 16T124 14M7 24Q36 28 70 23T125 26M9 34Q44 31 76 35T122 33" fill="none" stroke="#b98f5c" strokeWidth="1.4" opacity="0.75" /></svg>
  : <svg viewBox="0 0 48 48" aria-hidden><path d="M24 1.5C31 1 39 4.5 43 11C47 17 47.4 27 44 34C40.5 42 32 46.6 24 46.4C15 46.6 7.6 42.4 4 35C0.6 28 1 18 5 11.5C9 5 17 1.6 24 1.5Z" fill="#4a3524" /><path d="M24 5C30 4.7 37 7.6 40.2 13.2C43.6 19 43.9 26.6 41 32.6C38 39.4 31 43 24 42.9C16.4 43 10.2 39.4 7.2 33.2C4.4 27.2 4.7 19 8 13.4C11.4 7.9 18 5.1 24 5Z" fill="#dcbd8f" />
    <path d="M24 9.5C32 9 38.6 16 38.4 24.4C38.2 32.4 31.6 38.8 23.8 38.6C16 38.4 9.8 32 10 24C10.2 16.4 16.4 9.8 24 9.5ZM24.4 14C30 14 34 18.6 33.9 24.2C33.8 29.8 29.4 34 23.9 33.9C18.4 33.8 14.4 29.4 14.6 23.9C14.8 18.6 19 14 24.4 14Z" fill="none" stroke="#b98f5c" strokeWidth="1.2" opacity="0.7" /></svg>

const KEYS = { go: ['W'], lean: ['A', 'D'], jump: ['Space'] } as const satisfies Record<string, readonly KeyName[]>
const Keys: FC<{ what: keyof typeof KEYS }> = ({ what }) => {
  const hands = useHands()
  // Fingers have a stick, and that shows it.
  return hands === 'fingers' ? null : <div className="alp-keys" data-does={what} data-hands={hands}>{KEYS[what].map((k) => <span key={k} data-key={k}><Wood long={k === 'Space'} /><Cap k={k} /></span>)}</div>
}

/** Where number `i` hangs on the strap, from its left end, in the units of the drawing; the deepest is the largest. */
const LONG = 640, hangs = (i: number): { x: number; y: number; k: number } => { const u = (i + 0.7) / 12.4, x = 20 + u * (LONG - 40); return { x, y: 12 + 23 * 4 * u * (1 - u), k: 1.16 - i * 0.036 } }
/** One of them: whittled out of larch, each cut of the knife a plane of its own; or cast. */
const SHAPE = 'M0 2C7 2 9 6 9.6 13C10.2 21 11 26 15 31.5C15.6 32.8 15 33.6 13.6 33.6H-13.6C-15 33.6 -15.6 32.8 -15 31.5C-11 26 -10.2 21 -9.6 13C-9 6 -7 2 0 2Z'
const Hung: FC<{ wood?: boolean }> = ({ wood }) => <>
  <path d="M-3 -4Q0 -9 3 -4V4H-3Z" fill={wood ? '#8a5f34' : '#a87a2c'} />
  <circle cy="35.5" r="3.6" fill={wood ? '#4a2f18' : '#3b2c18'} />
  <path d={SHAPE} fill={`url(#alp-${wood ? 'wood' : 'brass'})`} stroke={wood ? '#4a2e17' : 'none'} strokeWidth="0.9" />
  {wood ? <path d="M-1.5 3C-3 12 -3.4 22 -4.6 33M4.6 4.2C5.6 13 6 23 9 33M-6.4 7C-7.4 17 -7.6 24 -10.4 32.6M-3.6 10L-3.2 15M1 17L1.6 24M7 21L8 26" fill="none" stroke="#6a4322" strokeWidth="0.8" opacity="0.7" /> : <path d="M-9.9 15.5Q0 17.6 9.9 15.5M-11.6 25.6Q0 28.2 11.6 25.6" fill="none" stroke="#6d4c16" strokeWidth="1.1" />}
</>
const Strap: FC<{ r: Rules; s: State; t: number }> = ({ r, s, t }) => {
  // In the pause it hangs there from above. When one has rung it comes up at the lower edge for two seconds, and the newest turns from wood to brass (the lead, 2027-01-01: nobody had known how many there are). It is small and hangs right at the edge: larger and higher up it lay over what he stands on (an art director, 2027-01-01).
  const u = r.pause ? soft(Math.min(1, t / 16)) : soft(shown(t, STRAP, 16, 26)), last = r.struck?.first ? r.struck.id : null
  return <svg className="alp-strap" data-rings={!r.pause || undefined} viewBox={`0 0 ${LONG} 92`} aria-hidden style={{ transform: `translate(-50%, ${(r.pause ? u - 1 : 1 - u) * 104}%)` }}>
    <defs>
      <linearGradient id="alp-brass" x1="0" x2="1"><stop offset="0" stopColor="#7d5a1c" /><stop offset="0.28" stopColor="#f3d68a" /><stop offset="0.45" stopColor="#c9983c" /><stop offset="0.82" stopColor="#8a6322" /><stop offset="1" stopColor="#c08f3a" /></linearGradient>
      <linearGradient id="alp-wood" x1="0" x2="1"><stop offset="0" stopColor="#6b4727" /><stop offset="0.22" stopColor="#c99a63" /><stop offset="0.42" stopColor="#dcb683" /><stop offset="0.44" stopColor="#b9854d" /><stop offset="0.74" stopColor="#a06f3d" /><stop offset="0.76" stopColor="#835629" /><stop offset="1" stopColor="#6a4424" /></linearGradient>
      <linearGradient id="alp-hide" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7b4a26" /><stop offset="0.5" stopColor="#5e3519" /><stop offset="1" stopColor="#3d210f" /></linearGradient>
    </defs>
    {r.pause ? <path d={`M-20 -6Q${LONG / 2} 48 ${LONG + 20} -6V-22H-20Z`} fill="url(#alp-hide)" /> : <>
      <path d={`M2 1Q${LONG / 2} 48 ${LONG - 2} 1`} fill="none" stroke="#3d210f" strokeWidth="13" strokeLinecap="round" /><path d={`M2 0Q${LONG / 2} 47 ${LONG - 2} 0`} fill="none" stroke="#74461f" strokeWidth="10.5" strokeLinecap="round" />
      {[2, LONG - 2].map((x) => <circle key={x} cx={x} cy="0" r="3.1" fill="#2a170b" stroke="#c9983c" strokeWidth="1.6" />)}
    </>}
    <path d={r.pause ? `M-20 -10Q${LONG / 2} 43 ${LONG + 20} -10` : `M10 -2Q${LONG / 2} 43 ${LONG - 10} -2`} fill="none" stroke="#e2c69a" strokeWidth="1.3" strokeDasharray="5 4" opacity="0.7" />
    {TWELVE.map((id, i) => {
      const { x, y, k } = hangs(i), had = r.bells.includes(id), now = id === last, since = now ? s.tick - r.struck!.tick : t, a = (now ? 26 : 5) * Math.sin(since * (now ? 0.24 : 0.13) + i * 0.9) * Math.exp(-since / (now ? 60 : 80))
      const grows = now ? soft(Math.min(1, Math.max(0, (since - 14) / 16))) : 1, lit = had && (!now || since > 14)
      return <g key={id} transform={`translate(${x} ${y}) scale(${k * (now ? 1 + 0.35 * Math.sin(Math.PI * Math.min(1, Math.max(0, (since - 10) / 34))) : 1)}) rotate(${a})`}>
        {(!lit || grows < 1) && <Hung wood />}
        {lit && <g opacity={grows}><Hung /></g>}
        {lit && <g transform={`scale(${grows})`} fill="#b3202a"><path d="M0 0C-5 -4 -9 -3 -8 1C-7 4 -3 3 0 0C5 -4 9 -3 8 1C7 4 3 3 0 0Z" /><path d="M-1 0Q-6 8 -5 17L-2.4 14.6L-0.4 17.4Q-1.6 8 1 0ZM1 0Q6 7 7 15L4.4 13.4L3 16Q2.6 8 -1 0Z" /></g>}
      </g>
    })}
  </svg>
}

export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; look?: Look; press(key: string): void }> = ({ r, s }) => {
  const black = Math.max(dark(r, s), shut(r, s)), asked = asks(r, s), title = r.title && s.tick >= r.title ? s.tick - r.title : null, strap = r.pause ? r.pause.n : r.strap ? s.tick - r.strap : null
  return <>
    {black > 0 && <div className="alp-dark" style={{ opacity: black }} />}
    {r.pause && <div className="alp-pause" />}
    {title !== null && !r.pause && <Title t={title} />}
    {asked && !r.pause && !(strap !== null && strap >= 0) && <Keys what={asked} />}
    {strap !== null && strap >= 0 && !r.eve?.is.match(/rings|feast/) && <Strap r={r} s={s} t={strap} />}
  </>
}
