// ?game=streamer&only=world: the open world alone, and the tools to look at it while one builds.
//   &map=island  &ride=wheel|wagon|card|racer|stunt|family  &at=<spot>  &look=<spot|above|map>  &style=trash|1985|...  &finish=trail:0.3,rally:0  &bugs=...  &seed=7  &bot=1 the autopilot
//   &play=bigCheese a game with its rules (games/index.ts), &level=2  &kept=<JSON> what its last playtest has left it
//   &mute=1 without sound
//   &w=1054&h=593 the window on the desk, with the streamer's face over its corner  &bare=1 the picture alone  &still=1 only when asked
// F lets the eye go: W A S D, Q and E down and up, the pointer turns it. M is the map. R begins again. C is the film of the last forty seconds (film/).
// From a script, much faster than real time: world.run(ticks, 'wd' or 'bot'), world.look('plate'), world.look(3) the eye one plays with but three times as near to him, world.goto('coast'), world.state(), world.cost(), world.map().
// goto, look and run stop the page's own time, and a page that stands still paints each picture many times over: whoever measures pictures a second calls world.play() after them, or he measures that.
import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { buildWorld } from './land/build'
import { rest } from './land/rest'
import { cursorOf, hunt, tries } from './isle/cursor'
import { HANDS, rides, type Skill } from './isle/cursor/riders'
import { send } from './isle/first'
import { typeInside } from './isle/machine'
import { open as opens, tells, type How } from './isle/story'
import { flying, mapEye, spotEye, type Fly } from './land/eyes'
import { pilot } from './land/pilot'
import { climbs } from './places/heap/way/hands'
import { ownOut } from './noise/own'
import { start as pageStart } from '../cheese/film'
import { along, LONG } from './places/ring/road'
import { fetchRivals } from './places/runner/rival'
import { create, eyeOf, step } from './ride'
import { CarPanel } from './ride/carfeel'
import { FeelPanel, readFeel } from './ride/feel'
import { Film, open as openFilm, remember, Ribbon, touched, type Tape } from './film'
import { GAMES } from './games'
import { MAPS } from './maps'
import type { Eye, Game, Input, Look, MapDef, Shot, Spot, State, Style, World, V3 } from './types'
import { WorldView, type Lever } from './view'
import { CHECKED } from './draw/reading'
import { listens } from './signs/names'

const query = new URLSearchParams(location.search)
const STYLES: Style[] = ['trash', '1985', 'card', 'toy', 'sunset', 'storm', 'grey', 'alp']
const TICK = 1000 / 60
const RIDES = ['wheel', 'wagon', 'card', 'racer', 'stunt', 'family'] as const
const ride = RIDES.find((r) => r === query.get('ride')) ?? 'wheel'
// &signs=1 for whoever checks what is written (scripts/signs.mjs): world.signs() says what is written where, and none of it is the one that is read.
if (query.get('signs')) {
  listens()
  CHECKED.on = true
}
const num = (key: string): number | undefined => (query.get(key) ? Number(query.get(key)) : undefined)
const pairs = (text: string | null): Record<string, number> =>
  Object.fromEntries((text ?? '').split(',').filter(Boolean).map((p) => [p.split(':')[0], Number(p.split(':')[1] ?? 1)]))

/** 'wd' or 'w space': the keys as an input. */
function typed(keys: string | Input = ''): Input {
  if (typeof keys !== 'string') return keys
  const k = keys.toLowerCase().replace('space', '_')
  const has = (c: string) => Number(k.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

/** Builds a map a slice a frame, and says how long it took and how long its longest slice was. */
function useWorld(map: MapDef): { world: World | null; built: { all: number; longest: number; slices: number } } {
  const [world, setWorld] = useState<World | null>(null)
  const built = useRef({ all: 0, longest: 0, slices: 0 })
  useEffect(() => {
    let gone = false
    const work = buildWorld(map)
    built.current = { all: 0, longest: 0, slices: 0 }
    setWorld(null)
    const go = () => {
      if (gone) return
      const from = performance.now()
      const slice = work.next()
      const took = performance.now() - from
      const b = built.current
      Object.assign(b, { all: b.all + took, longest: Math.max(b.longest, took), slices: b.slices + 1 })
      if (slice.done) setWorld(slice.value)
      else void rest().then(go)
    }
    go()
    return () => { gone = true }
  }, [map])
  return { world, built: built.current }
}

/** A number: the eye one plays with, so many times as near to him. */
type Seen = 'behind' | 'fly' | 'map' | Eye | number

const asked: (() => Promise<Game>) | undefined = GAMES[query.get('play') ?? '']
const level = num('level') ?? 0

export default function WorldPart() {
  const [game, setGame] = useState<Game | null>(null)
  useEffect(() => { void asked?.().then((g) => setGame(g)) }, [])
  return <main className="world-page">{asked && !game ? <p>The game is being fetched</p> : <Island game={game} />}</main>
}

function Island({ game }: { game: Game | null }) {
  const [id, setId] = useState(() => (MAPS[query.get('map') ?? ''] ? query.get('map')! : 'island'))
  const { world, built } = useWorld(game ? game.maps?.(level) ?? game.map : MAPS[id])
  return world ? <Stage key={id} world={world} built={built} game={game} setMap={setId} /> : <p>The world is being built</p>
}

function Stage({ world, built, game, setMap }: { world: World; built: object; game: Game | null; setMap(id: string): void }) {
  const spotOf = (name: string | null): Spot => (name && world.spots[name]) || (query.get('play') === 'cheese' ? pageStart(world, innerWidth / innerHeight) : world.spots.start)
  const bugs = (query.get('bugs') ?? '').split(',').filter(Boolean)
  // The sliders of the feel (ride/feel.tsx): open from the start in the park.
  const [feel, setFeel] = useState(() => readFeel(query.get('feel')))
  const [feels, setFeels] = useState(world.map.id === 'park')
  const set = useRef(feel)
  const run = useRef<State>(null as unknown as State)
  const fresh = (at: Spot, from?: State): State => {
    const was = from?.ride.kind === 'car' ? from.ride : null
    const s = create(world, { ride: was?.model ?? (game && !query.get('ride') ? game.ride : ride), seed: from?.seed ?? num('seed') ?? 1, bugs: from?.bugs ?? bugs, at, found: (query.get('hats') ?? '').split(',').filter(Boolean) })
    if (was?.feel) Object.assign(s.ride, { feel: was.feel })
    s.feel = set.current
    if (query.get('finish')) s.finish = pairs(query.get('finish'))
    if (game) s.game = game.begin(s, world, level, query.get('kept') ? JSON.parse(query.get('kept')!) : undefined)
    return s
  }
  if (!run.current) run.current = fresh(spotOf(query.get('at')))
  /** One tick: the engine, and the game's own rules round it. */
  const go = (keys: Input): void => {
    const s = run.current
    const input = game?.input?.(s.game, s, world, keys) ?? keys
    if (!game?.holds?.(s.game, s)) step(world, s, input)
    game?.step(s.game, s, world, input)
    remember(world, game, s, keys)
  }
  const [film, setFilm] = useState<Tape | null>(null)
  const clip = () => setFilm(openFilm())
  const seen = useRef<Seen>('behind')
  const forced = useRef<Partial<Look>>({})
  const fly = useRef<Fly>({ at: [0, 40, 300], yaw: Math.PI / 2, pitch: -0.2 })
  const held = useRef(new Set<string>())
  const time = useRef(0)
  const lever = useRef<Lever | null>(null)
  const auto = useRef(pilot())
  // Sound opens with the first key; &mute=1 is without. On this page one hears the autopilot too.
  const [loud] = useState(ownOut)
  useEffect(() => () => loud.close(), [loud])
  const hands = (): Input => (game ? game.bot(run.current.game, run.current, world) : auto.current(world, run.current))
  const [bot, setBot] = useState(query.get('bot') === '1')
  const [still, setStill] = useState(query.get('still') === '1')
  const [open, setOpen] = useState(false)
  const [named, setNamed] = useState(false)
  const [look, setLook] = useState<Look>({ style: STYLES.find((s) => s === query.get('style')) ?? (game?.style === 'alp' || world.map.lays ? 'alp' : 'trash'), finish: pairs(query.get('finish')) })
  const bare = query.get('bare') === '1'
  const [w, h] = [num('w'), num('h')]
  const face = w && h && !bare ? { x: w * 0.7875, y: h * 0.533, w: w * 0.2125, h: h * 0.467 } : null

  const watch = useCallback((to: Seen | string | null) => {
    if (to === 'map' || to === 'above') setNamed(true)
    else setNamed(false)
    if (typeof to === 'string' && to !== 'behind' && to !== 'fly' && to !== 'map') {
      const name = to
      seen.current = name === 'above' ? 'map' : world.spots[name] ? spotEye(world, world.spots[name]) : 'behind'
    } else seen.current = (to as Seen) ?? 'behind'
  }, [world])

  const goto = useCallback((name: string | Spot) => {
    const at = typeof name === 'string' ? spotOf(name) : name
    run.current = fresh(at, run.current)
    seen.current = 'behind'
    setNamed(false)
  }, [world])

  useEffect(() => {
    if (query.get('look')) watch(query.get('look'))
    const draw = () => lever.current?.draw()
    const door = {
      run(ticks: number, keys?: string | Input) {
        setStill(true)
        if (seen.current === 'map') watch('behind')
        for (let i = 0; i < ticks; i++) {
          go(keys === 'bot' ? hands() : keys === 'climb' ? climbs(run.current) ?? { drive: 1 } : typeof keys === 'string' && keys in HANDS ? rides(run.current, keys as Skill) : typed(keys))
          // The eye goes along as it does for whoever plays, though no picture is drawn: one at the end of a long run had shown a camera nobody ever sees, and seven testers took that for a fault.
          if (i % 2 && seen.current === 'behind') own(world, run.current, (w || innerWidth) / (h || innerHeight))
        }
        draw()
        return run.current.ride.at.map((v) => Math.round(v * 10) / 10)
      },
      look(to: Seen | string | null) {
        setStill(true)
        watch(to)
        draw()
      },
      goto(to: string | Spot) {
        setStill(true)
        goto(to)
        draw()
      },
      map() { door.look('map') },
      play() { setStill(false) },
      state: () => run.current,
      /** The arrow, now: `hunt()` it is after him, `arrow('menu')` it does that before him (isle/cursor). */
      ring: (s: number, way: 1 | -1) => { const p = along(s % LONG); return { ...p, yaw: way > 0 ? p.yaw : p.yaw + Math.PI } },
      hunt: () => hunt(cursorOf(run.current)!, run.current),
      arrow: (kind: Parameters<typeof tries>[3]) => tries(cursorOf(run.current)!, run.current, world, kind),
      /** Something comes to him, now (isle/first): 'ball', 'car', 'chick', 'coin', 'kite', 'scruff'. */
      comes: (kind: Parameters<typeof send>[2]) => send(run.current, world, kind),
      /** Somebody's ride out of an address (places/runner/rival): he stands at the top of the road, and beside him the one who has sent it. And without one: all there is to that. */
      sent: async (code?: string) => {
        const all = await fetchRivals()
        if (code) all?.meets(run.current, code)
        return code ? !!all : all
      },
      cost: () => ({ ...lever.current?.cost(), built }),
      /** Every program of the painter's, made at once: what the card has against any of them. */
      programs: () => lever.current!.tries(),
      signs: () => lever.current!.signs(),
      /** The hands beside the page, with the Rust in them (rust/crew.ts): `(await world.crew()).tell('holds', null)`. */
      crew: async () => (await import('./rust/crew')).crew(),
      /** How far the light is that comes back from everything (draw/alp/bounce/); `world.bounce(false)`: without it, as before; `world.bounce(true, 30)`: on with it for so many seconds, without drawing, or until all of it is there; `strong`: another strength; `plays`: in such small steps as in play, sixty a second, and with `&bounce=again` from the beginning. */
      async bounce(on?: boolean, seconds = 0, strong?: V3, plays = false) {
        const { BOUNCE } = await import('./draw/alp/bounce')
        if (strong) BOUNCE.strong = strong
        if (plays) BOUNCE.again?.()
        if (on !== undefined) BOUNCE.off = !on
        for (const end = performance.now() + seconds * 1000; performance.now() < end && !(BOUNCE.is() as { good?: number }).good; await new Promise((r) => setTimeout(r, plays ? 16 : 10))) BOUNCE.on(plays)
        return BOUNCE.is()
      },
      /** The soft dark where two things meet (draw/alp/contact.ts): `world.contact(false)` is the alp without it, as it was before; `'alone'` shows that and nothing else. */
      async contact(on: boolean | 'alone' = true) { Object.assign((await import('./draw/alp/contact')).CONTACT, { off: !on, alone: on === 'alone' }) },
      /** With nothing written on it, or with everything again. */
      blank: (on = true) => { CHECKED.blank = on },
      /** Another light than the one that is here: `world.light({ fine: true, weather: { sun: [0, 1, 0] } })`. */
      light: (to: Partial<Look> = {}) => { forced.current = to },
      /** The window over the mountain, now, and what the arrow does with it (isle/story): 'first', 'twice', 'waits', 'cross', 'three', 'end'. */
      tell: (how?: How) => opens(tells(run.current), run.current, how),
      world,
    }
    Object.assign(window, { world: door })
    if (still) draw()
    return () => { Reflect.deleteProperty(window, 'world') }
  }, [world])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (e.repeat || typeInside(run.current, e.key)) return
      game?.key?.(run.current.game, e.key, run.current, world)
      touched()
      if (e.code === 'KeyC') clip()
      if (e.code === 'KeyR') goto(query.get('at') ?? 'start')
      if (e.code === 'KeyM') watch(seen.current === 'map' ? 'behind' : 'map')
      if (e.code === 'KeyF') {
        if (seen.current !== 'fly') {
          const from = eyeOf(world, run.current)
          fly.current = { at: from.at, yaw: run.current.ride.yaw, pitch: -0.15 }
        }
        watch(seen.current === 'fly' ? 'behind' : 'fly')
      }
    }
    const up = (e: KeyboardEvent) => { held.current.delete(e.code) }
    const clear = () => held.current.clear()
    const move = (e: PointerEvent) => {
      if (seen.current !== 'fly' || !e.buttons) return
      fly.current.yaw -= e.movementX * 0.004
      fly.current.pitch = Math.max(-1.5, Math.min(1.5, fly.current.pitch - e.movementY * 0.004))
    }
    const all = { keydown: down, keyup: up, blur: clear, pointermove: move }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f as EventListener)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f as EventListener) }
  }, [world, goto, watch])

  const frame = (now: number): State => {
    const k = held.current
    const on = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    if (seen.current === 'fly') flying(fly.current, k)
    const keys: Input = seen.current === 'fly' ? {} : { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: k.has('Space'),
      squeak: k.has('KeyE') }
    if (still || film) return run.current
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      go(bot ? hands() : keys)
    }
    return run.current
  }
  const own = (wd: World, s: State, wide: number): Eye => {
    return eyeOf(wd, s, wide, false, game?.eye && ((from) => game.eye!(s.game, s, wd, from, wide)))
  }
  const nearer = (e: Eye, s: State, k: number): Eye => {
    const [x, y, z] = s.fall?.him.at ?? s.ride.at
    return { ...e, aim: [x, y + (s.fall ? 0.3 : 2.5), z], wide: 2 * Math.atan(Math.tan(e.wide / 2) / k) }
  }
  const eye = (wd: World, s: State, wide: number): Eye =>
    typeof seen.current === 'number' ? nearer(own(wd, s, wide), s, seen.current) : seen.current === 'behind' ? own(wd, s, wide) : seen.current === 'map' ? mapEye(wd, wide)
      : seen.current === 'fly' ? { at: fly.current.at, aim: ahead(fly.current), up: [0, 1, 0], wide: 0.95 } : seen.current

  return <>
    <div className="world-stage" style={{ width: w, height: h, '--face-r': `${face?.w ?? 0}px` } as CSSProperties}>
      <WorldView world={world} frame={frame} eye={eye} still={still} lever={lever}
        look={(s, wide) => ({ ...look, ...(seen.current === 'map' ? { weather: { ...world.map.weather, haze: [1e5, 2e5], clouds: 0 } } : game?.look?.(s.game, s, world, wide)), ...forced.current, face })}
        sound={query.get('mute') === '1' ? undefined : loud.out} hear={game?.hear && ((s) => game.hear!(s.game, s, world))}
        more={game?.draw && ((sink, s, shot) => game.draw!(s.game, sink, s, world, shot))}
        him={game?.hero && ((sink, s, shot) => game.hero!(s.game, sink, s, world, shot))}>
        {(s, shot, drawn) => <>
          {game?.Over && seen.current === 'behind' && <game.Over r={s.game} s={s} w={world} shot={shot} look={drawn} press={(k) => game.key?.(s.game, k, s, world)} />}
          {named && <Names world={world} shot={shot} />}
        </>}
      </WorldView>
      {face && <div className="world-face" />}
      <div data-low={world.map.level ? true : undefined} style={{ position: 'absolute', left: 14, ...(world.map.level ? { bottom: 16 } : { top: 14 }) }}><Ribbon press={clip} /></div>
    </div>
    {film && <Suspense fallback={null}><Film tape={film} close={() => { held.current.clear(); setFilm(null) }} sound={query.get('mute') === '1' ? undefined : loud.out} /></Suspense>}
    {!bare && <aside>
      <div className="world-row">
        {run.current.ride.kind === 'wheel' && <button aria-expanded={feels} onClick={(e) => { setFeels(!feels); setOpen(false); e.currentTarget.blur() }}>Feel</button>}
        <button aria-expanded={open} onClick={(e) => { setOpen(!open); setFeels(false); e.currentTarget.blur() }}>World</button>
      </div>
      {feels && <FeelPanel feel={feel} set={(f) => { setFeel(f); run.current.feel = set.current = f }} />}
      {open && <div className="world-panel">
        {run.current.ride.kind === 'car' && <CarPanel s={run.current} />}
        <h2>Map</h2>
        <div className="world-row">{Object.keys(MAPS).map((m) => <button key={m} aria-pressed={m === world.map.id} onClick={() => setMap(m)}>{m}</button>)}</div>
        <h2>Go to</h2>
        <div className="world-row">{Object.keys(world.spots).map((s) => <button key={s} onClick={(e) => { goto(s); e.currentTarget.blur() }}>{s}</button>)}</div>
        <h2>Look</h2>
        <div className="world-row">{(['behind', 'fly', 'map'] as const).map((s) => <button key={s} onClick={(e) => { watch(s); e.currentTarget.blur() }}>{s}</button>)}</div>
        <h2>Hands</h2>
        <div className="world-row"><button aria-pressed={bot} onClick={(e) => { setBot(!bot); e.currentTarget.blur() }}>the autopilot rolls</button></div>
        <h2>Style</h2>
        <div className="world-row">{STYLES.map((s) => <button key={s} aria-pressed={look.style === s} onClick={() => setLook({ ...look, style: s })}>{s}</button>)}</div>
        <h2>How finished</h2>
        {world.map.places.map((p) => <label key={p.id}>{p.id}
          <input type="range" min={0} max={1} step={0.05} value={look.finish?.[p.id] ?? 1}
            onChange={(e) => setLook({ ...look, finish: { ...look.finish, [p.id]: Number(e.target.value) } })} />
          <output>{(look.finish?.[p.id] ?? 1).toFixed(2)}</output></label>)}
      </div>}
    </aside>}
  </>
}

const ahead = ({ at, yaw, pitch }: Fly): Eye['aim'] =>
  [at[0] + Math.cos(yaw) * Math.cos(pitch) * 30, at[1] + Math.sin(pitch) * 30, at[2] - Math.sin(yaw) * Math.cos(pitch) * 30]

/** On the map: every place and every spot by its name. */
function Names({ world, shot }: { world: World; shot: Shot }) {
  return <>{Object.entries(world.spots).map(([name, { at }]) => {
    const p = shot.see(at)
    return p && <span key={name} className="world-name" data-kind={name.includes('.') ? 'spot' : 'place'}
      style={{ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` }}>{name.includes('.') ? name.split('.')[1] : name}</span>
  })}</>
}
