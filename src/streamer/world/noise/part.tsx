// ?game=streamer&only=world-noise: how the island sounds, for ears that have five minutes. On top what one hears now, as a
// picture; under it twelve chapters in a row, Space plays them, G and N say what one thinks of each. Below that one drives
// oneself, every sound with a name has a button, and everything is measured beside the desk's other games.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Out } from '../../../ui/audio/synth'
import { audioLevels, gameOut, hushMusic, installAudio, setMuted, useMuted } from '../../ui/audio/engine'
import type { State } from '../types'
import { LoudTable } from './board/LoudTable'
import { Names } from './board/Names'
import { Self, SELF, wishOf, type SelfState } from './board/Self'
import { ears } from './ear'
import { heard, hears, paint } from './picture'
import { act } from './scenes'
import { EMPTY, happens, newStage, tick, topple } from './stage'
import { TOUR } from './tour'
import './part.css'

const TICK = 1 / 60
const KEEP = 'streamer/world-noise'
type Verdict = { good?: boolean; note?: string }
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
const ALL = TOUR.reduce((n, c) => n + c.sec, 0)
/** What his mouth says, as it stands beside it. */
const SAYS: Record<string, string> = { quack: 'quack', yoohoo: 'yoo-hoo!', moo: 'moo', bark: 'woof woof', coo: 'coo', gull: 'kyow', ooh: 'ooooh', cheer: 'yeah!', boing: 'BOING', bang: 'BANG', tonk: 'TONK', plop: 'plop', bite: 'NOM', hiss: 'tsss', beep: 'BEEP' }

function read(): Record<string, Verdict> {
  try {
    return JSON.parse(localStorage.getItem(KEEP) ?? '{}') as Record<string, Verdict>
  } catch {
    return {}
  }
}

export default function NoisePart() {
  const muted = useMuted()
  /** The chapter that is open, whether it runs, and whether the next one follows. */
  const [now, setNow] = useState(0)
  const [plays, setPlays] = useState<'tour' | 'self' | null>(null)
  const [said, setSaid] = useState<Record<string, Verdict>>(read)
  const [tells, setTells] = useState('')
  const [wish, setWish] = useState<SelfState>(SELF)
  const [copied, setCopied] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const loop = useRef({ now, plays, wish })
  loop.current = { now, plays, wish }
  const run = useRef<{ s: State; id: string; sec: number; way: number; after: number }>({ s: newStage('wheel'), id: '', sec: 0, way: 0, after: 0 })
  const keys = useRef(new Set<string>())
  const h = useRef(heard())
  const [ear] = useState(() => ears())

  const open = useCallback((i: number, go = true) => {
    run.current.id = ''
    setNow(Math.max(0, Math.min(TOUR.length - 1, i)))
    setPlays(go ? 'tour' : null)
  }, [])

  useEffect(() => {
    installAudio()
    hushMusic(true)
    return () => (hushMusic(false), ear.close())
  }, [ear])
  useEffect(() => {
    try {
      localStorage.setItem(KEEP, JSON.stringify(said))
    } catch {
      // Then it holds until the page is left.
    }
  }, [said])

  useEffect(() => {
    let id = 0
    let last = performance.now()
    let owed = 0
    const frame = (time: number) => {
      id = requestAnimationFrame(frame)
      const out: Out | null = gameOut()
      const { now, plays, wish } = loop.current
      const r = run.current
      owed = Math.min(0.1, owed + (time - last) / 1000)
      last = time
      const c = TOUR[now]
      const want = plays === 'tour' ? c.id : `self ${wish.ride}`
      if (plays && r.id !== want) Object.assign(r, { s: newStage(plays === 'tour' ? c.ride : wish.ride), id: want, sec: 0, way: 0, after: 0 })
      const { s } = r
      // It waits for the first click that opens the loudspeakers, so that nothing is missed.
      if (!plays || !out) {
        ear.listen(s, EMPTY, null)
        owed = 0
      } else {
        let look = {}
        while (owed >= TICK) {
          owed -= TICK
          if (plays === 'tour') {
            const told = r.sec < c.sec ? act(s, c.script, r.sec, c.look) : null
            if (!told) {
              // A breath between two chapters.
              if ((r.after += TICK) > 0.9) {
                if (now + 1 < TOUR.length) open(now + 1)
                else setPlays(null)
                r.after = -9
              }
              look = { ...c.look, band: 'none' }
              tick(s, { v: 0, lean: 0, floor: s.ride.floor })
            } else {
              look = told
              setTells(told.tells ?? '')
            }
          } else {
            const w = wishOf(wish, keys.current, s)
            tick(s, w)
            look = w.look
          }
          r.sec += TICK
          r.way += s.ride.v * TICK
          ear.listen(s, EMPTY, out, look)
        }
        const l = audioLevels()
        hears(h.current, 20 * Math.log10(Math.max(l.l, l.r) * 0.4 + 1e-5))
      }
      if (canvas.current) {
        const m = s.moments.at(-1)
        const word = m && s.tick - m.tick < 40 ? (m.kind === 'say' ? (m.what ?? '').split(':')[1]?.trim() : SAYS[m.what ?? ''] ?? SAYS[m.kind]) ?? '' : ''
        paint(canvas.current, s, r.way, h.current, word)
      }
      bar.current?.style.setProperty('--at', String(plays === 'tour' ? Math.min(1, r.sec / c.sec) : 0))
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [ear, open])

  const judge = useCallback((good: boolean) => setSaid((v) => ({ ...v, [TOUR[loop.current.now].id]: { ...v[TOUR[loop.current.now].id], good } })), [])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      keys.current.add(e.code)
      const { now, plays } = loop.current
      if (plays === 'self') {
        if (/^(Key[WASDE]|Space|Arrow)/.test(e.code)) e.preventDefault()
        if (e.repeat) return
        if (e.code === 'KeyE') happens(run.current.s, 'squeak')
        if (e.code === 'Escape') setPlays(null)
        return
      }
      if (e.repeat) return
      if (e.code === 'Space') e.preventDefault(), setPlays(plays ? null : 'tour'), (run.current.id = plays ? '' : run.current.id)
      else if (e.code === 'ArrowRight') open(now + 1)
      else if (e.code === 'ArrowLeft') open(now - 1)
      else if (e.code === 'KeyG') judge(true)
      else if (e.code === 'KeyN') judge(false)
    }
    const up = (e: KeyboardEvent) => void keys.current.delete(e.code)
    const clear = () => keys.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [judge, open])

  const chapter = TOUR[now]
  const verdict = said[chapter.id] ?? {}
  const heardAll = useMemo(() => TOUR.filter((c) => said[c.id]?.good !== undefined).length, [said])
  const copy = () => {
    const text = TOUR.map((c, i) => `${i + 1}. ${c.title}: ${said[c.id]?.good === undefined ? '-' : said[c.id].good ? 'good' : 'not yet'}${said[c.id]?.note ? `. ${said[c.id].note}` : ''}`).join('\n')
    void navigator.clipboard?.writeText(text).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1600)), () => {})
  }
  /** Something of the lower half is pressed: it is heard on whatever runs, or on him standing there. */
  const say = (kind: string, power = 1, what?: string, weight = 3) => {
    if (loop.current.plays !== 'self') setPlays('self')
    window.setTimeout(() => (kind === 'topple' ? run.current.s.ride.kind === 'wheel' && !run.current.s.fall && topple(run.current.s) : happens(run.current.s, kind, power, what, weight)), 0)
  }

  return (
    <main className="wn">
      <header className="wn-head">
        <h1>How the island sounds</h1>
        <p>Five minutes, twelve chapters. Say of each whether it is good.</p>
        <button className="wn-quiet" onClick={() => setMuted(!muted)}>{muted ? 'Sound is off' : 'Sound is on'}</button>
      </header>

      <section className="wn-stage">
        <canvas ref={canvas} aria-hidden />
        <div className="wn-now">
          <h2>{plays === 'self' ? 'You drive' : `${now + 1}. ${chapter.title}`}</h2>
          <p aria-live="polite">{plays === 'self' ? 'W and S, A and D, Space flies, E squeaks. Esc stops.' : plays ? tells : chapter.ask}</p>
        </div>
      </section>

      <section className="wn-tour" ref={bar}>
        <button className="wn-play" onClick={() => (plays === 'tour' ? setPlays(null) : open(now))}>
          {plays === 'tour' ? 'Stop' : heardAll ? 'Go on' : 'Play'} <kbd>Space</kbd>
        </button>
        <ol className="wn-line" aria-label={`Chapters, ${mmss(ALL)} in all`}>
          {TOUR.map((c, i) => {
            const v = said[c.id]?.good
            return (
              <li key={c.id} style={{ flexGrow: c.sec }} className={`${i === now ? 'here' : ''} ${v === undefined ? '' : v ? 'good' : 'not'}`}>
                <button onClick={() => open(i)} title={`${c.title}, ${mmss(c.sec)}`} aria-current={i === now}>
                  <i />
                  <b>{i + 1}</b>
                </button>
              </li>
            )
          })}
        </ol>
        <span className="wn-time">{mmss(ALL)}</span>
      </section>

      <section className="wn-say">
        <p className="wn-ask">{chapter.ask}</p>
        <div className="wn-verdict">
          <button className="good" aria-pressed={verdict.good === true} onClick={() => judge(true)}>Good <kbd>G</kbd></button>
          <button className="not" aria-pressed={verdict.good === false} onClick={() => judge(false)}>Not yet <kbd>N</kbd></button>
          <input type="text" placeholder="What is wrong with it" aria-label={`What is wrong with ${chapter.title}`} value={verdict.note ?? ''} onChange={(e) => setSaid((v) => ({ ...v, [chapter.id]: { ...v[chapter.id], note: e.target.value } }))} />
          <button className="wn-copy" onClick={copy} disabled={!heardAll}>{copied ? 'Copied' : `Copy my ${heardAll} of ${TOUR.length}`}</button>
        </div>
      </section>

      <div className="wn-two">
        <Self wish={wish} on={plays === 'self'} set={(w) => (setWish(w), setPlays('self'))} say={say} stop={() => setPlays(null)} />
        <Names say={say} />
      </div>
      <LoudTable />
    </main>
  )
}
