// ?game=streamer&only=builds-titles&tier=mouseGame&at=0.3&bugs=7
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { TIERS } from '../ladder'
import { TitleCard, still, type TitleBuild } from './index'
import './part.css'

const cards = TIERS.map(t => t.build).filter((b): b is TitleBuild => b !== 'baseplate')
const sizes = [[1054, 593], [527, 593], [346, 221]]
const params = new URLSearchParams(location.search)

function StandIn() {
  return <svg viewBox="0 0 200 230" preserveAspectRatio="none" className="tc-face" aria-label="Facecam">
    <path fill="#202031" stroke="#fff" strokeWidth="3"
      d="M0 233Q2 175 59 159L59 147Q39 141 34 113L21 112L16 69L27 65C37 -16 162 -19 171 65L184 69L179 112
        L166 114Q162 139 141 147L141 159Q198 177 200 233"/>
    <path fill="#a5adc4" d="M32 86C23 0 168 -10 168 86L161 87C164 4 34 10 39 86Z"/>
    <path fill="#dcddeb" d="M43 90Q75 84 101 57Q104 76 152 81Q169 155 99 167Q43 155 43 90Z"/>
    <path stroke="#202031" strokeWidth="9" strokeLinecap="round" d="M68 104v8m42 -8v8"/>
    <ellipse cx="91" cy="137" rx="8" ry="10" fill="#202031"/>
    <path d="M28 83v26m142 -26v26" stroke="#959cb2" strokeWidth="14" strokeLinecap="round"/>
  </svg>
}

interface TilesProps {
  bugs: number
  active?: TitleBuild
  pick?: (b: TitleBuild) => void
}

const Tiles = memo(function Tiles({ bugs, active, pick }: TilesProps) {
  return <div className="tc-tiles">
    {cards.map((build, i) => <button key={build} aria-label={TIERS[i + 1].title}
      aria-pressed={active && active === build} onClick={() => pick?.(build)}>
      <TitleCard build={build} at={still} bugs={bugs} />
    </button>)}
  </div>
})

export default function TitlesPart() {
  const [build, setBuild] = useState(cards.find(b => b === params.get('tier')) ?? 'bigCheese')
  const [at, seek] = useState(Number(params.get('at') ?? still))
  const [bugs, setBugs] = useState(Number(params.get('bugs') ?? 7))
  const [face, setFace] = useState(params.has('face'))
  const [size, setSize] = useState(0)
  const [playing, play] = useState(false)
  const start = useRef(0)
  const pick = useCallback((next: TitleBuild) => {
    play(false)
    setBuild(next)
    seek(still)
  }, [])
  useEffect(() => {
    if (!playing) return
    const origin = performance.now() - start.current * 1000
    const tick = (now: number) => {
      const t = Math.max(0, (now - origin) / 1000)
      seek(Math.min(5, t))
      if (t < 5) frame = requestAnimationFrame(tick)
      else play(false)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const preview = <>
    <TitleCard build={build} at={at} bugs={bugs} />
    {face && <StandIn />}
  </>
  if (params.has('solo')) return <main className="tc-solo">{preview}</main>
  if (params.has('sheet')) return <main className="tc-sheet"><Tiles bugs={bugs} /></main>

  return (
    <main className="tc-page">
      <div className="tc-bar">
        <h1>VIBESLOP <span>/ Titles</span></h1>
        <select aria-label="Build" value={build} onChange={e => pick(e.target.value as TitleBuild)}>
          {cards.map((b, i) => <option value={b} key={b}>{i + 1} · {TIERS[i + 1].title}</option>)}
        </select>
        <div>{sizes.map(([w, h], i) =>
          <button key={w} aria-pressed={size === i} onClick={() => setSize(i)}>{w} × {h}</button>)}</div>
        <label><input type="checkbox" checked={face} onChange={() => setFace(!face)} /> Facecam</label>
        <label>Bugs <input type="number" min="0" max="30" value={bugs}
          onChange={e => setBugs(Math.min(30, Math.max(0, Math.round(+e.target.value))))} /></label>
      </div>
      <div className="tc-stage">
        <div style={{ width: sizes[size][0], height: sizes[size][1] }}>{preview}</div>
      </div>
      <div className="tc-bar">
        <button aria-pressed={playing} onClick={() => {
          start.current = at === 5 || at === still ? 0 : at
          play(!playing)
        }}>{playing ? 'Pause' : 'Play'}</button>
        <input type="range" min="0" max="5" step="0.01" aria-label="Seconds" value={at}
          onChange={e => { play(false); seek(+e.target.value) }} />
        <output>{at.toFixed(2)} s</output>
        <button onClick={() => pick(build)}>Still</button>
      </div>
      <Tiles bugs={bugs} active={build} pick={pick} />
    </main>
  )
}
