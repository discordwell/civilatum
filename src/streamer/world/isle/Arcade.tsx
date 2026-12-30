import { useEffect, useRef, useState } from 'react'
import type { Out } from '../../../ui/audio/synth'
import { Breaks } from '../breaks'
import { GAMES } from '../games'
import { buildWorld } from '../land/build'
import { create, eyeOf } from '../ride'
import { mend } from '../saved'
import { Cap, useHands } from '../hands'
import type { Game, Look, State, World } from '../types'
import { WorldView } from '../view'
import { played, stepOut, type MachineMe } from './machine'
import { stepRound } from './round'

// In the machine: the deleted game itself, on the glass. It is fetched while one still looks at the screen of the machine. Its goal or
// Esc, and one stands on the buttons again. It counts for nothing.
// The round is a part of the island's state (MachineMe.round) and goes on tick by tick with it (round.ts).

interface Props { s: State; look: Look; sound?: () => Out | null; talking?: boolean }
interface Shelf { which: string; game: Game; w: World }

/** After so many milliseconds a frame does not begin another slice of the map: each may take twelve (land/build.ts). */
const SLICE = 3
/** The game he plays in there, while he does: back from a look at another window he need not wait for it again. */
let shelf: Shelf | null = null

export default function Arcade({ s, look, sound, talking }: Props) {
  const at = played(s)
  // The autopilot looks at the screen and rolls on: it plays nothing in there. And what breaks in there puts him out again.
  return at && !s.auto ? <Breaks key={at.game + at.me.coins} then={() => stepOut(s)}>
    <Inside name={at.game} me={at.me} outer={s} look={look} sound={sound} talking={talking} />
  </Breaks> : null
}

function Inside({ name, me, outer, look, sound, talking }: Omit<Props, 's'> & { name: string; me: MachineMe; outer: State }) {
  const [g, setG] = useState<Shelf | null>(null)
  useEffect(() => {
    let gone = false
    Object.assign(me, { open: true, covers: false })
    outer.inside = true
    fetched(name, me.wins, () => gone).then((got) => {
      if (!got || !me.open) return
      const { game, w } = (shelf = got)
      const s = create(w, { ride: game.ride, seed: outer.seed + me.coins })
      if (outer.names) s.names = outer.names
      s.game = game.begin(s, w, me.wins)
      if (me.round?.map === w.map.id) mend(w, me.round, s)
      else me.round = s
      setG(got)
    }, () => stepOut(outer))
    return () => {
      gone = true
      if (!me.open) shelf = null
    }
  }, [])
  return g && me.round ? <Screen g={g} s={me.round} me={me} outer={outer} look={look} sound={sound} talking={talking} /> : null
}

async function fetched(name: string, level: number, gone: () => boolean): Promise<Shelf | null> {
  const which = `${name} ${level}`
  if (shelf?.which === which) return shelf
  const game = await GAMES[name]!()
  const work = buildWorld(game.maps?.(level) ?? game.map)
  for (;;) {
    const from = performance.now()
    let slice = work.next()
    while (!slice.done && performance.now() - from < SLICE) slice = work.next()
    if (gone()) return null
    if (slice.done) return { which, game, w: slice.value }
    await new Promise((r) => requestAnimationFrame(r))
  }
}

function Screen({ g: { game, w }, s, me, outer, look, sound, talking }: Omit<Props, 's'> & { g: Shelf; s: State; me: MachineMe; outer: State }) {
  // Until its first picture is there one goes on looking at the machine.
  const [on, setOn] = useState(false)
  /** The island's tick it has come to. */
  const ran = useRef<number | null>(null)
  const won = useRef(0)
  const frame = (): State => {
    if (ran.current === null) {
      ran.current = outer.tick
      me.typed = []
      me.covers = true
      setOn(true)
    }
    for (const key of me.typed.splice(0)) game.key?.(s.game, key, s, w)
    for (; ran.current < outer.tick; ran.current++) {
      stepRound(game, w, s, outer)
      if (!won.current && game.goal(s.game, s).done) won.current = s.tick
      if (won.current && s.tick - won.current > (game.linger ?? 3) * 60) {
        stepOut(outer, true)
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
    <Way out={() => stepOut(outer)} />
  </div>
}

/** Out of it: a key, or a button for whoever has none. */
function Way({ out }: { out(): void }) {
  return useHands() === 'keys' ? <p className="arcade-esc"><kbd>Esc</kbd></p> : <button type="button" className="arcade-esc" onClick={out} aria-label="Leave this game"><Cap k="Esc" /></button>
}
