// ?game=streamer&only=roll: Big Cheese alone, the whole climb, nothing in front of it. The corner has the rest.
//   &course=test|beta|full  &seed=7  &bot=1  &bugs=cubeWheel,mouseWalks  &at=ramps  &feel=speed:4.2,rolls:1  &w=480&h=320  &open=feel|game
//   &title=1 begins at the title. P is the pause, B reports the one bug that B is the way out of.
//   &still=1 stands until a script asks: climb.run(ticks, 'wd' or 'bot'), climb.goto(104), climb.state().
import { useEffect, useRef, useState } from 'react'
import { bot } from './bot'
import { WORKING } from './bugs'
import { STARTS } from './course'
import { create, startAt, step } from './engine'
import { FeelPanel, read, written } from './feel'
import { hintsFor, KeyHints, PLAYS, tried } from './hints'
import { free, IDLE, menuKey, openTitle, wake } from './menu'
import { live, switchSound } from './sound'
import { titled } from './title'
import type { Bug, CourseId, Input, SectionId } from './types'
import type { Lever } from '../world/view'
import { RollView } from './view'
import './part.css'

const query = new URLSearchParams(location.search)
const COURSES: Record<CourseId, string> = { test: 'MOUSE GAME (1)', beta: 'Beta', full: '1.0' }
const asked = query.get('course')
const STILL = query.get('still') === '1'
const px = (key: string) => (query.get(key) ? Number(query.get(key)) : undefined)
const words = (id: string) => id.replace(/([A-Z])/g, ' $1').toLowerCase()
const PANELS = { feel: 'Feel', game: 'Game' } as const
type Panel = keyof typeof PANELS

/** What a new climb begins with. */
const first = {
  course: (asked && asked in COURSES ? asked : 'full') as CourseId,
  seed: Number(query.get('seed') ?? Math.floor(Math.random() * 1000)) || 0,
  bugs: WORKING.filter((b) => query.get('bugs')?.split(',').includes(b)) as Bug[],
  feel: read(query.get('feel')),
  at: query.get('at') as SectionId | null,
}
type Setup = typeof first
const TICK = 1000 / 60
const begin = ({ at, ...o }: Setup, title = false) => {
  const from = o.course === 'test' ? 0 : STARTS.find((k) => k.id === at)?.x ?? 0
  const s = from ? startAt(o, from) : create(o)
  if (title) openTitle(s)
  return s
}

export default function RollPart() {
  const [setup, setSetup] = useState(first)
  const [s, setRun] = useState(() => begin(first, query.get('title') === '1'))
  const [auto, setAuto] = useState(query.get('bot') === '1')
  const [loud, setLoud] = useState(true)
  const [open, setOpen] = useState(() => (Object.keys(PANELS) as Panel[]).find((p) => p === query.get('open')) ?? null)
  const [top, setTop] = useState(false)
  const [menu, setMenu] = useState('')
  const [, setHints] = useState('')
  const [ear] = useState(() => live())
  const keys = useRef(new Set<string>())
  const time = useRef(0)
  const lever = useRef<Lever | null>(null)
  const run = useRef(s)
  run.current = s

  const climb = (change: Partial<Setup> = {}, title = false) => {
    const next = { ...setup, ...change }
    setSetup(next)
    setRun(begin(next, title))
    setTop(false)
    time.current = 0
  }

  useEffect(() => () => ear.close(), [ear])
  // The address says it all, for a reload. Once he has let go of a slider: some browsers refuse a hundred changes in a row.
  useEffect(() => {
    const later = window.setTimeout(() => {
      const url = new URL(location.href)
      const put = (key: string, v: string | false) => (v ? url.searchParams.set(key, v) : url.searchParams.delete(key))
      put('seed', String(setup.seed))
      put('course', setup.course !== 'full' && setup.course)
      put('bot', auto && '1')
      put('bugs', setup.bugs.join(','))
      put('at', setup.at ?? false)
      put('feel', written(setup.feel))
      history.replaceState(null, '', url)
    }, 300)
    return () => window.clearTimeout(later)
  }, [setup, auto])

  const press = (key: string) => {
    ear.wake()
    if (menuKey(s, key) === 'sound') switchSound()
  }

  useEffect(() => {
    const held = keys.current
    const down = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement && e.target.type !== 'checkbox' && e.target.type !== 'range'
      if (typing || e.metaKey || e.ctrlKey) return
      if (!e.repeat) press(e.key)
      if (e.code === 'KeyB') free(s)
      if (e.code === 'KeyR' && !e.repeat) climb()
      if (!PLAYS.has(e.code)) return
      e.preventDefault()
      held.add(e.code)
    }
    const up = (e: KeyboardEvent) => { held.delete(e.code) }
    const clear = () => held.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    const hands = (keys: string): Input => ({ drive: +keys.includes('w') - +keys.includes('s'), lean: +keys.includes('d') - +keys.includes('a'), jump: keys.includes('_') })
    const door = {
      run(ticks: number, keys = '') {
        for (let i = 0; i < ticks; i++) step(run.current, keys === 'bot' ? bot(run.current) : hands(keys))
        return { x: run.current.x, fall: run.current.fall?.kind, tick: run.current.tick }
      },
      goto(x: number) { setRun((run.current = startAt(setup, x))) },
      state: () => run.current,
      ready: () => !!lever.current?.cost().triangles,
      cost: () => lever.current?.cost(),
    }
    Object.assign(window, { climb: door })
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      Reflect.deleteProperty(window, 'climb')
    }
  }, [s, setup])

  const frame = (now: number) => {
    const k = keys.current
    const has = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    // A quarter of a tick ahead, so that on a screen of 60 or of 120 frames a second each tick comes in its turn. After a slow
    // frame it catches up, without playing through a tab being put to sleep.
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (!STILL && time.current + TICK <= now) {
      time.current += TICK
      if (auto && s.menu && s.menu.age >= IDLE) wake(s)
      const hands = { drive: has('W', 'Up') - has('S', 'Down'), lean: has('D', 'Right') - has('A', 'Left'), jump: k.has('Space') }
      if (!auto) tried(s, hands)
      step(s, auto ? bot(s) : hands)
      if (loud) ear.tick(s)
    }
    if (!loud) ear.hush()
    setMenu(s.menu?.kind ?? (titled(s) ? 'title' : ''))
    setHints(hintsFor(s).map((h) => h.say).join() + !s.fall)
    if (s.goal && !top && s.tick - s.goalTick! > 90) setTop(true)
    if (auto && s.goal && s.tick - s.goalTick! > 480) climb({ seed: setup.seed + 1 })
    return s
  }

  return <main className="roll">
    <div className="roll-stage" style={{ width: px('w'), height: px('h') }}><RollView frame={frame} lit press={auto ? undefined : press} lever={lever} /></div>
    <KeyHints s={s} on={!auto && !menu} />
    {top && !auto && <p className="roll-top">
      {Math.floor(s.goalTick! / 3600)}:{String(Math.floor(s.goalTick! / 60) % 60).padStart(2, '0')}
      {' '}and {s.falls.length === 1 ? '1 fall' : `${s.falls.length} falls`}. <kbd>R</kbd> again
    </p>}
    <aside data-cover>
      <div className="roll-row">
        {(Object.keys(PANELS) as Panel[]).map((p) => (
          <button key={p} className="roll-gear" aria-expanded={open === p} onClick={(e) => { setOpen(open === p ? null : p); e.currentTarget.blur() }}>
            {PANELS[p]}</button>
        ))}
      </div>
      {open === 'feel' && <div className="roll-corner">
        <FeelPanel feel={setup.feel} set={(feel) => { Object.assign(s, { feel: { ...feel }, still: 0 }); setSetup({ ...setup, feel }) }} />
      </div>}
      {open === 'game' && <div className="roll-corner">
        <h2>Course</h2>
        <div className="roll-row">
          {(Object.keys(COURSES) as CourseId[]).map((c) => (
            <button key={c} className={setup.course === c ? 'roll-main' : ''} onClick={(e) => { climb({ course: c, at: null }); e.currentTarget.blur() }}>
              {COURSES[c]}</button>
          ))}
        </div>
        <h2>Start here</h2>
        <div className="roll-row">
          {STARTS.map((k) => (
            // One that this course has not got starts in 1.0, which has them all.
            <button key={k.id} className={setup.at === k.id ? 'roll-main' : ''}
              onClick={(e) => { climb({ at: k.id, course: setup.course === 'beta' && k.x < 178 ? 'beta' : 'full' }); e.currentTarget.blur() }}>
              {k.name}</button>
          ))}
        </div>
        <div className="roll-row"><button onClick={(e) => { climb({ at: null, course: 'full' }, true); e.currentTarget.blur() }}>The title</button></div>
        <h2>Seed</h2>
        <div className="roll-row">
          <input className="roll-seed" type="number" aria-label="Seed" value={setup.seed} onChange={(e) => climb({ seed: +e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          <button onClick={(e) => { climb({ seed: setup.seed + 1 }); e.currentTarget.blur() }}>Next</button>
          <button onClick={(e) => { climb(); e.currentTarget.blur() }}>Again <kbd>R</kbd></button>
        </div>
        <h2>Bugs</h2>
        <div className="roll-pairs">
          {WORKING.map((b) => <label key={b} className="roll-switch"><input type="checkbox" checked={setup.bugs.includes(b)} onChange={(e) => {
            s.bugs = setup.bugs.includes(b) ? setup.bugs.filter((k) => k !== b) : [...setup.bugs, b]
            setSetup({ ...setup, bugs: s.bugs })
            e.target.blur()
          }} /><span>{words(b)}</span></label>)}
        </div>
        <h2>Hands and ears</h2>
        <div className="roll-pairs">
          <label className="roll-switch"><input type="checkbox" checked={auto} onChange={(e) => { setAuto(!auto); e.target.blur() }} />
            <span>The bot plays</span></label>
          <label className="roll-switch"><input type="checkbox" checked={loud} onChange={(e) => { setLoud(!loud); e.target.blur() }} />
            <span>Sound</span></label>
        </div>
      </div>}
    </aside>
  </main>
}
