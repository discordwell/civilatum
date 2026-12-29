// ?game=streamer&only=world-noise: how the island sounds, for ears that have five minutes. On top what one hears now, as a
// picture; under it twelve chapters in a row, Space plays them, G and N say what one thinks of each, and the next one waits
// for that. Below that one drives oneself, every sound with a name has a button, and everything is measured beside the desk's
// other games.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Out } from '../../../ui/audio/synth'
import { audioLevels, gameOut, hushMusic, installAudio, setMuted, useMuted } from '../../ui/audio/engine'
import { lips, spell } from '../games/carGame/mouth'
import type { State } from '../types'
import { LoudTable } from './board/LoudTable'
import { Names } from './board/Names'
import { Self, SELF, wishOf, type SelfState } from './board/Self'
import type { Press } from './board/press'
import { ears } from './ear'
import { heard, hears, paint, type Said } from './picture'
import { act } from './scenes'
import { EMPTY, happens, newStage, tick, topple } from './stage'
import { TOUR } from './tour'
import { WORD_IDS, type Word } from './words'
import './part.css'

const TICK = 1 / 60
const KEEP = 'streamer/world-noise'
type Verdict = { good?: boolean; note?: string }
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
const ALL = TOUR.reduce((n, c) => n + c.sec, 0)
/** What is written beside his mouth, for the sounds one can write down. */
const SAYS: Record<string, string> = { quack: 'quack', yoohoo: 'yoo-hoo!', moo: 'moo', bark: 'woof woof', coo: 'coo', gull: 'kyow', ooh: 'ooooh', cheer: 'yeah!', boing: 'BOING', bang: 'BANG', tonk: 'TONK', plop: 'plop', bite: 'NOM', hiss: 'tsss', beep: 'BEEP', tadaa: 'ta-daa!', meep: 'meep meep', beeeep: 'beeeep', eerk: 'eeerk', whee: 'wheee', aaah: 'aaaah', gasp: 'hhh', crash: 'KSSH', nom: 'NOM' }

function read(): Record<string, Verdict> {
  try {
    return JSON.parse(localStorage.getItem(KEEP) ?? '{}') as Record<string, Verdict>
  } catch {
    return {}
  }
}

/** The last thing that happened, as a word. */
function wordOf(s: State): Said | null {
  const m = s.moments.at(-1)
  const age = m ? s.tick - m.tick : 99
  if (!m || age > (m.kind === 'say' ? 90 : 40)) return null
  const id = (m.what ?? '').split('.').at(-1)!
  const word = m.kind === 'say' ? m.what!.split(':')[1]?.trim() : SAYS[id] ?? SAYS[m.kind] ?? (WORD_IDS.includes(id as Word) ? id : '')
  return word ? { word, loud: m.kind === 'say' ? 0.2 : m.power, age } : null
}

type Plays = 'tour' | 'self' | 'alone' | null
interface Run {
  s: State
  id: string
  sec: number
  /** Metres he has come, and steps the ox has made. */
  way: number
  steps: number
  /** Seconds since the chapter was over, and whether it has been judged since it began. */
  after: number
  judged: boolean
  /** What was pressed, to be heard in the next tick. */
  pressed: Press[]
}
const begun = (id: string, ride: SelfState['ride']): Omit<Run, 'pressed'> => ({ s: newStage(ride), id, sec: 0, way: 0, steps: 0, after: 0, judged: false })

export default function NoisePart() {
  const muted = useMuted()
  /** The chapter that is open, and what is heard: the chapters, him as one drives him, or one sound alone. */
  const [now, setNow] = useState(0)
  const [plays, setPlays] = useState<Plays>(null)
  /** The chapter is over, and waits: for what one thinks of it, or until one has written why. */
  const [asks, setAsks] = useState<'word' | 'why' | null>(null)
  const [said, setSaid] = useState<Record<string, Verdict>>(read)
  const [tells, setTells] = useState('')
  const [wish, setWish] = useState<SelfState>(SELF)
  const [alone, setAlone] = useState<Press | null>(null)
  const [copied, setCopied] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const heading = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLInputElement>(null)
  const loop = useRef({ now, plays, wish, asks, alone })
  loop.current = { now, plays, wish, asks, alone }
  const run = useRef<Run>({ ...begun('', 'wheel'), pressed: [] })
  const keys = useRef(new Set<string>())
  const h = useRef(heard())
  const [ear] = useState(() => ears())

  /** Something else is heard from now on; the picture hears of it before the page does. */
  const play = useCallback((plays: Plays, now = loop.current.now) => {
    Object.assign(loop.current, { plays, now, asks: null })
    if (plays === 'tour') run.current.id = ''
    setPlays(plays)
    setNow(now)
    setAsks(null)
  }, [])
  const open = useCallback((i: number) => play('tour', Math.max(0, Math.min(TOUR.length - 1, i))), [play])
  const next = useCallback(() => (loop.current.now + 1 < TOUR.length ? open(loop.current.now + 1) : play(null)), [open, play])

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
      const { now, plays, wish, alone } = loop.current
      const r = run.current
      owed = Math.min(0.1, owed + (time - last) / 1000)
      last = time
      const c = TOUR[now]
      const ride = plays === 'tour' ? c.ride : plays === 'alone' ? alone?.wish.ride ?? 'wheel' : wish.ride
      const want = plays === 'tour' ? c.id : `${plays} ${ride}`
      if (plays && r.id !== want) Object.assign(r, begun(want, ride))
      const { s } = r
      // It waits for the first click that opens the loudspeakers, so that nothing is missed.
      if (!plays || !out) {
        ear.listen(s, EMPTY, null)
        owed = 0
      } else {
        // Whoever turns the page in here has turned it for the next frame.
        while (owed >= TICK && loop.current.now === now && loop.current.plays === plays) {
          owed -= TICK
          let look = {}
          if (plays === 'tour') {
            const told = r.sec < c.sec ? act(s, c.script, r.sec, c.look) : null
            if (told) {
              look = told
              setTells(told.tells ?? '')
            } else {
              look = { ...c.look, band: 'none' }
              tick(s, { v: 0, lean: 0, floor: s.ride.floor })
              // A breath, and then it goes on if one has said what one thinks and is not writing any more.
              if ((r.after += TICK) > 0.9) {
                if (r.judged && document.activeElement !== note.current) next()
                else setAsks((loop.current.asks = r.judged ? 'why' : 'word'))
              }
            }
          } else {
            const w = wishOf(alone && plays === 'alone' ? alone.wish : wish, keys.current, s)
            tick(s, w)
            look = w.look
          }
          for (const { kind, power, what, weight } of r.pressed.splice(0)) {
            if (kind === 'hat') s.hats = [...s.hats, 'cone']
            if (kind !== 'topple') happens(s, kind, power, what, weight ?? 3)
            else if (s.ride.kind === 'wheel' && !s.fall) topple(s)
          }
          r.sec += TICK
          const v = Math.abs(s.ride.v)
          r.way += s.ride.v * TICK
          r.steps += (v * TICK) / (1.1 + 0.09 * v)
          ear.listen(s, EMPTY, out, look)
        }
        const l = audioLevels()
        hears(h.current, 20 * Math.log10(Math.max(l.l, l.r) * 0.4 + 1e-5))
      }
      if (canvas.current) {
        const m = plays && s.ride.kind === 'car' && s.ride.model === 'card' ? ear.mouth() : null
        const age = m ? s.tick - m.tick : 0
        const word: Said | null = m ? { word: m.word && spell(m, age), grown: spell(m, 200), loud: m.loud, age, hums: m.kind === 'motor', open: lips(m, s).mouth } : wordOf(s)
        const { offsetLeft = 0, offsetTop = 0, offsetHeight = 0 } = heading.current ?? {}
        paint(canvas.current, s, r.way, r.steps, h.current, word, [offsetLeft, offsetTop + offsetHeight])
      }
      bar.current?.style.setProperty('--at', String(plays === 'tour' ? Math.min(1, r.sec / c.sec) : 0))
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [ear, next])

  const judge = useCallback((good: boolean) => {
    const { id } = TOUR[loop.current.now]
    run.current.judged = true
    setSaid((v) => ({ ...v, [id]: { ...v[id], good } }))
    // Then one says why; Enter, and it goes on.
    if (!good) note.current?.focus()
  }, [])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      keys.current.add(e.code)
      const { now, plays, asks } = loop.current
      if (plays === 'self') {
        if (/^(Key[WASDE]|Space|Arrow)/.test(e.code)) e.preventDefault()
        if (e.repeat) return
        if (e.code === 'KeyE') run.current.pressed.push({ name: '', kind: 'squeak', wish: loop.current.wish })
        if (e.code === 'Escape') play(null)
        return
      }
      if (e.repeat) return
      if (e.code === 'Space') e.preventDefault(), asks ? next() : play(plays === 'tour' ? null : 'tour')
      else if (e.code === 'ArrowRight') open(now + 1)
      else if (e.code === 'ArrowLeft') open(now - 1)
      else if (e.code === 'Escape') play(null)
      else if (e.code === 'KeyG') judge(true)
      // Or the n would stand in the note.
      else if (e.code === 'KeyN') e.preventDefault(), judge(false)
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
  }, [judge, next, open, play])

  const chapter = TOUR[now]
  const verdict = said[chapter.id] ?? {}
  const answers = useMemo(() => TOUR.filter((c) => said[c.id]?.good !== undefined).length, [said])
  const copy = () => {
    const text = TOUR.map((c, i) => `${i + 1}. ${c.title}: ${said[c.id]?.good === undefined ? '-' : said[c.id].good ? 'good' : 'not yet'}${said[c.id]?.note ? `. ${said[c.id].note}` : ''}`).join('\n')
    void navigator.clipboard?.writeText(text).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1600)), () => {})
  }
  /** Whoever writes what is wrong with it has said that it is not good yet, unless he has said that it is. */
  const writes = (text: string) => {
    run.current.judged = true
    setSaid((v) => ({ ...v, [chapter.id]: { good: false, ...v[chapter.id], note: text } }))
  }
  /** Something of the lower half is pressed: it is heard in what one drives, or alone, and he stands there. */
  const press = (p: Press) => {
    run.current.pressed.push(p)
    if (plays === 'self') return
    loop.current.alone = p
    setAlone(p)
    play('alone')
  }

  const title = plays === 'self' ? 'You drive' : plays === 'alone' ? alone?.name : `${now + 1}. ${chapter.title}`
  const line = plays === 'self' ? 'W and S, A and D, Space flies, E squeaks. Esc stops.' : plays === 'alone' ? alone?.how : asks ? (asks === 'word' ? 'Good, or not yet?' : 'What is wrong with it? Enter goes on.') : plays ? tells : ''
  return (
    <main className="wn">
      <header className="wn-head">
        <h1>How the island sounds</h1>
        <p>Five minutes, twelve chapters. Each waits for your word on it.</p>
        <button className="wn-quiet" onClick={() => setMuted(!muted)}>{muted ? 'Sound is off' : 'Sound is on'}</button>
      </header>

      <section className="wn-stage">
        <canvas ref={canvas} aria-hidden />
        <div className="wn-now" ref={heading}>
          <h2>{title}</h2>
          <p aria-live="polite">{line}</p>
        </div>
      </section>

      <section className="wn-tour" ref={bar}>
        <button className="wn-play" onClick={() => (asks ? next() : play(plays === 'tour' ? null : 'tour'))}>
          {asks ? 'Go on' : plays === 'tour' ? 'Stop' : answers ? 'Go on' : 'Play'} <kbd>Space</kbd>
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
        <div className="wn-verdict" data-asks={asks ?? undefined}>
          <button className="good" aria-pressed={verdict.good === true} onClick={() => judge(true)}>Good <kbd>G</kbd></button>
          <button className="not" aria-pressed={verdict.good === false} onClick={() => judge(false)}>Not yet <kbd>N</kbd></button>
          <input ref={note} type="text" placeholder="What is wrong with it, and Enter" aria-label={`What is wrong with ${chapter.title}`} value={verdict.note ?? ''} onChange={(e) => writes(e.target.value)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.currentTarget.blur()} />
          <button className="wn-copy" onClick={copy} disabled={!answers}>{copied ? 'Copied' : `Copy my ${answers} of ${TOUR.length}`}</button>
        </div>
      </section>

      <div className="wn-two">
        <Self wish={wish} on={plays === 'self'} set={(w) => (setWish((loop.current.wish = w)), play('self'))} press={press} stop={() => play(null)} />
        <Names press={press} />
      </div>
      <LoudTable />
    </main>
  )
}
