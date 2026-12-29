import { useState, type FC } from 'react'
import type { Look, State, World } from '../types'
import { useEars } from '../../roll/sound'
import { hatPicture, islandPicture, SHOWN } from './pictures'
import { PRESS, type Paused } from './trashkeys'

// The pause: a window called Trash. In it the island from above, painted as far as it is, the folders where they stand, under each
// one the hats of that place, grey while they are missing. There are no numbers and no list. The window has a scroll bar although
// everything fits; whoever scrolls finds what lies below.

/** Where the window has a folder, and which way its label hangs. The Heap is the bin in the middle. */
const FOLDERS = ['plate', 'trail', 'exit', 'coast', 'flips', 'rally'] as const
const at = (v: number): string => `${(((v + SHOWN) / (2 * SHOWN)) * 100).toFixed(2)}%`

export const Trash: FC<{ p: Paused; been: readonly string[]; s: State; w: World; look: Look; press(key: string): void }> = ({ p, been, s, w, look, press }) => {
  const ears = useEars()
  const [picked, pick] = useState<string | null>(null)
  const him = s.fall?.him.at ?? s.ride.at
  const down = him[1] > 1200
  const many = Math.max(1, p.windows)
  return <div className="trash-back">
    {Array.from({ length: many - 1 }, (_, i) => <div key={i} className="trash-win trash-ghost" style={{ ['--i' as string]: i }}><Bar /></div>)}
    <section className="trash-win" role="dialog" aria-label="Trash" style={{ ['--i' as string]: many - 1 }}>
      <Bar close={() => press(PRESS.resume)} />
      <div className="trash-scroll">
        <div className="trash-map" onPointerDown={() => pick(null)}><div className="trash-isle" style={{ backgroundImage: `url(${islandPicture(w, look.finish)})` }}>
          {FOLDERS.map((id) => {
            const place = w.map.places.find((q) => q.id === id)
            if (!place) return null
            const open = been.includes(id)
            return <button key={id} type="button" className="trash-item" data-place={id} data-picked={picked === id || undefined} data-open={open || undefined} tabIndex={-1}
              style={{ left: at(place.x), top: at(place.z) }} onPointerDown={(e) => { e.stopPropagation(); pick(id) }} onDoubleClick={() => open && press(PRESS.go + id)}>
              <Folder />
              <span>{place.file}</span>
              <Hats w={w} s={s} place={id} />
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
      <footer>
        <button type="button" className="trash-go" tabIndex={-1} onClick={() => press(PRESS.resume)}>Resume</button>
        <button type="button" tabIndex={-1} onClick={() => press(PRESS.sound)}>Sound <em>{ears ? 'on' : 'off'}</em></button>
        <button type="button" tabIndex={-1} onClick={() => press(PRESS.empty)}>{p.sure ? 'Are you sure?' : 'Empty Trash'}</button>
      </footer>
    </section>
  </div>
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
