import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { borrow, type Loan } from '../view'
import { cutFilm, type Film as Cut } from './cut'
import { make, rest, Stopped, type Made } from './make'
import { play, type Playing } from './play'
import { replay } from './replay'
import type { State } from '../types'
import type { FilmProps } from '.'
import './film.css'

const Photo = lazy(() => import('./Photo'))

type Saving = { u: number } | { made: Made } | { failed: true } | null
const keyOf = (n: number, upright: boolean): string => `${n} ${upright}`

/** Whether this machine hands a file on by a sheet of its own: a phone does, and there one saves from it as well. */
const hands = (made: Made): File | null => {
  const file = new File([made.blob], made.name, { type: made.blob.type })
  return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }) ? file : null
}
export function download(blob: Blob, name: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
/** Whoever takes too long is not let share any more, says the browser: then it is saved. */
export const share = (file: File): void => void navigator.share({ files: [file] }).catch((e: Error) => e.name !== 'AbortError' && download(file, file.name))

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
  const job = useRef(0)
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
      const work = cutFilm(tape, n)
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
  useEffect(() => {
    const it = loan.current
    if (!it || !lent || !film || makes || shoots || broken) return
    stage.current!.prepend(it.canvas)
    const p = (playing.current = play(film, it, upright, () => live.current.sound?.() ?? null, (e) => (console.error(e), setBroken(true))))
    return () => p.stop()
  }, [lent, film, upright, makes, shoots, broken])

  const had = files.current.get(keyOf(n, upright)) ?? null
  useEffect(() => setSaving(had && { made: had }), [had])
  /** Another film, another shape: what was being made is not wanted any more. */
  const other = (change: () => void): void => {
    job.current++
    setSaving(null)
    change()
  }

  const save = useCallback(async () => {
    const it = loan.current
    if (!film || !it || makes) return
    if (had) {
      const file = hands(had)
      return file ? share(file) : download(had.blob, had.name)
    }
    const mine = ++job.current
    setSaving({ u: 0 })
    let told = 0
    try {
      const made = await make(film, it, {
        size: upright ? [1080, 1920] : [1920, 1080], gone: () => job.current !== mine,
        done: (u) => { if (job.current === mine && u - told > 0.01) setSaving({ u: (told = u) }) },
      })
      if (job.current !== mine) return
      files.current.set(keyOf(n, upright), made)
      setSaving({ made })
      if (!hands(made)) download(made.blob, made.name)
    } catch (e) {
      if (e instanceof Stopped || job.current !== mine) return
      console.error(e)
      setSaving({ failed: true })
    }
  }, [film, had, makes, n, upright])

  const acts = { close, save: () => void save(), next: () => other(() => setN(n + 1)), turn: () => other(() => setUpright(!upright)), photo: () => playing.current && other(() => setShoots(playing.current!.now())) }
  const now = useRef({ acts, shoots })
  now.current = { acts, shoots }
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (now.current.shoots) return
      const { acts } = now.current
      const act = { Escape: acts.close, c: acts.close, Enter: acts.save, n: acts.next, u: acts.turn, p: acts.photo }[e.key.length === 1 ? e.key.toLowerCase() : e.key]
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
    <Photo tape={tape} state={shoots} easel={loan.current} upright={upright} turn={acts.turn} close={close} back={photo ? undefined : () => setShoots(null)} />
  </Suspense>, document.body)
  const u = saving && 'u' in saving ? saving.u : null
  const says = u !== null ? `${Math.round(u * 100)} %` : saving && 'failed' in saving ? 'Did not work. Again' : saving && 'made' in saving ? (hands(saving.made) ? 'Share' : 'Saved') : 'Save'
  return createPortal(<div className="film" data-upright={upright} role="dialog" aria-label="The film">
    <div className="film-stage" ref={stage}>
      {!film && !broken && <p className="film-wait" role="status">cutting</p>}
      {broken && <p className="film-wait" role="status">The film tore.</p>}
      {film && !broken && tape.old && <p className="film-hint" role="status">no cameras in there. this was before.</p>}
    </div>
    <div className="film-bar">
      <Do act={acts.save} main hint="Enter" off={!film || broken || u !== null} fill={u}>{says}</Do>
      <Do act={acts.next} hint="N" off={!film || broken}>Another cut</Do>
      <Do act={acts.turn} hint="U" off={broken}><Shape upright={!upright} />{upright ? 'Wide' : 'Upright'}</Do>
      <Do act={acts.photo} hint="P" off={!film || broken}>Photo</Do>
      <Do act={close} hint="Esc">Close</Do>
    </div>
  </div>, document.body)
}

const Shape = ({ upright }: { upright: boolean }) => <svg viewBox="0 0 16 16" aria-hidden="true"><rect {...(upright ? { x: 4, y: 1, width: 8, height: 14 } : { x: 1, y: 4, width: 14, height: 8 })} rx="1.5" /></svg>

/** One thing to do: a button with its key on it, where there are keys. */
export function Do({ act, hint, main = false, off = false, fill = null, on, children }: { act(): void; hint?: string; main?: boolean; off?: boolean; fill?: number | null; on?: boolean; children: ReactNode }) {
  return <button className="film-do" data-main={main} disabled={off} aria-pressed={on} onClick={(e) => { act(); e.currentTarget.blur() }}>
    {fill !== null && <i style={{ width: `${fill * 100}%` }} />}
    <span>{children}</span>{hint && <kbd>{hint}</kbd>}
  </button>
}
