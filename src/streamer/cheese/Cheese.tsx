// Big Cheese on a page of its own: the world of Streamer Mode's last game over the whole window, and nothing of the desk it was made at.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildWorld } from '../world/land/build'
import { Breaks } from '../world/breaks'
import { TrashFoot } from '../world/isle/Trash'
import { PRESS } from '../world/isle/trashkeys'
import { create, eyeOf, step } from '../world/ride'
import type { Input, State, World } from '../world/types'
import { WorldView } from '../world/view'
import { pauseFoot } from './PauseFoot'
import { clip, fetchClip, type Tape } from './clip'
import { start } from './film'
import { cheese, shapeOf, type Rules } from './game'
import { handsOn } from './hands'
import { Buttons, Hints } from './Hints'
import { keep, kept, set, takeUp } from './save'
import { speakers } from './speakers'
import './page.css'

const TICK = 1000 / 60
/** So long at once it builds the island: whoever waits for the first picture has no use for a page that answers meanwhile, and what moves until then needs none of it. */
const SLICE = 40
/** Milliseconds between two savings. */
const SAVES = 2000

/** Lets the browser draw, and what waits have its turn: a timer would wait four milliseconds each time. */
const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => go()
  port2.postMessage(0)
})
async function built(level: number): Promise<World> {
  const work = buildWorld(cheese.maps!(level))
  for (;;) {
    const until = performance.now() + SLICE
    while (performance.now() < until) {
      const slice = work.next()
      if (slice.done) return slice.value
    }
    await rest()
  }
}

// It begins before React does.
const last = kept()
let island: { level: number; w: Promise<World> } = { level: last?.level ?? 0, w: built(last?.level ?? 0) }
const islandOf = (level: number): Promise<World> => {
  const same = cheese.maps!(level).id === cheese.maps!(island.level).id
  island = { level, w: same ? island.w : built(level) }
  return island.w
}

const rulesOf = (s: State): Rules => s.game as Rules
function begun(w: World, level: number, from?: State): State {
  const s = create(w, { seed: 2 + 2 * level, ride: 'wheel', at: from?.safe ?? start(w, shapeOf()), found: from?.found })
  s.game = cheese.begin(s, w, level, from && {})
  s.lit = true
  return s
}
function tick(w: World, s: State, i: Input): void {
  const r = rulesOf(s)
  const keys = cheese.input!(r, s, w, i)
  if (!cheese.holds!(r, s)) step(w, s, keys)
  cheese.step(r, s, w, keys)
}

export function Cheese() {
  const [on, setOn] = useState<{ w: World; level: number; s: State; run: number } | null>(null)
  const begin = useCallback((level: number, from: typeof last, hats: string[] = []): void => {
    void islandOf(level).then((w) => setOn((was) => {
      const fresh = (old?: State): State => begun(w, level, old)
      const s = takeUp(w, from, fresh, (t) => tick(w, t, {}))
      if (hats.length) Object.assign(s, { hats, found: hats, sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]) })
      return { w, level, s, run: (was?.run ?? 0) + 1 }
    }), failed)
  }, [])
  useEffect(() => begin(last?.level ?? 0, last), [begin])
  const again = useMemo(() => () => {
    // The button on the top was down: the next round is another one, and he keeps what he has on his head.
    const won = on && rulesOf(on.s).won
    begin(on ? on.level + Number(won) : 0, null, won ? on.s.found : [])
  }, [on, begin])
  // What breaks begins anew where he stood, and one sees no more of it than a blink.
  return on && <Breaks key={on.run} then={() => setOn({ ...on, s: begun(on.w, on.level, on.s), run: on.run + 1 })}><Play w={on.w} s={on.s} level={on.level} again={again} /></Breaks>
}

function Play({ w, s, level, again }: { w: World; s: State; level: number; again(): void }) {
  const box = useRef<HTMLDivElement>(null)
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [loud] = useState(speakers)
  const me = useRef({ time: 0, saved: 0, hands: null as ReturnType<typeof handsOn> | null })
  const r = rulesOf(s)
  const press = useCallback((key: string): void => {
    cheese.key!(rulesOf(s), key, s, w)
    clip()?.touched()
  }, [s, w])
  // While he shows what has just happened, everything waits.
  const [tape, setTape] = useState<Tape | null>(null)
  const shows = useRef(false)
  shows.current = tape !== null
  const film = useCallback((): void => {
    const last = clip()?.open()
    if (!last) return
    if (rulesOf(s).pause) press(PRESS.resume)
    setTape(last)
  }, [s, press])
  useEffect(() => () => clip()?.forget(), [s])
  const save = useCallback((): void => {
    // Nobody has touched him yet: whoever comes back sees the beginning again.
    if (!rulesOf(s).film || rulesOf(s).film!.woke) keep({ level, s })
  }, [s, level])
  useEffect(() => {
    const hands = handsOn(box.current!, { press, pause: () => press('p'), clip: film, open: () => shows.current || rulesOf(s).pause !== null, left: () => set.left, free: () => rulesOf(s).film?.woke === 0 })
    me.current.hands = hands
    const leave = (): void => { if (document.hidden) save() }
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('pagehide', save)
    return () => {
      hands.off()
      document.removeEventListener('visibilitychange', leave)
      window.removeEventListener('pagehide', save)
    }
  }, [s, press, save, film])
  useEffect(() => () => loud.close(), [loud])
  // For a script that plays it, and for the tools.
  useEffect(() => void Object.assign(window, { cheese: { state: () => s, world: w } }), [s, w])

  const frame = (now: number): State => {
    const m = me.current, i = m.hands?.read() ?? {}
    // The first one a quarter of a tick ahead: then one comes in each picture on a screen of 60 or of 120.
    if (!m.time || m.time < now - 200) m.time = now - TICK / 4
    while (m.time + TICK <= now) {
      m.time += TICK
      if (shows.current) continue
      tick(w, s, i)
      clip()?.remember(w, cheese, s, i)
    }
    m.hands?.shake(s)
    if (now - m.saved > SAVES) {
      m.saved = now
      save()
    }
    return s
  }
  const Foot = useMemo(() => pauseFoot({ again, next: () => (rulesOf(s).won ? level + 1 : null), film }), [again, s, level, film])
  const { Over } = cheese, Film = clip()?.Film
  return <div className="cheese" ref={box} data-left={set.left} data-film={!!r.film && !r.film.woke}>
    <TrashFoot.Provider value={Foot}>
      <WorldView world={w} frame={frame} eye={(_, now, shape) => eyeOf(w, now, shape, calm, (own) => cheese.eye!(rulesOf(now), now, w, own, shape))}
        look={(now) => ({ style: 'trash', ...cheese.look!(rulesOf(now), now, w) })} sound={() => (shows.current ? null : loud.out())} drawn={first}
        more={(sink, now, shot) => cheese.draw!(rulesOf(now), sink, now, w, shot)} him={(sink, now, shot) => cheese.hero!(rulesOf(now), sink, now, w, shot)}>
        {(now, shot, look) => <>
          {Over && <Over r={rulesOf(now)} s={now} w={w} shot={shot} look={look} press={press} />}
          <Hints r={rulesOf(now)} s={now} shot={shot} />
          {!tape && <Buttons r={rulesOf(now)} press={press} squeak={() => me.current.hands?.squeak()} film={film} />}
        </>}
      </WorldView>
      {tape && Film && <Suspense fallback={null}><Film tape={tape} close={() => setTape(null)} sound={loud.out} /></Suspense>}
    </TrashFoot.Provider>
  </div>
}

let boot = document.getElementById('boot')
/** The first picture is there. */
function first(): void {
  if (!boot) return
  const it = boot
  boot = null
  it.dataset.gone = ''
  performance.mark('cheese:first')
  window.setTimeout(() => void fetchClip().catch(() => {}), 1500)
  window.setTimeout(() => it.remove(), 700)
}
/** It cannot be: said in front of the one who rolls and rolls. */
function failed(): void {
  if (!boot) return
  boot.insertAdjacentHTML('beforeend', '<p>It did not load.<br><button onclick="location.reload()">Again</button></p>')
}
