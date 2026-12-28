// Big Cheese alone, ?game=streamer&only=roll: play it, R starts over, a seed, the bot, and the funny ways it breaks.
//   seed=7   bot=1   bugs=noMouse,cube,walks
//   w=960&h=600   the window's size; left out, it fills the page
//   panel=0       the game alone
import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { BUG_LIST } from './types'
import type { Bug, RollState } from './types'
import { RollView } from './view'

const NAMES: Record<Bug, string> = { noMouse: 'the mouse is missing', cube: 'the wheel is a cube',
  walks: 'the mouse gets off and walks' }
const CHIP: CSSProperties = {
  font: 'inherit',
  padding: '5px 12px',
  borderRadius: 999,
  border: 0,
  background: 'rgba(16,24,32,.62)',
  color: '#fff',
  cursor: 'pointer',
}
const SHADE = '0 1px 3px rgba(0,30,60,.6)'
const HINT: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 64,
  textAlign: 'center',
  textShadow: SHADE,
  fontSize: 16,
}
const PAGE: CSSProperties = {
  height: '100vh',
  display: 'grid',
  placeItems: 'center',
  font: '600 14px "Archivo Variable", system-ui, sans-serif',
  color: '#fff',
}

/** What is said round the picture. */
interface Shown {
  height: number
  best: number
  falls: number
  t: number
  goalAt: number | null
  moved: boolean
}
const clock = (t: number): string => `${Math.floor(t / 3600)}:${((t / 60) % 60).toFixed(1).padStart(4, '0')}`
const fallen = (n: number): string => `${n} ${n === 1 ? 'fall' : 'falls'}`

function Score({ s }: { s: Shown }) {
  const done = s.goalAt !== null
  return (
    <div style={{ position: 'absolute', left: 16, top: 14, textShadow: SHADE, fontVariantNumeric: 'tabular-nums' }}>
      <div style={{ font: '800 30px "Archivo Variable", system-ui' }}>
        {done ? clock(s.goalAt!) : `${s.height.toFixed(1)} m`}
      </div>
      <div>{done ? `${fallen(s.falls)} · R` : `best ${s.best.toFixed(1)} · ${clock(s.t)} · ${fallen(s.falls)}`}</div>
    </div>
  )
}

export default function RollPart() {
  const params = useMemo(() => new URLSearchParams(location.search), [])
  const [seed, setSeed] = useState(Number(params.get('seed') ?? 7) || 7)
  const [bot, setBot] = useState(params.get('bot') === '1')
  const [bugs, setBugs] = useState<Bug[]>(
    BUG_LIST.filter((b) => (params.get('bugs') ?? '').split(',').includes(b)),
  )
  const [run, setRun] = useState(0)
  const [shown, setShown] = useState<Shown | null>(null)
  useEffect(() => {
    document.title = 'Big Cheese'
    document.body.style.margin = '0'
    document.body.style.background = '#10161c'
    const onKey = (e: KeyboardEvent): void => {
      const typing = e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey
      if (e.key.toLowerCase() === 'r' && !typing) setRun((n) => n + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const show = (x: RollState): void => setShown({ height: x.height, best: x.best, falls: x.falls.length, t: x.t,
    goalAt: x.goalAt, moved: x.jumps > 0 || x.s > 30 })
  const [w, h] = [Number(params.get('w')), Number(params.get('h'))]
  /** A button that gives the keys back to the game. */
  const chip = (name: string, on: string | null, act: () => void) => (
    <button
      key={name}
      style={{ ...CHIP, background: on ?? CHIP.background }}
      onClick={(e) => {
        act()
        e.currentTarget.blur()
      }}
    >
      {name}
    </button>
  )
  return (
    <div style={PAGE}>
      <div style={{ position: 'relative', overflow: 'hidden', width: w || '100%', height: h || '100%' }}>
        <RollView key={`${run} ${seed}`} seed={seed} bugs={bugs} bot={bot} onState={show} />
        {params.get('panel') !== '0' && (
          <>
            {shown && <Score s={shown} />}
            {!bot && !shown?.moved && (
              <div style={HINT}>W S to trot · A D to lean · hold Space, let go to jump</div>
            )}
            <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {chip('R again', null, () => setRun((n) => n + 1))}
              {chip('bot', bot ? '#1f9d46' : null, () => setBot(!bot))}
              {chip(`seed ${seed}`, null, () => setSeed(1 + Math.floor(Math.random() * 999)))}
              {BUG_LIST.map((b) =>
                chip(NAMES[b], bugs.includes(b) ? '#d8402f' : null, () =>
                  setBugs(bugs.includes(b) ? bugs.filter((x) => x !== b) : [...bugs, b])),
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
