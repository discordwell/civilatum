import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { borrow, type Loan } from '../view'
import { whereOf } from './card'
import { cutFilm, type Film as Cut } from './cut'
import { make, rest, Stopped, type Made } from './make'
import { play, watched, type Playing, type Watched } from './play'
import { replay } from './replay'
import { download, sends, share } from './send'
import type { State } from '../types'
import type { FilmProps } from '.'
import './film.css'

const Photo = lazy(() => import('./Photo'))

type Saving = { u: number } | { made: Made } | { failed: true } | null
/** What he has pressed: the phone's own sheet, or the disk. */
type Wants = 'send' | 'save'
const keyOf = (n: number, upright: boolean): string => `${n} ${upright}`

/** So long it says that it has gone out. */
const SAYS = 2600
/** On a phone: as much as one sees there and in whatever it is sent with, every second picture, and as good as the painter can. About as much work as the game itself, so that it is made as he watches it.
 * And for a desk all there is. */
const PHONE = { long: 1280, short: 720, each: 2 } as const, DESK = { long: 1920, short: 1080, each: 1 } as const

/** The film of what he remembers, over everything. */
export default function Film({ tape, close, sound, photo = false }: FilmProps) {
  const stage = useRef<HTMLDivElement>(null)
  const loan = useRef<Loan | null>(null)
  const [lent, setLent] = useState(false)
  const [film, setFilm] = useState<Cut | null>(null)
  const [n, setN] = useState(0)
  const [upright, setUpright] = useState(() => innerHeight > innerWidth * 1.15)
  const [saving, setSaving] = useState<Saving>(null)
  /** What the photograph is of: the picture he has pressed it in, or, asked for at once, this very moment. */
  const [shoots, setShoots] = useState<State | null>(() => (photo ? replay(tape, tape.to).s : null))
  const playing = useRef<Playing | null>(null)
  const [broken, setBroken] = useState(false)
  /** The files that are there already, and what is being made. */
  const files = useRef(new Map<string, Made>())
  const job = useRef(0), torn = useRef(new Set<string>()), making = useRef<Watched | null>(null)
  const [phone] = useState(() => sends('video/mp4'))
  /** What he has pressed before it was there; and what has become of that: it is there, and by now it was too long ago; or it has gone out. */
  const [wants, setWants] = useState<Wants | null>(null), wanted = useRef(wants), [how, setHow] = useState<'late' | 'sent' | null>(null)
  const want = (what: Wants | null): void => { setWants((wanted.current = what)); if (what) setHow(null) }
  const live = useRef({ sound })
  live.current = { sound }

  // The world's own canvas, from the view under this one; what it still has to do before its first picture is done here.
  useEffect(() => {
    let gone = false
    const mine = (loan.current = borrow(tape.w))
    const lost = (): void => setBroken(true)
    mine.canvas.addEventListener('webglcontextlost', lost)
    const warm = async (): Promise<void> => {
      for (let until = performance.now() + 10; mine.warming && !gone && !mine.warming.next().done;) if (performance.now() > until) await rest(), (until = performance.now() + 10)
      if (!gone) setLent(true)
    }
    void warm()
    return () => {
      gone = true
      job.current++
      mine.canvas.removeEventListener('webglcontextlost', lost)
      loan.current = null
      mine.back()
    }
  }, [tape])

  // Which cut it is: worked out beside whatever is on the screen.
  useEffect(() => {
    let gone = false
    setFilm(null)
    void (async () => {
      // Of two things he may have meant one and the other, in turn.
    const work = tape.also ? cutFilm(n % 2 ? tape.also : tape, n >> 1) : cutFilm(tape, n)
      try {
        for (let until = performance.now() + 9; !gone;) {
          const x = work.next()
          if (x.done) return setFilm(x.value)
          if (performance.now() > until) await rest(), (until = performance.now() + 9)
        }
      } catch (e) {
        console.error(e)
        if (!gone) setBroken(true)
      }
    })()
    return () => { gone = true }
  }, [tape, n])

  const makes = saving !== null && 'u' in saving
  const key = keyOf(n, upright), had = files.current.get(key) ?? null
  /** He watches it being made, if that has not gone wrong once. A browser forgets a tap after a few seconds, and the sheet opens for nobody who has pressed longer ago than that: so it has to be there before he presses. */
  const first = phone && !!film && lent && !shoots && !broken && !had && !torn.current.has(key)
  useEffect(() => {
    const it = loan.current
    if (!it || !lent || !film || makes || first || shoots || broken) return
    stage.current!.prepend(it.canvas)
    const p = (playing.current = play(film, it, upright, () => live.current.sound?.() ?? null, (e) => (console.error(e), setBroken(true))))
    return () => p.stop()
  }, [lent, film, upright, makes, first, shoots, broken])

  useEffect(() => setSaving(had && { made: had }), [had])
  /** Another film, another shape: what was being made is not wanted any more. */
  const other = (change: () => void): void => {
    job.current++
    want(null)
    setHow(null)
    setSaving(null)
    change()
  }

  /** On its way out of here. */
  const goes = useCallback(async (made: Made, what: Wants, fresh: boolean): Promise<void> => {
    if (what === 'save') return download(made.blob, made.name)
    const did = await share(new File([made.blob], made.name, { type: made.blob.type }), film ? `${film.card.line} https://${whereOf(tape.game)}/` : '', fresh)
    setHow(did === 'late' || did === 'sent' ? did : null)
  }, [film, tape])
  const run = useCallback(async (looksOn: boolean): Promise<void> => {
    const it = loan.current
    if (!film || !it) return
    const mine = ++job.current, { long, short, each } = phone ? PHONE : DESK, heard = live.current.sound
    const show = looksOn ? watched(film, () => live.current.sound?.() ?? null) : null
    if (show) {
      playing.current = making.current = show
      stage.current!.prepend(it.canvas)
    }
    setSaving({ u: 0 })
    let told = 0
    try {
      const made = await make(film, it, {
        size: upright ? [short, long] : [long, short], each, gone: () => job.current !== mine, ...(show && { shown: show.shown, slack: show.slack, hears: heard?.() }),
        done: (u) => { if (job.current === mine && u - told > 0.01) setSaving({ u: (told = u) }) },
      })
      if (job.current !== mine) return
      files.current.set(keyOf(n, upright), made)
      setSaving({ made })
      const what = wanted.current
      want(null)
      if (what) void goes(made, what, false)
    } catch (e) {
      if (e instanceof Stopped || job.current !== mine) return
      console.error(e)
      // He has not asked for it, and need not know: he sees it as ever. When he asks it is tried again.
      torn.current.add(keyOf(n, upright))
      setSaving(wanted.current ? { failed: true } : null)
      want(null)
    } finally {
      show?.stop()
      if (making.current === show) making.current = null
    }
  }, [film, n, upright, phone, goes])
  useEffect(() => {
    if (first) void run(true)
  }, [first, key, run])
  useEffect(() => {
    if (how !== 'sent') return
    const id = setTimeout(setHow, SAYS, null)
    return () => clearTimeout(id)
  }, [how])
  const asks = (what: Wants): void => {
    if (!film) return
    if (had) return void goes(had, what, true)
    want(what)
    if (makes) making.current?.hurry()
    else void run(false)
  }

  const acts = { close, main: () => asks(phone ? 'send' : 'save'), save: () => asks('save'), next: () => other(() => { setFilm(null); setN(n + 1) }), turn: () => other(() => setUpright(!upright)), photo: () => playing.current && other(() => setShoots(playing.current!.now())) }
  const now = useRef({ acts, shoots })
  now.current = { acts, shoots }
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (now.current.shoots) return
      const { acts } = now.current
      const act = { Escape: acts.close, c: acts.close, Enter: acts.main, n: acts.next, u: acts.turn, p: acts.photo }[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      // Everything stays here: the game under it hears nothing.
      e.stopPropagation()
      if (!act || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      act()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])

  // On top of whatever holds the game: a desk, a window on it, a page.
  if (shoots && lent && loan.current) return createPortal(<Suspense fallback={<div className="film" />}>
    <Photo tape={tape} state={shoots} easel={loan.current} upright={upright} line={film?.card.line} turn={acts.turn} close={close} back={photo ? undefined : () => setShoots(null)} />
  </Suspense>, document.body)
  const u = saving && 'u' in saving ? saving.u : null, off = !film || broken
  /** On the button he has pressed stands how far it is; the first one fills in any case. */
  const says = (what: Wants, done: string, else_: string): string => (u !== null && wants === what ? `${Math.round(u * 100)} %` : saving && 'failed' in saving && (what === 'send') === phone ? 'Did not work. Again' : had ? done : else_)
  return createPortal(<div className="film" data-upright={upright} data-phone={phone || undefined} role="dialog" aria-label="The film">
    <div className="film-stage" ref={stage}>
      {(!film || (first && !u)) && !broken && <p className="film-wait" role="status">cutting</p>}
      {broken && <p className="film-wait" role="status">The film tore.</p>}
      {film && !broken && tape.old && <p className="film-hint" role="status">no cameras in there. this was before.</p>}
    </div>
    <div className="film-bar">
      {phone && <Do act={acts.main} main off={off} fill={u} calls={how === 'late' && !!had}><Up />{says('send', how === 'late' ? 'Ready. Send' : how === 'sent' ? 'Sent' : 'Send', 'Send')}</Do>}
      <Do act={acts.save} main={!phone} hint="Enter" off={off || (!phone && u !== null)} fill={phone ? null : u}>{says('save', phone ? 'Save' : 'Saved', 'Save')}</Do>
      <Do act={acts.next} hint="N" off={off}>Another cut</Do>
      <Do act={acts.turn} hint="U" off={broken}><Shape upright={!upright} />{upright ? 'Wide' : 'Upright'}</Do>
      <Do act={acts.photo} hint="P" off={off}>Photo</Do>
      <Do act={close} hint="Esc">Close</Do>
    </div>
  </div>, document.body)
}

/** Out of the box, as phones draw it. */
export const Up = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10.5V1.5M4.8 4.5L8 1.5l3.2 3M4 7H2.2v7.5h11.6V7H12" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
const Shape = ({ upright }: { upright: boolean }) => <svg viewBox="0 0 16 16" aria-hidden="true"><rect {...(upright ? { x: 4, y: 1, width: 8, height: 14 } : { x: 1, y: 4, width: 14, height: 8 })} rx="1.5" /></svg>

/** One thing to do: a button with its key on it, where there are keys. */
export function Do({ act, hint, main = false, off = false, fill = null, on, calls, children }: { act(): void; hint?: string; main?: boolean; off?: boolean; fill?: number | null; on?: boolean; /** It is ready, and waits for him. */ calls?: boolean; children: ReactNode }) {
  return <button className="film-do" data-main={main} data-calls={calls || undefined} disabled={off} aria-pressed={on} onClick={(e) => { act(); e.currentTarget.blur() }}>
    {fill !== null && <i style={{ width: `${fill * 100}%` }} />}
    <span>{children}</span>{hint && <kbd>{hint}</kbd>}
  </button>
}
