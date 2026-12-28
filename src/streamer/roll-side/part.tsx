// Big Cheese alone: ?game=streamer&only=roll. Play it with A, D and Space; R starts again.
//
// URL: seed=7   w=1100&h=690   play=bot|beginner|average   breaks=noMouse,cube,walks   panel=0   at=30 (that many seconds in)   near=5 (close)
// For scripts window.__roll has the run, and frames(): main-thread milliseconds of the last frames.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import '@fontsource-variable/archivo/wdth.css'
import { BREAKS, BREAK_IDS, type BreakId } from './breaks'
import { botInput } from './bot'
import { create, step } from './engine'
import { PEOPLE, person } from './people'
import type { RollInput, RollState } from './types'
import { RollView } from './view'

declare global {
  interface Window {
    __roll?: { run: () => RollState; frames: () => number[] }
  }
}

const PLAYERS = ['you', 'bot', 'beginner', 'average'] as const
type Player = (typeof PLAYERS)[number]
const handsOf = (who: Player, seed: number): ((s: RollState) => RollInput) | null =>
  who === 'you' ? null : who === 'bot' ? botInput : person(PEOPLE[who], seed)

const PAGE: CSSProperties = {
  minHeight: '100vh',
  boxSizing: 'border-box',
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  background: '#0a1f26',
  color: '#e9eff0',
  font: '500 14px "Archivo Variable", system-ui, sans-serif',
}
const FACE = '14px "Archivo Variable", system-ui, sans-serif'
const BUTTON: CSSProperties = {
  font: `500 ${FACE}`,
  padding: '6px 12px',
  borderRadius: 8,
  border: '1px solid rgba(214,236,240,.22)',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
}
const ON: CSSProperties = {
  ...BUTTON,
  font: `700 ${FACE}`,
  background: '#ffd21f',
  border: '1px solid #ffd21f',
  color: '#241a05',
}

export default function RollPart() {
  const q = useMemo(() => new URLSearchParams(location.search), [])
  const [seed, setSeed] = useState(Number(q.get('seed') ?? 7) || 7)
  const [take, setTake] = useState(0)
  const [who, setWho] = useState<Player>(PLAYERS.find((p) => p === q.get('play')) ?? 'you')
  const [breaks, setBreaks] = useState<BreakId[]>(BREAK_IDS.filter((b) => q.get('breaks')?.split(',').includes(b)))
  const [, look] = useState(0)
  const frames = useRef<number[]>([])
  const [run, hands] = useMemo(() => {
    const s = create({ seed, breaks })
    const h = handsOf(who, seed)
    for (const to = Number(q.get('at') ?? 0); h && take === 0 && s.t < to; ) step(s, h(s))
    return [s, h] as const
  }, [seed, take, breaks, who, q])

  useEffect(() => {
    document.title = 'Big Cheese'
    document.body.style.margin = '0'
    window.__roll = { run: () => run, frames: () => frames.current.slice() }
    const again = (e: KeyboardEvent): void => {
      if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) setTake((n) => n + 1)
    }
    window.addEventListener('keydown', again)
    const tick = setInterval(() => look((n) => n + 1), 250)
    return () => {
      window.removeEventListener('keydown', again)
      clearInterval(tick)
    }
  }, [run])

  const [w, h] = [Number(q.get('w') ?? 0), Number(q.get('h') ?? 0)]
  const size: CSSProperties =
    w && h
      ? { width: w, height: h }
      : { width: 'min(1240px, 100%)', aspectRatio: '16 / 10', maxHeight: 'calc(100vh - 110px)' }
  return (
    <div style={PAGE}>
      <div style={{ ...size, borderRadius: 12, overflow: 'hidden' }}>
        <RollView
          run={run}
          auto={hands ?? false}
          hints
          autoFocus
          near={Number(q.get('near') ?? 0)}
          onFrame={(ms) => {
            frames.current.push(ms)
            if (frames.current.length > 600) frames.current.splice(0, 300)
          }}
        />
      </div>
      {q.get('panel') !== '0' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          {PLAYERS.map((p) => (
            <button key={p} style={p === who ? ON : BUTTON} onClick={() => setWho(p)}>
              {p}
            </button>
          ))}
          <span style={{ width: 8 }} />
          {BREAK_IDS.map((b) => (
            <button
              key={b}
              style={breaks.includes(b) ? ON : BUTTON}
              onClick={() => setBreaks(breaks.includes(b) ? breaks.filter((x) => x !== b) : [...breaks, b])}
            >
              {BREAKS[b]}
            </button>
          ))}
          <label>
            seed{' '}
            <input
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 1)}
              style={{ ...BUTTON, width: 48 }}
            />
          </label>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            {run.t.toFixed(0)} s, height {run.height.toFixed(1)}, falls {run.falls}, saves {run.saves}, thunks{' '}
            {run.thunkJumps}
            {run.goalAt ? `, flag at ${run.goalAt.toFixed(1)} s` : ''}
          </span>
        </div>
      )}
    </div>
  )
}
