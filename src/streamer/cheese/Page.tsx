// Big Cheese on a page of its own: one of its two games (edition.ts) over the whole window, and nothing of the desk they were made at.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Breaks } from '../world/breaks'
import { PRESS } from '../world/isle/trashkeys'
import { hands } from '../world/hands'
import { eyeOf } from '../world/ride'
import { CANNOT } from '../world/sorry'
import type { Shot, State, World } from '../world/types'
import { WorldView, type Lever } from '../world/view'
import { clip, fetchClip, type Tape } from './clip'
import { since, TICK, ticked } from './clock'
import type { Does, Edition } from './edition'
import { handsOn } from './hands'
import { set, type Anew, type Kept } from './save'
import { speakers } from './speakers'
import './page.css'

/** Between two pictures on a phone, in milliseconds: sixty a second are enough where the screen can do twice as many, and it stays cool. */
const COOL = 8.9
/** Milliseconds between two savings. */
const SAVES = 2000
/** So long somebody has to have seen the window before a tap can be meant for its X: that lies where the pause was. */
const TWICE = 500
/** How wide the thumb's stick is, in CSS pixels, and where it may lie, as a part of the picture (page.css). */
const STICK = 116, LIES = { home: 0.08, beside: 0.35 } as const
/** Metres: half as wide as his cheese is, seen from behind and a little aside. */
const HALF = 0.85
/** Where it lies on nothing of him: at home, or beside him; and nowhere, for the moment in which he goes from the one to the other. */
function free(shot: Shot | null, { ride: { at } }: State, left: boolean): keyof typeof LIES | 'nowhere' {
  const him = shot?.see(at)
  if (!shot || !him) return 'home'
  const x = left ? shot.w - him.x : him.x, half = (HALF * shot.h) / (2 * Math.tan(shot.wide / 2) * him.far)
  const is = (from: number): boolean => x + half < from * shot.w || x - half > from * shot.w + STICK
  return is(LIES.home) ? 'home' : is(LIES.beside) ? 'beside' : 'nowhere'
}

/** Whoever has tapped the link twice has two of him. The run is kept by the page in which he is played, until somebody looks away; and whoever looks at one again goes on in it with what he has played in the other one meanwhile (`gone`: it is being loaded anew for that). */
let [played, gone] = [false, false]

/** Which of the two it is, and what was kept of it. */
let ed!: Edition
let there: Kept | Anew | null = null, last: Kept | null = null
const asked = (): string => ed.sent?.asked() ?? ''

export function opens(edition: Edition): void {
  ed = edition
  // For what is laid over all of the page, the film (world/film).
  document.documentElement.dataset.on = ed.id
  there = ed.saves.kept()
  last = there && 's' in there ? there : null
  // It begins before React does.
  void ed.worldOf(there?.level ?? 0, !!there?.level || !!last || !!asked()).catch(() => {})
  if (asked()) void ed.sent?.soon()
  window.removeEventListener('error', lost, true)
  createRoot(document.getElementById('root')!).render(<Page />)
}

function Page() {
  const { saves } = ed
  /** `next`: the same island with all of its places on it, which has just been built and is on its way to the graphics card. */
  const [on, setOn] = useState<{ w: World; next?: World | null; level: number; s: State; run: number } | null>(null)
  const begin = useCallback((level: number, from: typeof last, hats: string[] = [], sent = ''): void => {
    void Promise.all([ed.worldOf(level, level > 0 || !!from || !!sent), sent && ed.sent?.soon()]).then(async ([w]) => {
      await looked()
      // He is played on in another window while this one is loading: it does not begin again for each of his steps, or it would never be there (2026-12-31).
      if (saves.elsewhere()) {
        const now = saves.kept()
        if (!from || !now || !('s' in now) || now.level !== level) return takesOver()
        from = now
      }
      const goesOn = (from: typeof last): State => (sent && ed.sent?.visits(w, level, from, sent)) || saves.takeUp(w, from, (old) => ed.begun(w, level, old), (t) => ticked(ed.game, w, t, {}))
      let s: State
      try {
        s = goesOn(from)
      } catch {
        saves.putAside()
        s = goesOn(null)
      }
      if (hats.length) Object.assign(s, { hats, found: hats, sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]) })
      // Whoever looks at it has the newest there is: what comes from anywhere else from now on is of somebody nobody looks at.
      played = document.hasFocus()
      setOn((was) => ({ w, next: was?.w === w ? was.next : null, level, s, run: (was?.run ?? 0) + 1 }))
    }).catch(failed)
  }, [])
  useEffect(() => begin(there?.level ?? 0, last, there && 'hats' in there ? there.hats : [], asked()), [begin])
  const is = useRef(on)
  is.current = on
  /** He has been stopped, and what the window of the pause shows is still being built. */
  const waits = useCallback((): boolean => { const s = is.current?.s; return !!s && paused(s) && !ed.here(s) }, [])
  const looks = useCallback((): boolean => !!is.current && ed.sleeps(is.current.s), [])
  const w = on?.w
  useEffect(() => {
    if (w) void shown.then(() => ed.restOf(w, waits, looks)).then((next) => next && setOn((is) => is && (is.w === w ? { ...is, next } : is)), () => {})
  }, [w, waits, looks])
  const grown = useCallback(() => {
    const now = is.current
    if (!now?.next) return
    // Whoever has begun again meanwhile has them already.
    if (!ed.here(now.s)) ed.grown?.(now.s, now.next, now.level)
    // Whatever was there from the beginning has kept its number (land/build.ts).
    now.s.of = now.next.mark
    setOn((is.current = { ...now, w: now.next, next: null }))
  }, [])
  const again = useMemo(() => () => {
    const { level, hats } = on ? ed.again(on.s, on.level) : { level: 0, hats: [] }
    // From now on, and not only from the next key on: the old one had come back with whoever looked again (2026-12-31).
    saves.keep({ level, hats }, true)
    begin(level, null, hats)
  }, [on, begin])
  // What breaks begins anew where he stood, and one sees no more of it than a blink. What goes on breaking had better begin from the beginning.
  const broke = useRef<number[]>([])
  const then = (): void => {
    broke.current = [...broke.current.filter((t) => performance.now() - t < 15000), performance.now()]
    if (!on || broke.current.length > 3) return sorry('It broke.', saves.putAside)
    let s: State
    try {
      s = ed.begun(on.w, on.level, on.s)
    } catch {
      s = ed.begun(on.w, on.level)
    }
    setOn({ ...on, s, run: on.run + 1 })
  }
  return on && <Breaks key={on.run} then={then}><Play w={on.w} next={on.next} grown={grown} waits={waits} s={on.s} level={on.level} again={again} /></Breaks>
}

const paused = (s: State): boolean => !!(s.game as { pause?: unknown } | null)?.pause

function Play({ w, next, grown, waits, s, level, again }: { w: World; next?: World | null; grown(): void; waits(): boolean; s: State; level: number; again(): void }) {
  const { game, saves, Over } = ed
  const box = useRef<HTMLDivElement>(null)
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [loud] = useState(speakers)
  const me = useRef({ time: 0, saved: 0, hands: null as ReturnType<typeof handsOn> | null, shot: null as Shot | null })
  // While he plays it becomes another one, and no key he holds may be let go for that.
  const on = useRef(w)
  on.current = w
  const save = useCallback((sure = false): void => {
    // Nobody has touched him yet: whoever comes back sees the beginning again.
    if (played && !ed.sleeps(s)) saves.keep({ level, s }, sure)
  }, [s, level])
  const plays = useCallback((): void => {
    if (played || gone) return
    if (saves.elsewhere()) return takesOver()
    played = true
    save()
  }, [save])
  const leaves = useCallback((): void => {
    save()
    played = false
  }, [save])
  const press = useCallback((key: string): void => {
    plays()
    if (!paused(s) && ed.key?.(key, s)) return
    game.key?.(s.game, key, s, on.current)
    clip()?.touched()
  }, [s, plays])
  // Of two quick taps on the pause the second one is not meant for what has just come under the finger, nor for the button itself, which is there until the next picture: it had opened and shut again (2026-12-31).
  const deaf = useRef(0)
  const taps = useCallback((key: string): void => {
    if (paused(s)) return
    deaf.current = Infinity
    press(key)
  }, [s, press])
  const seen = useCallback((): void => { if (deaf.current === Infinity) deaf.current = performance.now() + TWICE }, [])
  const inside = useCallback((key: string): void => { if (key !== PRESS.resume || performance.now() > deaf.current) press(key) }, [press])
  // While he shows what has just happened, everything waits.
  const [tape, setTape] = useState<Tape | null>(null)
  const shows = useRef(false)
  shows.current = tape !== null
  const film = useCallback((): void => {
    const last = clip()?.open()
    if (!last) return
    if (paused(s)) press(PRESS.resume)
    setTape(last)
  }, [s, press])
  useEffect(() => () => clip()?.forget(), [s])
  useEffect(() => {
    const own = handsOn(box.current!, { press, pause: () => press('p'), clip: film, open: () => shows.current || paused(s), left: () => set.left, free: () => ed.sleeps(s), hand: ed.hand })
    me.current.hands = own
    const looks = (): void => (document.hidden ? leaves() : plays())
    const all: [EventTarget, string, () => void][] = [[document, 'visibilitychange', looks], [window, 'focus', plays], [window, 'pageshow', looks], [window, 'blur', leaves], [window, 'pagehide', leaves]]
    for (const [on, name, f] of all) on.addEventListener(name, f)
    // At once: whoever looks at the other tab in the next moment has to know that he is here.
    save(true)
    return () => {
      own.off()
      for (const [on, name, f] of all) on.removeEventListener(name, f)
    }
  }, [s, press, save, plays, leaves, film])
  useEffect(() => () => loud.close(), [loud])
  // For a script that plays it, and for the tools.
  const lever = useRef<Lever | null>(null)
  useEffect(() => void Object.assign(window, { cheese: { state: () => s, world: w, programs: () => lever.current?.tries() ?? [], cost: () => lever.current?.cost(), has: () => lever.current?.has() } }), [s, w])

  const mark = (name: 'film' | 'left' | 'stick' | 'thumbs', on: boolean | string): void => {
    const it = box.current!.dataset
    if (it[name] !== String(on)) it[name] = String(on)
  }
  const frame = (now: number): State => {
    const m = me.current, i = m.hands?.read() ?? {}
    // A gamepad moves him in every window one sees, and only one of them is looked at.
    if (!played && (i.drive || i.lean || i.jump || i.squeak) && (document.hasFocus() || !saves.elsewhere())) plays()
    m.time = since(m.time, now)
    while (m.time + TICK <= now) {
      m.time += TICK
      if (shows.current) continue
      ticked(game, w, s, i)
      clip()?.remember(w, game, s, i)
    }
    m.hands?.shake(s)
    // With each picture: this component is drawn once a run, and page.css goes by these.
    mark('film', ed.alone(s))
    mark('left', set.left)
    mark('stick', free(m.shot, s, set.left))
    mark('thumbs', hands() === 'fingers')
    m.hands?.ask(hands() === 'fingers' && !shows.current ? ed.asks(s) : null)
    if (now - m.saved > SAVES) {
      m.saved = now
      save(document.hasFocus())
    }
    return s
  }
  const does = useMemo((): Does => ({ press, taps, inside, squeak: () => me.current.hands?.squeak(), film, again, seen }), [press, taps, inside, film, again, seen])
  const Film = clip()?.Film
  return <div className="cheese" data-on={ed.id} ref={box}>
    <WorldView lever={lever} world={w} next={next} grown={grown} waits={waits} indoors={() => !!ed.indoors?.(s)} opened={ed.opened} frame={frame} eye={(_, now, shape) => eyeOf(w, now, shape, calm, (own) => game.eye?.(now.game, now, w, own, shape) ?? null)}
      look={(now) => ({ style: game.style, ...game.look?.(now.game, now, w) })} hear={(now) => game.hear?.(now.game, now, w)} sound={() => (shows.current ? null : loud.out())} drawn={first} hurry rests={() => (hands() === 'fingers' ? COOL : 0)}
      more={(sink, now, shot) => { me.current.shot = shot; game.draw?.(now.game, sink, now, w, shot) }} him={game.hero && ((sink, now, shot) => game.hero!(now.game, sink, now, w, shot))}>
      {(now, shot, look) => <Over s={now} w={w} next={next} shot={shot} look={look} level={level} shows={!!tape} does={does} />}
    </WorldView>
    {tape && Film && <Suspense fallback={null}><Film tape={tape} close={() => setTape(null)} sound={loud.out} /></Suspense>}
  </div>
}

let boot = document.getElementById('boot')
let seen = (): void => {}
/** What waits until there is something to see. */
const shown = new Promise<void>((go) => { seen = go })
/** The first picture is there. */
function first(): void {
  if (!boot) return
  const it = boot
  boot = null
  it.dataset.gone = ''
  performance.mark('cheese:first')
  seen()
  window.setTimeout(() => void fetchClip().catch(() => {}), 1500)
  void import('./fingers').then((m) => m.everyFinger(), () => {})
  window.setTimeout(() => void ed.later?.().catch(() => {}), 2500)
  window.setTimeout(() => it.remove(), 700)
}
/** A page that was opened behind another one has nobody in it until somebody looks: he may be played on in the other one meanwhile. And what that one writes as it is left takes a moment from one tab to the next. */
const looked = (): Promise<void> => new Promise((go) => { document.hidden ? document.addEventListener('visibilitychange', () => window.setTimeout(go, LANDS), { once: true }) : go() })
const LANDS = 300
/** He has been played on in another tab since. This page may be of yesterday and what he has become since of today: so it begins anew with him, and not with a ride somebody had sent to this one. */
function takesOver(): void {
  gone = true
  if (asked()) history.replaceState(history.state, '', location.pathname + location.search)
  location.reload()
}
const failed = (): void => anew(() => sorry('It did not load.'))
// Some know how, and have it switched off.
if (!document.createElement('canvas').getContext('webgl2')) sorry(CANNOT)
