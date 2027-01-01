import { useEffect, useState, type FC } from 'react'
import { hands, useHands } from '../world/hands'
import { decode, hangs, meets } from '../world/places/runner/rival/all'
import { meOf } from '../world/places/runner/rival/state'
import { create } from '../world/ride'
import type { State, World } from '../world/types'
import { cheese } from './game'
import { begun, own, rulesOf, tick } from './run'
import type { Kept } from './save'
import './post.css'

// Who comes with an address, and how one gets such an address to somebody.

const code = (hash: string): string => hash.replace(/^#/, '')
const again = (): boolean => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload'

/** He stands at the top of the road beside whoever has sent it, with all he had: everybody who is home stays there. Null where there is nothing in it, or he has it already and has only
 * loaded the page anew. */
export function visits(w: World, level: number, last: Kept | null, hash: string): State | null {
  if (!decode(hash) || (last && again() && meOf(last.s)?.other?.code === code(hash))) return null
  const was = last && own.takeUp(w, last, (from) => begun(w, level, from), (t) => tick(w, t, {}))
  // As in the next playtest: what counts comes along, and he is not in the middle of anything.
  const kept = was && { ...(cheese.keep!(rulesOf(was), was) as object), part: undefined, way: 0, top: undefined }
  const s = create(w, { seed: 2 + 2 * level, ride: 'wheel', at: w.spots['runner.top'], found: was?.found })
  s.game = cheese.begin(s, w, level, kept ?? undefined)
  Object.assign(s, { lit: true, auto: false, saves: was?.saves })
  const { film } = rulesOf(s)
  if (film) film.sent = true
  return meets(s, code(hash), was ? meOf(was)?.best : 0) ? s : null
}

const page = (): string => location.origin + location.pathname + (import.meta.env.DEV ? location.search : '')
/** The oldest way there is to do it, for a browser that allows no other. */
function byHand(text: string): boolean {
  const it = document.createElement('textarea')
  it.value = text
  it.style.cssText = 'position:fixed;opacity:0'
  document.body.append(it)
  it.select()
  const done = document.execCommand('copy')
  it.remove()
  return done
}
type Told = (how: 'copied' | 'shown') => void
/** The ride he has sent already: nobody offers it to him again ("I have sent it already, and it stays for 22 seconds", a stranger, 2026-12-31). */
let done = ''
let told: Told = () => {}
/** One line and the address: into the phone's own sharing where there is one, or else to be pasted. False while there is nothing to send. */
export function send(s: State): boolean {
  const it = hangs(s)
  if (!it) return false
  const text = `${it.words} ${page()}#${it.code}`
  const copies = (): void => {
    const other = (): void => told(byHand(text) ? 'copied' : 'shown')
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => told('copied'), other)
    else other()
  }
  if (hands() === 'fingers' && navigator.share) navigator.share({ text }).then(() => { done = it.code }, (e: Error) => { if (e.name !== 'AbortError') copies() })
  else copies()
  return true
}

/** There while the time hangs there. */
export const Send: FC<{ s: State }> = ({ s }) => {
  const at = useHands(), it = hangs(s), [how, says] = useState<'copied' | 'shown' | null>(null)
  useEffect(() => {
    told = says
    return () => { told = () => {} }
  }, [])
  useEffect(() => {
    if (how !== 'copied') return
    const t = window.setTimeout(() => {
      done = it?.code ?? ''
      says(null)
    }, 1800)
    return () => window.clearTimeout(t)
  }, [how])
  if (!it || (it.code === done && !how)) return null
  // Nothing else was allowed: there it stands, marked, and one copies it oneself. The next key of the game, and it is gone.
  if (how === 'shown') return <label className="cheese-send" data-hands={at}>copy me<input readOnly autoFocus value={`${it.words} ${page()}#${it.code}`} onFocus={(e) => { e.currentTarget.select(); e.currentTarget.scrollLeft = 0 }}
    onKeyDown={(e) => { if (!e.ctrlKey && !e.metaKey) says(null) }} onBlur={() => says(null)} /></label>
  return <button type="button" className="cheese-send" data-how={how ?? ''} data-hands={at} tabIndex={-1} aria-live="polite" onClick={(e) => { e.currentTarget.blur(); send(s) }}>
    {how ? 'copied' : <>{at === 'keys' ? <kbd>L</kbd> : at === 'pad' ? <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="6" width="18" height="12" rx="6" /><path d="M9 10h4v4H9zM11.5 9V8h4v4h-1.5" /></svg>
      : <svg viewBox="0 0 24 24" aria-hidden><path d="M12 15V3.5M7.5 7.5L12 3l4.5 4.5M6 11H4.5v9.5h15V11H18" /></svg>}{it.back ? 'send it back' : 'send it'}</>}
  </button>
}
