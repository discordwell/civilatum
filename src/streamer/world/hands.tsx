import { useSyncExternalStore, type HTMLAttributes } from 'react'

// Which hands he is in: keys, a gamepad, or fingers on a screen. In Streamer Mode it is always keys. Whoever shows a key shows it with <Cap>: with other
// hands it is a picture of what these do instead.

export type Hands = 'keys' | 'pad' | 'fingers'
/** The keys of all the games, by what they are for: W S A D, Space, E, Esc. */
export type KeyName = 'W' | 'S' | 'A' | 'D' | 'Space' | 'E' | 'Esc'

let now: { hands: Hands; labels: Partial<Record<KeyName, string>> } = { hands: 'keys', labels: {} }
const listeners = new Set<() => void>()
const tell = (next: Partial<typeof now>): void => {
  now = { ...now, ...next }
  for (const l of listeners) l()
}
export const hands = (): Hands => now.hands
export const setHands = (to: Hands): void => { if (to !== now.hands) tell({ hands: to }) }
/** What is printed on these keys where it is not what we call them (a French keyboard has Z where ours has W). */
export const setLabels = (labels: Partial<Record<KeyName, string>>): void => tell({ labels })
const heard = (l: () => void): (() => void) => (listeners.add(l), () => void listeners.delete(l))
export const useHands = (): Hands => useSyncExternalStore(heard, hands, hands)
const useLabel = (k: string): string => useSyncExternalStore(heard, () => now.labels[k as KeyName] ?? k, () => k)

const WAYS: Partial<Record<KeyName, number>> = { W: 0, D: 90, S: 180, A: 270 }
/** The four buttons of a gamepad under the right thumb: which one it is, from the lower one round to the left. They have other names on each. */
const BUTTONS: Partial<Record<KeyName, readonly [x: number, y: number]>> = { Space: [20, 30], E: [10, 20], Esc: [30, 20] }
const SPOTS = [[20, 30], [10, 20], [20, 10], [30, 20]] as const

function Pad({ k }: { k: KeyName }) {
  const way = WAYS[k], on = BUTTONS[k]
  return <svg viewBox="0 0 40 40" aria-label={way !== undefined ? 'stick' : 'button'}>
    {way !== undefined ? <>
      <circle cx="20" cy="20" r="17" className="cap-well" />
      <g className={`cap-goes cap-${k}`}><circle cx="20" cy="20" r="9.5" className="cap-knob" /></g>
      <path d="M14.5 7L20 1.5L25.5 7Z" transform={`rotate(${way} 20 20)`} className="cap-arrow" />
    </> : SPOTS.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6.4" className={on?.[0] === x && on[1] === y ? 'cap-now' : 'cap-off'} />)}
  </svg>
}
function Finger({ k }: { k: KeyName }) {
  const way = WAYS[k]
  return <svg viewBox="0 0 40 40" aria-label={way !== undefined ? 'thumb' : k === 'Space' ? 'hold' : k}>
    {way !== undefined ? <>
      <circle cx="20" cy="20" r="17" className="cap-well" />
      <g className={`cap-goes cap-${k}`}><circle cx="20" cy="20" r="9.5" className="cap-knob" /></g>
      <path d="M14.5 7L20 1.5L25.5 7Z" transform={`rotate(${way} 20 20)`} className="cap-arrow" />
    </> : k === 'Space' ? <><circle cx="20" cy="20" r="17" className="cap-fills" /><circle cx="20" cy="20" r="9.5" className="cap-knob" /></>
      : k === 'E' ? <Eek /> : <path d="M11 11l18 18M29 11L11 29" className="cap-line" />}
  </svg>
}

/** The button he squeaks with: what he says, and not a loudspeaker, which everywhere else turns the sound off. */
export const Eek = () => <svg viewBox="0 0 40 40" className="cap-eek" aria-hidden>
  <path d="M20 5C31 5 37.5 11 37.5 18.5S31 32 20 32q-2 0-4-.3L8.5 37l1.3-7.6C5 27 2.5 23 2.5 18.5 2.5 11 9 5 20 5Z" />
  <text x="20" y="23.5" textAnchor="middle">eek!</text></svg>

/** A key as one sees it, or what does the same in the hands he is in. */
export function Cap({ k, children, ...rest }: { k: KeyName } & HTMLAttributes<HTMLElement>) {
  const at = useHands(), label = useLabel(k)
  return at === 'keys' ? <kbd {...rest}>{children ?? label}</kbd> : <kbd {...rest} data-hands={at}>{at === 'pad' ? <Pad k={k} /> : <Finger k={k} />}</kbd>
}
