// Big Cheese on a page of its own: the world of Streamer Mode's last game over the whole window, and nothing of the desk it was made at.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { buildWorld } from '../world/land/build'
import { Breaks } from '../world/breaks'
import { TrashFoot } from '../world/isle/Trash'
import { PRESS } from '../world/isle/trashkeys'
import { eyeOf } from '../world/ride'
import { meOf } from '../world/places/runner/rival/state'
import type { State, World } from '../world/types'
import { WorldView } from '../world/view'
import { pauseFoot } from './PauseFoot'
import { clip, fetchClip, type Tape } from './clip'
import { cheese } from './game'
import { handsOn } from './hands'
import { Buttons, Hints } from './Hints'
import { asked, fetchPost, fetchSoon, post } from './letters'
import { begun, rulesOf, tick } from './run'
import { forget, keep, kept, set, takeUp } from './save'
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
if (asked()) void fetchPost().catch(() => {})
let island: { level: number; w: Promise<World> } = { level: last?.level ?? 0, w: built(last?.level ?? 0) }
const islandOf = (level: number): Promise<World> => {
  const same = cheese.maps!(level).id === cheese.maps!(island.level).id
  island = { level, w: same ? island.w : built(level) }
  return island.w
}

export function Cheese() {
  const [on, setOn] = useState<{ w: World; level: number; s: State; run: number } | null>(null)
  const begin = useCallback((level: number, from: typeof last, hats: string[] = [], sent = ''): void => {
    void Promise.all([islandOf(level), sent && fetchSoon()]).then(([w]) => setOn((was) => {
      const fresh = (old?: State): State => begun(w, level, old)
      const s = (sent && post()?.visits(w, level, from, sent)) || takeUp(w, from, fresh, (t) => tick(w, t, {}))
      if (hats.length) Object.assign(s, { hats, found: hats, sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]) })
      return { w, level, s, run: (was?.run ?? 0) + 1 }
    }), failed)
  }, [])
  useEffect(() => begin(last?.level ?? 0, last, [], asked()), [begin])
  // Somebody has pasted another one over it, and the page stays where it is.
  useEffect(() => {
    const another = (): void => { if (on && asked()) begin(on.level, on, [], asked()) }
    window.addEventListener('hashchange', another)
    return () => window.removeEventListener('hashchange', another)
  }, [on, begin])
  const again = useMemo(() => () => {
    // The button on the top was down: the next round is another one, and he keeps what he has on his head.
    const won = on && rulesOf(on.s).won
    begin(on ? on.level + Number(won) : 0, null, won ? on.s.found : [])
  }, [on, begin])
  // What breaks begins anew where he stood, and one sees no more of it than a blink. What goes on breaking had better begin from the beginning.
  const broke = useRef<number[]>([])
  const then = (): void => {
    broke.current = [...broke.current.filter((t) => performance.now() - t < 15000), performance.now()]
    if (!on || broke.current.length > 3) return sorry('It broke.', forget)
    setOn({ ...on, s: begun(on.w, on.level, on.s), run: on.run + 1 })
  }
  return on && <Breaks key={on.run} then={then}><Play w={on.w} s={on.s} level={on.level} again={again} /></Breaks>
}

function Play({ w, s, level, again }: { w: World; s: State; level: number; again(): void }) {
  const box = useRef<HTMLDivElement>(null)
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [loud] = useState(speakers)
  const me = useRef({ time: 0, saved: 0, hands: null as ReturnType<typeof handsOn> | null })
  const press = useCallback((key: string): void => {
    if (/^l$/i.test(key) && !rulesOf(s).pause && post()?.send(s)) return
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

  const mark = (name: 'film' | 'left', on: boolean): void => {
    const it = box.current!.dataset
    if (it[name] !== String(on)) it[name] = String(on)
  }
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
    // With each picture: this component is drawn once a run, and page.css goes by these.
    const { film } = rulesOf(s)
    mark('film', (!!film && !film.woke) || !!meOf(s)?.other?.opened)
    mark('left', set.left)
    if (now - m.saved > SAVES) {
      m.saved = now
      save()
    }
    return s
  }
  const Foot = useMemo(() => pauseFoot({ again, next: () => (rulesOf(s).won ? level + 1 : null), film }), [again, s, level, film])
  const { Over } = cheese, Film = clip()?.Film
  return <div className="cheese" ref={box}>
    <TrashFoot.Provider value={Foot}>
      <WorldView world={w} frame={frame} eye={(_, now, shape) => eyeOf(w, now, shape, calm, (own) => cheese.eye!(rulesOf(now), now, w, own, shape))}
        look={(now) => ({ style: 'trash', ...cheese.look!(rulesOf(now), now, w) })} sound={() => (shows.current ? null : loud.out())} drawn={first} hurry
        more={(sink, now, shot) => cheese.draw!(rulesOf(now), sink, now, w, shot)} him={(sink, now, shot) => cheese.hero!(rulesOf(now), sink, now, w, shot)}>
        {(now, shot, look) => <>
          {Over && <Over r={rulesOf(now)} s={now} w={w} shot={shot} look={look} press={press} />}
          <Hints r={rulesOf(now)} s={now} shot={shot} />
          {!tape && !rulesOf(now).pause && sends(now)}
          {!tape && <Buttons r={rulesOf(now)} press={press} squeak={() => me.current.hands?.squeak()} film={film} />}
        </>}
      </WorldView>
      {tape && Film && <Suspense fallback={null}><Film tape={tape} close={() => setTape(null)} sound={loud.out} /></Suspense>}
    </TrashFoot.Provider>
  </div>
}

/** Asked with each picture: what it is fetched with comes after the first one, and the page itself is drawn once a run. */
const sends = (s: State): ReactNode => {
  const Send = post()?.Send
  return Send && <Send s={s} />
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
  window.setTimeout(() => void fetchPost().catch(() => {}), 2500)
  window.setTimeout(() => it.remove(), 700)
}
/** It cannot be: said over everything, with the one thing to do about it. */
function sorry(words: string, first = (): void => {}): void {
  const p = document.createElement('p'), again = document.createElement('button')
  p.className = 'sorry'
  again.textContent = 'Again'
  again.onclick = () => {
    first()
    location.reload()
  }
  p.append(words, document.createElement('br'), again)
  document.body.append(p)
}
const failed = (): void => sorry('It did not load.')
if (!('WebGL2RenderingContext' in window)) sorry('This browser cannot draw it. A newer one can.')
