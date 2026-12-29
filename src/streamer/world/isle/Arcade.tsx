import { useEffect, useRef, useState } from 'react'
import type { Out } from '../../../ui/audio/synth'
import { GAMES } from '../games'
import { buildWorld } from '../land/build'
import { create, eyeOf, step } from '../ride'
import type { Game, Input, Look, State, World } from '../types'
import { WorldView } from '../view'
import { played, type MachineMe } from './machine'

// In the machine: the deleted game itself, on the glass. It is fetched while one still looks at the screen of the machine. Its goal or
// Esc, and one stands on the buttons again. It counts for nothing.

interface Props { s: State; look: Look; sound?: () => Out | null; talking?: boolean }
interface Loaded { game: Game; w: World; s: State }

const TICK = 1000 / 60
/** After so many milliseconds a frame does not begin another slice of the map: each may take twelve (land/build.ts). */
const SLICE = 3

export default function Arcade({ s, look, sound, talking }: Props) {
  const at = played(s)
  // The autopilot looks at the screen and rolls on: it plays nothing in there.
  return at && !s.auto ? <Inside key={at.game + at.me.coins} name={at.game} me={at.me} outer={s} look={look} sound={sound} talking={talking} /> : null
}

function Inside({ name, me, outer, look, sound, talking }: Omit<Props, 's'> & { name: string; me: MachineMe; outer: State }) {
  const [g, setG] = useState<Loaded | null>(null)
  useEffect(() => {
    let gone = false
    me.open = true
    outer.inside = true
    void (async () => {
      const game = await GAMES[name]!()
      const work = buildWorld(game.maps?.(me.wins) ?? game.map)
      for (;;) {
        const from = performance.now()
        let slice = work.next()
        while (!slice.done && performance.now() - from < SLICE) slice = work.next()
        if (gone) return
        if (slice.done) {
          const w = slice.value
          const s = create(w, { ride: game.ride, seed: outer.seed + me.coins })
          if (outer.names) s.names = outer.names
          s.game = game.begin(s, w, me.wins)
          return setG({ game, w, s })
        }
        await new Promise((r) => requestAnimationFrame(r))
      }
    })().catch(() => leave())
    return () => { gone = true }
  }, [])
  const leave = (won = false): void => {
    // Once: its last picture is still there for a frame, and would win again.
    if (!me.open) return
    outer.inside = false
    Object.assign(me, { open: false, covers: false, wins: me.wins + Number(won) })
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') leave()
    }
    // On the way down: the Roblox window lets no Esc through to the desk, which would pause the stream.
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [])
  return g ? <Screen g={g} look={look} sound={sound} talking={talking} drawn={() => { me.covers = true }} leave={leave} /> : null
}

function Screen({ g: { game, w, s }, look, sound, talking, drawn, leave }: Omit<Props, 's'> & { g: Loaded; drawn(): void; leave(won: boolean): void }) {
  const held = useRef(new Set<string>())
  // Until its first picture is there one goes on looking at the machine.
  const [on, setOn] = useState(false)
  const time = useRef(0)
  const won = useRef(0)
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      held.current.add(e.key.length === 1 ? e.key.toLowerCase() : e.key)
      if (!e.repeat && e.key !== 'Escape') game.key?.(s.game, e.key, s, w)
    }
    const up = (e: KeyboardEvent): void => void held.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const clear = (): void => held.current.clear()
    const all = { keydown: down, keyup: up, blur: clear }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f as EventListener)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f as EventListener) }
  }, [])
  const keys = (): Input => {
    const on = (...k: string[]): number => Number(k.some((one) => held.current.has(one)))
    return { drive: on('w', 'ArrowUp') - on('s', 'ArrowDown'), lean: on('d', 'ArrowRight') - on('a', 'ArrowLeft'), jump: !!on(' '), squeak: !!on('e') }
  }
  const frame = (now: number): State => {
    if (!time.current) {
      drawn()
      setOn(true)
    }
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      const i = keys()
      const input = game.input?.(s.game, s, w, i) ?? i
      if (!game.holds?.(s.game, s)) step(w, s, input)
      game.step(s.game, s, w, input)
      if (!won.current && game.goal(s.game, s).done) won.current = s.tick
      if (won.current && s.tick - won.current > (game.linger ?? 3) * 60) {
        leave(true)
        break
      }
    }
    return s
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const { Over } = game
  return <div className="arcade" data-on={on}>
    <WorldView world={w} frame={frame} eye={(_, now, wide) => eyeOf(w, now, wide, calm, game.eye && ((own) => game.eye!(now.game, now, w, own, wide)))}
      look={(now, wide) => ({ style: game.style, face: look.face, ...game.look?.(now.game, now, w, wide) })} sound={sound} talking={talking}
      more={game.draw && ((sink, now, shot) => game.draw!(now.game, sink, now, w, shot))} him={game.hero && ((sink, now, shot) => game.hero!(now.game, sink, now, w, shot))}
      hear={game.hear && ((now) => game.hear!(now.game, now, w))}>
      {(now, shot, seen) => Over && <Over r={now.game} s={now} w={w} shot={shot} look={seen} press={(k) => game.key?.(now.game, k, now, w)} />}
    </WorldView>
    <p className="arcade-esc"><kbd>Esc</kbd></p>
  </div>
}
