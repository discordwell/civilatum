import { useContext, useLayoutEffect, useRef, useState, type FC, type ReactNode } from 'react'
import type { GiftKind, Look, State, World } from '../types'
import { useEars } from '../../roll/hears'
import { useHands } from '../hands'
import { lineOf, linesOf } from './lines'
import { aparts } from './aparts'
import { giftPicture, hatPicture, islandPicture, paintOn, REACH, SHOWN } from './pictures'
import { storyOf } from './story'
import { inUse, sentence } from './story/words'
import { Bar } from './TrashBar'
import { TrashFoot } from './trashfoot'
import { PRESS, type Paused, type Room } from './trashkeys'

// The pause: a window called Trash. In it the island from above, painted as far as it is, the folders where they stand, under each
// one the hats of that place, grey while they are missing; a click, and it is on top of the others. There are no numbers and no list. The window has a scroll bar although
// everything fits; whoever scrolls finds what lies below.

/** Where the window has a folder, and which way its label hangs. The Heap is the bin in the middle. */
const FOLDERS = ['plate', 'trail', 'exit', 'coast', 'flips', 'rally'] as const
const at = (v: number): string => `${(((v + SHOWN) / (2 * SHOWN)) * 100).toFixed(2)}%`

/** Lower than this it is a tile (trash.css). */
const TILE = 330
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

/** His face stands beside a name and not on it, on whichever side of it is nearest: pushed past the whole of a long one, on a phone, he had stood on the mountain and was in the west (a stranger, 2026-12-31). */
function aside(me: HTMLElement): void {
  const isle = me.parentElement!.getBoundingClientRect(), size = me.offsetWidth
  const tags = [...me.parentElement!.querySelectorAll('.trash-item > span, .trash-item > .trash-hats')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0)
  // Seven tenths of its height are over the place where he is (trash.css).
  const [[x, y]] = aparts([{ x: isle.left + (parseFloat(me.style.left) / 100) * isle.width, y: isle.top + (parseFloat(me.style.top) / 100) * isle.height - size * 0.2, half: size * 0.45 }], tags) as [[number, number]]
  me.style.setProperty('--aside', `${Math.round(x)}px`)
  me.style.setProperty('--over', `${Math.round(y)}px`)
}

/** Each gift, and each hat that belongs to no folder, lies where he finds it, or as near to that as there is room: on no name, no hat, no folder, not on him and not on another. */
function besides(back: HTMLElement): void {
  const isle = back.querySelector<HTMLElement>('.trash-isle')
  if (!isle) return
  const mine = [...isle.querySelectorAll<HTMLElement>('.trash-lone, .trash-gift')]
  if (!mine.length) return
  const all = isle.getBoundingClientRect()
  const taken = [...isle.querySelectorAll<HTMLElement>('.trash-item > span, .trash-hat:not(.trash-lone), .trash-folder, .trash-him')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0)
  // Its picture does not fill its corners.
  const by = aparts(mine.map((e) => ({ x: all.left + (parseFloat(e.style.left) / 100) * all.width, y: all.top + (parseFloat(e.style.top) / 100) * all.height, half: e.offsetWidth * 0.42 })), taken)
  mine.forEach((e, i) => { [e.style.marginLeft, e.style.marginTop] = by[i]!.map((v) => `${Math.round(v)}px`) as [string, string] })
}

const giftOf = (id: string): GiftKind => id.split('-')[1] as GiftKind
const giftsIn = (w: World, s: State): GiftKind[] => w.actors.filter((a) => s.gifts?.known?.includes(a.id)).map(({ id }) => giftOf(id))
/** The window's pictures. While one plays they are painted ahead of time: whenever the browser has nothing else to do, and a little now and then where it always has. And `open` as one looks: the
 * island is there with the window, and nobody minds that he breathes less smoothly meanwhile. */
export function usePainted(w: World, s: State, look: Look, open: boolean): void {
  const [, more] = useState(0), now = useRef({ s, look })
  now.current = { s, look }
  useLayoutEffect(() => {
    let id = 0
    const paint = (ms: number): boolean => { const end = performance.now() + ms; return paintOn(w, giftsIn(w, now.current.s), now.current.look.finish, () => performance.now() > end) }
    if (open) {
      const go = (ms: number): void => { const done = paint(ms); more((n) => n + 1); id = done ? 0 : requestAnimationFrame(() => go(30)) }
      go(150)
      return () => cancelAnimationFrame(id)
    }
    const idle = typeof requestIdleCallback === 'function'
    const go = (left: number): void => { if (!paint(Math.max(3, left))) next() }
    const next = (): void => { id = idle ? requestIdleCallback((t) => go(t.timeRemaining() - 1), { timeout: 80 }) : window.setTimeout(go, 80, 0) }
    next()
    return () => { if (idle) cancelIdleCallback(id); else clearTimeout(id) }
  }, [w, open])
}

export const Trash: FC<{ p: Paused; been: readonly string[]; s: State; w: World; look: Look; press(key: string): void }> = ({ p, been, s, w, look, press }) => {
  const ears = useEars(), Foot = useContext(TrashFoot)
  usePainted(w, s, look, true)
  const [picked, pick] = useState<string | null>(null)
  /** The first tap picks a folder and says what the next one does, whenever that comes: nobody on a phone has a double click (a stranger tapped twice and nothing happened, 2026-12-31). */
  const goes = (id: string): void => (picked === id ? press(PRESS.go + id) : pick(id))
  /** Under a thumb a tag is one thing, until it is picked: then it is large enough for each of its hats to be one. */
  const thumbs = useHands() === 'fingers', wears = (id: string): typeof press | null => (!thumbs || picked === id ? press : null)
  const back = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!back.current) return
    const room = freeRoom(back.current, look.face)
    p.room = room && { ...room, bare: !!Foot, tile: back.current.clientHeight < TILE }
    const him = back.current.querySelector<HTMLElement>('.trash-isle > .trash-him')
    if (him) aside(him)
    besides(back.current)
  })
  const him = s.fall?.him.at ?? s.ride.at
  const down = him[1] > 1200
  const many = Math.max(1, p.windows), isle = islandPicture(w, look.finish)
  // What stands in the window over the mountain, as it is now (isle/story).
  const story = storyOf(s), says = story?.on ? sentence(inUse(w, s), story.order, s.found).replace(/"[^"]*"/g, (name) => name.replaceAll(' ', '\u00a0')) : null
  return <div className="trash-back" ref={back}>
    {Array.from({ length: many - 1 }, (_, i) => <div key={i} className="trash-win trash-ghost" style={{ ['--i' as string]: i }}><Bar /></div>)}
    <section className="trash-win" role="dialog" aria-label="Trash" style={{ ['--i' as string]: many - 1 }}>
      <Bar says={says} close={() => press(PRESS.resume)} />
      <div className="trash-scroll">
        <div className="trash-map" onPointerDown={() => pick(null)}><div className="trash-isle">
          {isle && <Paper of={isle} />}
          {FOLDERS.map((id) => {
            const place = w.map.places.find((q) => q.id === id)
            if (!place) return null
            const open = been.includes(id)
            return <button key={id} type="button" className="trash-item" data-place={id} data-picked={picked === id || undefined} data-open={open || undefined} tabIndex={-1}
              style={{ left: at(place.x), top: at(place.z) }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goes(id)}>
              <Folder />
              {picked === id && GO}
              <span>{halves(place.file)}</span>
              <Hats w={w} s={s} place={id} press={wears(id)} />
              <Rind w={w} s={s} place={id} />
            </button>
          })}
          <button type="button" className="trash-item trash-bin" aria-label="Trash" data-picked={picked === 'heap' || undefined} data-open tabIndex={-1} style={{ left: '50%', top: '49%' }}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => goes('heap')}><Hats w={w} s={s} place="heap" press={wears('heap')} />{picked === 'heap' && GO}</button>
          <Hats w={w} s={s} place="ring" loose press={press} />
          <Gifts w={w} s={s} />
          <Ink s={s} />
          {!down && <i className="trash-him" style={{ left: at(him[0]), top: at(him[2]) }}><Face /></i>}
        </div></div>
        <div className="trash-under">
          <Wires />
          <div className="trash-item" style={{ left: '24%', top: '20%' }}><Folder /><span>New Folder</span><Hats w={w} s={s} place="under" press={press} /></div>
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

/** What the next tap does. Where he has never been one can go as well: only what is there the folder keeps to itself. */
const GO = <em>go there</em>

/** A long name comes in two lines where it is narrow: before the brackets, or before what somebody wrote in capitals. */
function halves(file: string): ReactNode {
  const two = /^(.*[a-z]) (\(.*|[A-Z]{2}.*)$/.exec(file)
  return two ? <><b>{two[1]}</b> <b>{two[2]}</b></> : <b>{file}</b>
}

/** It hangs out of the island's square on each side, over the sea of the window. */
const OUT = (REACH / SHOWN - 1) * 50
/** The island, on a canvas of this window's own. */
const Paper: FC<{ of: HTMLCanvasElement }> = ({ of }) => {
  const own = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => own.current!.getContext('2d')!.drawImage(of, 0, 0), [of])
  return <canvas className="trash-paper" style={{ left: `${-OUT}%`, top: `${-OUT}%`, width: `${100 + 2 * OUT}%` }} ref={own} width={of.width} height={of.height} aria-hidden />
}
/** Its place is there before it is painted. */
const Pic: FC<{ src: string | null }> = ({ src }) => <img src={src ?? 'data:,'} alt="" style={src ? undefined : { visibility: 'hidden' }} />
/** Those he has are there to be clicked: that one is on top then. */
const Hats: FC<{ w: World; s: State; place: string; loose?: boolean; /** Null: there is nothing to press here now. */ press: ((key: string) => void) | null }> = ({ w, s, place, loose, press }) => {
  const mine = w.hats.filter((h, i) => h.place === place && !h.also && w.hats.findIndex((o) => o.place === place && o.hat === h.hat) === i)
  if (!mine.length) return null
  const all = mine.map(({ hat, at: [x, , z] }) => <i key={hat} className={loose ? 'trash-hat trash-lone' : 'trash-hat'} data-hat={hat} data-found={s.found.includes(hat) || undefined}
    data-top={s.hats.at(-1) === hat || undefined} style={loose ? { left: at(x), top: at(z) } : undefined}
    // It answers as the finger comes down, and the folder it hangs on hears nothing of it.
    {...(press && s.hats.includes(hat) && { 'data-press': true, onPointerDown: (e) => { e.stopPropagation(); press(PRESS.wear + hat) }, onClick: (e) => e.stopPropagation() })}><Pic src={hatPicture(hat)} /></i>)
  return loose ? <>{all}</> : <div className="trash-hats">{all}</div>
}

/** What he has had in the gap of his cheese, where each lies; pale while it is not there. */
const Gifts: FC<{ w: World; s: State }> = ({ w, s }) => <>{w.actors.filter((a) => s.gifts?.known?.includes(a.id)).map(({ id, at: [x, , z] }) =>
  <i key={id} className="trash-gift" data-away={(s.gifts?.away[id] ?? 0) > s.tick || undefined} style={{ left: at(x), top: at(z) }}><Pic src={giftPicture(giftOf(id))} /></i>)}</>

/** The line of his marker: what he has drawn on the island one sees from here, over the hats that are missing, and so thin that a face in a meadow is one. */
const Ink: FC<{ s: State }> = ({ s }) => {
  const d = (s.gifts?.ink ?? []).map(([, ...p]) => {
    const out: string[] = []
    for (let i = 0; i + 2 < p.length; i += 3) out.push(`${p[i]!.toFixed(1)} ${p[i + 2]!.toFixed(1)}`)
    return out.length > 1 ? `M${out.join('L')}` : ''
  }).join('')
  return d ? <svg className="trash-ink" viewBox={`${-SHOWN} ${-SHOWN} ${2 * SHOWN} ${2 * SHOWN}`} aria-hidden><path d={d} /><path d={d} /></svg> : null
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
