import { createContext, useContext, useLayoutEffect, useRef, useState, type FC, type ReactNode } from 'react'
import type { Look, State, World } from '../types'
import { useEars } from '../../roll/hears'
import { lineOf, linesOf } from './lines'
import { hatPicture, islandPicture, SHOWN } from './pictures'
import { PRESS, type Paused, type Room } from './trashkeys'

// The pause: a window called Trash. In it the island from above, painted as far as it is, the folders where they stand, under each
// one the hats of that place, grey while they are missing. There are no numbers and no list. The window has a scroll bar although
// everything fits; whoever scrolls finds what lies below.

/** Where the window has a folder, and which way its label hangs. The Heap is the bin in the middle. */
const FOLDERS = ['plate', 'trail', 'exit', 'coast', 'flips', 'rally'] as const
const at = (v: number): string => `${(((v + SHOWN) / (2 * SHOWN)) * 100).toFixed(2)}%`

/** The streamer's question from chat stands over the face: so high, in CSS pixels. */
const SAYS = 64
/** Of all that neither the window nor the streamer's face covers, the part in which he can be largest: he is about as wide as three quarters of his height. */
function freeRoom(back: HTMLElement, face: Look['face']): Room | undefined {
  // Where many of them lie on each other he keeps the room beside the first.
  const win = back.querySelector<HTMLElement>('.trash-win')
  const [w, h] = [back.clientWidth, back.clientHeight]
  if (!win || !w || !h) return undefined
  const [left, right, foot] = [win.offsetLeft, win.offsetLeft + win.offsetWidth, win.offsetTop + win.offsetHeight]
  const floor = parseFloat(getComputedStyle(back).getPropertyValue('--floor')) || 0
  let [best, most]: [Room | undefined, number] = [undefined, 0]
  const take = (x0: number, y0: number, x1: number, y1: number): void => {
    if (face && face.x < x1 && face.x + face.w > x0 && face.y < y1 && face.y + face.h > y0) {
      take(x0, y0, x1, Math.min(face.y - SAYS, y1 - 1))
      if (face.x > x0) take(x0, y0, face.x, y1)
      if (face.x + face.w < x1) take(face.x + face.w, y0, x1, y1)
      return
    }
    const size = Math.min((x1 - x0) / 0.8, y1 - y0)
    if (size > most) [best, most] = [{ x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h }, size]
  }
  take(right, 0, w, h)
  take(0, 0, left, h)
  take(0, foot, w, h - floor)
  return best
}

/** His face stands beside a name and not on it. */
function aside(back: HTMLElement): void {
  const me = back.querySelector<HTMLElement>('.trash-isle > .trash-him')
  if (!me) return
  const isle = me.parentElement!.getBoundingClientRect()
  const [x, y] = [isle.left + (parseFloat(me.style.left) / 100) * isle.width, isle.top + (parseFloat(me.style.top) / 100) * isle.height]
  const size = me.offsetWidth
  let to = x
  for (const name of me.parentElement!.querySelectorAll('.trash-item > span')) {
    const { left, right, top, bottom } = name.getBoundingClientRect()
    if (left === right || y - size > bottom || y + size * 0.3 < top || to + size / 2 < left || to - size / 2 > right) continue
    to = to < (left + right) / 2 ? left - size / 2 : right + size / 2
  }
  me.style.setProperty('--aside', `${Math.round(to - x)}px`)
}

/** What stands along the foot of the window instead of its three buttons, for a page that has no desk round it (cheese/). */
export const TrashFoot = createContext<FC<{ p: Paused; s: State; press(key: string): void }> | null>(null)

export const Trash: FC<{ p: Paused; been: readonly string[]; s: State; w: World; look: Look; press(key: string): void }> = ({ p, been, s, w, look, press }) => {
  const ears = useEars(), Foot = useContext(TrashFoot)
  const [picked, pick] = useState<string | null>(null)
  const back = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!back.current) return
    p.room = freeRoom(back.current, look.face)
    aside(back.current)
  })
  const him = s.fall?.him.at ?? s.ride.at
  const down = him[1] > 1200
  const many = Math.max(1, p.windows)
  return <div className="trash-back" ref={back}>
    {Array.from({ length: many - 1 }, (_, i) => <div key={i} className="trash-win trash-ghost" style={{ ['--i' as string]: i }}><Bar /></div>)}
    <section className="trash-win" role="dialog" aria-label="Trash" style={{ ['--i' as string]: many - 1 }}>
      <Bar close={() => press(PRESS.resume)} />
      <div className="trash-scroll">
        <div className="trash-map" onPointerDown={() => pick(null)}><div className="trash-isle" style={{ backgroundImage: `url(${islandPicture(w, look.finish, !!Foot)})` }}>
          {FOLDERS.map((id) => {
            const place = w.map.places.find((q) => q.id === id)
            if (!place) return null
            const open = been.includes(id)
            return <button key={id} type="button" className="trash-item" data-place={id} data-picked={picked === id || undefined} data-open={open || undefined} tabIndex={-1}
              style={{ left: at(place.x), top: at(place.z) }} onPointerDown={(e) => { e.stopPropagation(); pick(id) }} onDoubleClick={() => open && press(PRESS.go + id)}>
              <Folder />
              <span>{halves(place.file)}</span>
              <Hats w={w} s={s} place={id} />
              <Rind w={w} s={s} place={id} />
            </button>
          })}
          <div className="trash-item trash-bin" style={{ left: '50%', top: '49%' }}><Hats w={w} s={s} place="heap" /></div>
          <Hats w={w} s={s} place="ring" loose />
          {!down && <i className="trash-him" style={{ left: at(him[0]), top: at(him[2]) }}><Face /></i>}
        </div></div>
        <div className="trash-under">
          <Wires />
          <div className="trash-item" style={{ left: '24%', top: '20%' }}><Folder /><span>New Folder</span><Hats w={w} s={s} place="under" /></div>
          {down && <i className="trash-him" style={{ left: '52%', top: '50%' }}><Face /></i>}
        </div>
      </div>
      {Foot ? <Foot p={p} s={s} press={press} /> : <footer>
        <button type="button" className="trash-go" tabIndex={-1} onClick={() => press(PRESS.resume)}>Resume</button>
        <button type="button" tabIndex={-1} onClick={() => press(PRESS.sound)}>Sound <em>{ears ? 'on' : 'off'}</em></button>
        <button type="button" tabIndex={-1} onClick={() => press(PRESS.empty)}>{p.sure ? 'Are you sure?' : 'Empty Trash'}</button>
      </footer>}
    </section>
  </div>
}

/** A long name comes in two lines where it is narrow: before the brackets, or before what somebody wrote in capitals. */
function halves(file: string): ReactNode {
  const two = /^(.*[a-z]) (\(.*|[A-Z]{2}.*)$/.exec(file)
  return two ? <><b>{two[1]}</b> <b>{two[2]}</b></> : <b>{file}</b>
}

const Bar: FC<{ close?(): void }> = ({ close }) => <header><b>Trash</b>
  <button type="button" aria-label="Close" tabIndex={-1} onClick={close}><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button></header>

const Hats: FC<{ w: World; s: State; place: string; loose?: boolean }> = ({ w, s, place, loose }) => {
  const mine = [...new Set(w.hats.filter((h) => h.place === place).map((h) => h.hat))]
  if (!mine.length) return null
  if (loose) return <>{w.hats.filter((h) => h.place === place).map((h) => <i key={h.hat} className="trash-hat trash-lone" data-found={s.found.includes(h.hat) || undefined}
    data-hat={h.hat} style={{ left: at(h.at[0]), top: at(h.at[2]) }}><img src={hatPicture(h.hat)} alt="" /></i>)}</>
  return <div className="trash-hats">{mine.map((h) => <i key={h} className="trash-hat" data-found={s.found.includes(h) || undefined} data-hat={h}><img src={hatPicture(h)} alt="" /></i>)}</div>
}

/** The strip of rind of a line (isle/lines): as many bites of it are red as he ever had bars, once he has tried; whole, it has its light on. */
const Rind: FC<{ w: World; s: State; place: string }> = ({ w, s, place }) => {
  const def = linesOf(w).find((l) => l.id === place), me = lineOf(s, place)
  if (!def || !me?.tries) return null
  const n = def.pieces.length, each = 44 / n
  return <svg className="trash-rind" data-done={me.done > 0 || undefined} data-line={place} viewBox="0 0 58 14" aria-hidden>
    {def.pieces.map((_, i) => <path key={i} d={`M${2 + i * each} ${8 + Math.sin(i * 1.3)}q${each / 2} ${i % 2 ? 2 : -2} ${each} 0`} stroke={i < me.most ? '#d8302a' : '#cdbfae'} strokeWidth="5" fill="none" />)}
    <circle cx="50" cy="7" r="4.6" fill={me.done ? '#ffd34d' : '#cdbfae'} stroke="#302035" strokeWidth="1.8" /></svg>
}

const Folder = () => <svg className="trash-folder" viewBox="0 0 48 40" aria-hidden>
  <path d="M3 8q0-4 4-4h11l5 5h18q4 0 4 4v20q0 4-4 4H7q-4 0-4-4z" fill="#ff9a1e" stroke="#302035" strokeWidth="3" />
  <path d="M3 16h42v17q0 4-4 4H7q-4 0-4-4z" fill="#ffc93a" stroke="#302035" strokeWidth="3" /></svg>
/** He, from in front: ears, his helmet, a nose. */
const Face = () => <svg viewBox="0 0 40 40" aria-hidden>
  <g stroke="#302035" strokeWidth="2.4"><circle cx="8" cy="20" r="6" fill="#ab522e" /><circle cx="32" cy="20" r="6" fill="#ab522e" /><circle cx="20" cy="24" r="12.5" fill="#ab522e" />
    <path d="M5.5 19Q7 5 20 5t14.5 14q0 2-2 2h-25q-2 0-2-2z" fill="#ffc317" /></g>
  <g fill="#302035"><circle cx="15" cy="26" r="2.1" /><circle cx="25" cy="26" r="2.1" /></g><ellipse cx="20" cy="31" rx="3" ry="2.2" fill="#ff8984" stroke="#302035" strokeWidth="1.6" /></svg>

/** What lies below, as somebody might have drawn it from memory: a street, a yard, stepping stones, a square. */
const Wires = () => <svg className="trash-wires" viewBox="0 0 300 120" aria-hidden><g fill="none" stroke="#39ff88" strokeWidth="1">
  {[[196, 8, 48, 34], [214, 42, 12, 26], [176, 68, 58, 40], [154, 82, 12, 12], [136, 80, 12, 12], [118, 78, 12, 12], [88, 80, 22, 5], [58, 80, 20, 5], [36, 74, 18, 18]].map(([x, y, a, b]) =>
    <rect key={x} x={x} y={y} width={a} height={b} />)}
  {[204, 212, 220, 228, 236].map((x) => <path key={x} d={`M${x} 8v34M${x - 20} 68v40`} opacity="0.5" />)}{[16, 24, 32].map((y) => <path key={y} d={`M196 ${y}h48M176 ${y + 62}h58`} opacity="0.5" />)}</g></svg>
