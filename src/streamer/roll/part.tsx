// ?game=streamer&only=roll&seed=7&bot=1&bugs=cube,missing,walk&w=480&h=320
// Without dimensions, use all available space. The switches take effect in the current run.
import { useEffect, useRef, useState } from 'react'
import { create, step, type Bug } from './engine'
import { bot } from './bot'
import { sound } from './sound'
import { RollView } from './view'
import './part.css'

const query = new URLSearchParams(location.search)
const tricks: Record<Bug, string> = { missing: 'No mouse', cube: 'Cube', walk: 'Just walk' }
const switches = Object.keys(tricks) as Bug[]
const init = () => create({
  seed: Number(query.get('seed') ?? 7) || 0,
  bugs: switches.filter(k => query.get('bugs')?.split(',').includes(k)),
})

export default function RollPart() {
  const [s, setRun] = useState(init)
  const [auto, setBot] = useState(query.get('bot') === '1')
  const [bugs, setBugs] = useState(s.bugs)
  const [audio] = useState(sound)
  useEffect(() => {
    window.addEventListener('pointerdown', audio.wake)
    return () => {
      window.removeEventListener('pointerdown', audio.wake)
      audio.dispose()
    }
  }, [audio])
  const keys = useRef(new Set<string>())
  const time = useRef(0)
  const restart = (seed = s.seed) => {
    setRun(create({ seed, bugs }))
    time.current = 0
  }
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('seed', String(s.seed))
    if (auto) url.searchParams.set('bot', '1')
    else url.searchParams.delete('bot')
    if (bugs.length) url.searchParams.set('bugs', bugs.join(','))
    else url.searchParams.delete('bugs')
    history.replaceState(null, '', url)
    const clear = () => keys.current.clear()
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'number') return
      if (e.code === 'KeyR' && !e.repeat) restart()
      if (!['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Space'].includes(e.code)) return
      if (e.code === 'Space' && (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement)) return
      e.preventDefault()
      audio.wake()
      keys.current.add(e.code)
    }
    const up = (e: KeyboardEvent) => { keys.current.delete(e.code) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    Object.assign(window, { __roll: () => s })
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      Reflect.deleteProperty(window, '__roll')
    }
  }, [s, auto, bugs])

  const frame = (now: number) => {
    const k = keys.current
    const has = (a: string, b: string) => Number(k.has('Key' + a) || k.has('Arrow' + b))
    // Catch up after a slow frame without playing through a tab being put to sleep.
    if (!time.current) time.current = now
    time.current = Math.max(time.current, now - 200)
    while (time.current + 1000 / 60 <= now) {
      time.current += 1000 / 60
      step(s, auto ? bot(s) : {
        drive: has('W', 'Up') - has('S', 'Down'), lean: has('D', 'Right') - has('A', 'Left'), jump: k.has('Space'),
      })
      audio.tick(s)
    }
    return s
  }

  return <main className="roll">
    <header>
      <strong>Big Cheese</strong>
      <label>Seed <input type="number" value={s.seed} onChange={e => restart(+e.target.value)}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <label><input type="checkbox" checked={auto}
        onChange={e => { setBot(!auto); e.target.blur() }} />Bot</label>
      {switches.map(b => <label key={b}><input type="checkbox" checked={bugs.includes(b)} onChange={e => {
        s.bugs = bugs.includes(b) ? bugs.filter(k => k !== b) : [...bugs, b]
        setBugs(s.bugs)
        e.target.blur()
      }} />{tricks[b]}</label>)}
    </header>
    <section style={{ width: query.get('w') ? Number(query.get('w')) : undefined,
      height: query.get('h') ? Number(query.get('h')) : undefined }}>
      <RollView frame={frame} />
    </section>
    <footer>
      <span><kbd>W</kbd> roll <kbd>S</kbd> brake</span>
      <span><kbd>A</kbd><kbd>D</kbd> balance</span>
      <span><kbd>Space</kbd> hold, release to jump</span>
      <button onClick={e => { restart(); e.currentTarget.blur() }}><kbd>R</kbd> restart</button>
    </footer>
  </main>
}
