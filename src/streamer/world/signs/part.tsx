// ?game=streamer&only=world-signs: a street with everything on it that can be written, and a line to type one's own.
//   &say=text (\n breaks)  &kind=card|...|cheese|...  &at=plate|trail|rally|flips|exit|coast|heap|island|hand|end  &w=527&h=593  &bare=1  &still=1
// W A S D, Space and E as in the game. From a script: signs.run(ticks, 'wd'), signs.goto('exit'), signs.look(eye), signs.state().
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buildNow } from '../land/build'
import { Arrive, arriving, nowhere } from '../isle/arrive'
import { create, step } from '../ride'
import { eyeOf } from '../ride/eye'
import type { Eye, Input, Shot, Spot, State, World } from '../types'
import { WorldView, type Lever } from '../view'
import { Bubbles, reading, type Talk } from './bubbles'
import type { BoardKind } from './kinds'
import { READERS, street, TITLES, type Typed } from './yard'
import { cardOf } from './room'
import { Shouts } from './words'
import './part.css'

const query = new URLSearchParams(location.search)
const num = (key: string) => (query.get(key) ? Number(query.get(key)) : undefined)
const BOARDS: readonly BoardKind[] = ['card', 'wood', 'arrow', 'green', 'yellow', 'red', 'label', 'banner', 'tape', 'note', 'file', 'paper', 'roll']
const NAMES: Record<Typed['kind'], string> = {
  cheese: 'Cheese', card: 'Cardboard', dots: '1985', cones: 'Cones', hop: 'Too bouncy', cases: 'Suitcases', wood: 'Planks', arrow: 'Arrow', green: 'Green sign',
  yellow: 'Warning', red: 'Round sign', label: 'Label', banner: 'Banner', tape: 'Tape', note: 'Note', file: 'File', paper: 'Paper', roll: 'Receipt',
}

/** `card` is a kind of title and a kind of board: the page calls the title's boxes. */
interface Choice { kind: Typed['kind']; title: boolean }
const TICK = 1000 / 60

/** What Mom, the kid, Grandma and the dog read out, over and over: who, after how many ticks, what. */
const LINES: readonly (readonly [who: number, wait: number, text: string, mumble?: Talk['mumble']])[] = [
  [0, 0, 'The quick brown mouse...'], [1, 40, 'I can read that too!'], [2, 62, 'Which one is the lazy one?'], [3, 90, 'wuff wuff', 'knocks'], [1, 180, 'The flamingo!'],
  [0, 200, 'Let me finish.'], [2, 230, 'and what does it say at the bottom dear', 'waves'], [1, 290, 'Those are just lines!'], [0, 372, 'That is what I was getting at.'],
  [3, 430, 'wuff', 'knocks'],
]
const COLOURS = ['#c23a28', '#2769ad', '#7a3fa0', '#8a5a1c'], MOUTHS = [1.9, 1.5, 1.8, 1]
function chatter(s: State): Talk[] {
  if (Math.hypot(s.ride.at[0], s.ride.at[2] - READERS[1][2]) > 32) return []
  const t = s.tick % 600
  return LINES.filter(([, wait, text]) => t >= wait && t < wait + reading(text)).map(([who, wait, text, mumble]) => ({
    who: `reader ${who}`, at: [READERS[who][0], MOUTHS[who], READERS[who][2]], text, mumble, tick: s.tick - t + wait, colour: COLOURS[who],
  }))
}

/** Metres a title may be wide, so that all of it is in the picture until he is nearly there. `shape`: how much wider than high that is. */
const roomIn = (shape: number) => (shape > 1.6 ? 22 : Math.max(8, Math.round(shape * 13.5)))

export default function SignsPart() {
  const [text, setText] = useState((query.get('say') ?? 'TYPE\\nHERE').replaceAll('\\n', '\n'))
  const [choice, choose] = useState<Choice>(() => {
    const kind = (query.get('kind') ?? 'cheese') as Typed['kind']
    return { kind: kind in NAMES ? kind : 'cheese', title: query.get('board') !== '1' && (TITLES as readonly string[]).includes(kind) }
  })
  // A letter more is a street built anew, a moment after the last one was typed.
  const [shown, show] = useState({ text, ...choice })
  useEffect(() => {
    const id = setTimeout(() => show((old) => (old.text === text && old.kind === choice.kind && old.title === choice.title ? old : { text, ...choice })), 180)
    return () => clearTimeout(id)
  }, [text, choice])
  const stage = useRef<HTMLDivElement>(null), [wide, setWide] = useState(0)
  useLayoutEffect(() => {
    const look = () => setWide(roomIn(stage.current!.clientWidth / Math.max(1, stage.current!.clientHeight)))
    const sees = new ResizeObserver(look)
    sees.observe(stage.current!)
    look()
    return () => sees.disconnect()
  }, [])
  const world = useMemo(() => (wide ? buildNow(street({ text: shown.text.trim() || '?', kind: shown.kind, board: !shown.title, wide })) : null), [shown, wide])
  return <main className="signs-page">
    <div className="signs-stage" ref={stage} style={{ width: num('w'), height: num('h') }}>{world && <Street world={world} said={shown} />}</div>
    {query.get('bare') !== '1' && <Desk text={text} setText={setText} choice={choice} choose={choose} />}
  </main>
}

function Desk({ text, setText, choice, choose }: { text: string; setText(t: string): void; choice: Choice; choose(c: Choice): void }) {
  const button = (kind: Typed['kind'], title: boolean, name = NAMES[kind]) =>
    <button key={`${kind}${title}`} aria-pressed={choice.kind === kind && choice.title === title} onClick={(e) => { choose({ kind, title }); e.currentTarget.blur() }}>{name}</button>
  return <form className="signs-desk" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
    <textarea aria-label="Your text" rows={2} maxLength={120} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); e.currentTarget.blur() } }} />
    <div role="group" aria-label="Letters to roll through">{TITLES.map((k) => button(k, true, k === 'card' ? 'Boxes' : undefined))}</div>
    <div role="group" aria-label="Signs">{BOARDS.map((k) => button(k, false))}</div>
  </form>
}

/** `said`: what somebody has typed. */
function Street({ world, said }: { world: World; said: object }) {
  const run = useRef<State>(null as unknown as State), of = useRef<{ world: World; said: object } | null>(null)
  const begin = (at?: string | null) => create(world, { ride: 'wheel', seed: 1, at: (at && world.spots[at]) || (world.spots[`island.${at}`]) || world.spots.start })
  if (of.current?.world !== world) {
    // Whoever types wants to see it: he stands before it again, however far he has rolled. If only the window has changed he stays where he is.
    if (!of.current) run.current = begin(query.get('at'))
    else if (of.current.said !== said) run.current = begin()
    else run.current = create(world, { ride: 'wheel', seed: 1, at: { at: run.current.ride.at, yaw: run.current.ride.yaw } })
    of.current = { world, said }
  }
  const seen = useRef(nowhere())
  const tick = (input: Input) => {
    step(world, run.current, input)
    arriving(seen.current, run.current)
  }
  const keys = useRef(new Set<string>()), time = useRef(0), lever = useRef<Lever | null>(null), watch = useRef<Eye | null>(null)
  const [still, setStill] = useState(query.get('still') === '1')
  useEffect(() => {
    const typing = () => /TEXTAREA|INPUT/.test(document.activeElement?.tagName ?? '')
    const down = (e: KeyboardEvent) => {
      if (typing() || e.metaKey || e.ctrlKey) return
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault()
      keys.current.add(e.code)
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.code)
    const clear = () => keys.current.clear()
    const all = { keydown: down, keyup: up, blur: clear }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f as EventListener)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f as EventListener) }
  }, [])
  useEffect(() => {
    const draw = () => lever.current?.draw()
    Object.assign(window, { signs: {
      run(ticks: number, held = '') {
        setStill(true)
        watch.current = null
        const on = (c: string) => Number(held.includes(c))
        for (let i = 0; i < ticks; i++) tick({ drive: on('w') - on('s'), lean: on('d') - on('a'), jump: !!on('_'), squeak: !!on('e') })
        draw()
      },
      goto(at: string | Spot) {
        run.current = typeof at === 'string' ? begin(at) : create(world, { ride: 'wheel', seed: 1, at })
        watch.current = null
        draw()
      },
      look(eye: Eye | null) { setStill(true); watch.current = eye; draw() },
      play() { setStill(false) },
      state: () => run.current, cost: () => lever.current?.cost(), world,
    } })
    if (still) draw()
  }, [world])
  const frame = (now: number): State => {
    const on = (a: string, b: string) => Number(keys.current.has(`Key${a}`) || keys.current.has(`Arrow${b}`))
    const input: Input = { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: keys.current.has('Space'), squeak: keys.current.has('KeyE') }
    if (still) return run.current
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    for (; time.current + TICK <= now; time.current += TICK) tick(input)
    return run.current
  }
  const eye = (w: World, s: State, shape: number): Eye => watch.current ?? eyeOf(w, s, shape)
  return <WorldView world={world} frame={frame} eye={eye} still={still} lever={lever}>
    {(s, shot: Shot) => {
      const card = cardOf(seen.current, world, shot)
      return <>
        <Shouts s={s} shot={shot} face={null} card={card} />
        <Bubbles s={s} shot={shot} face={null} card={card} talk={chatter(s)} />
        <Arrive seen={seen.current} s={s} w={world} />
      </>
    }}
  </WorldView>
}
