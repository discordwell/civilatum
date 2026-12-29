// The pixel Claude in a terminal, on the stream and on its card alike: he works on the bar of his prompt, holds up
// what he asks, sleeps when there is nothing to do, and lifts what he has made. pixelClaude.ts draws him; here is
// where he stands and why. Everything moves with the stream's clock, so he stands still while the game is paused.
import { useEffect, useRef } from 'react'
import { AGENTS, showingTurn, speedOf } from '../../../../sim/systems/agents'
import type { Terminal } from '../../../../sim/systems/agents/types'
import type { GameState } from '../../../../sim/types'
import { justDone, termState } from '../view'
import { FLAG_REACH, PLANT_SEC, STAMP_SEC, drawClaude, drawFlag } from './pixelClaude'
import type { ClaudePose, Hat } from './pixelClaude'
import { outBack, span } from './pixels'
import type { Ctx } from './pixels'
import { THING, thingOf } from './things'
import './scenes.css'

/**
 * A picture that fills its box from the foot up, `size` CSS pixels to one of its own, drawn again as its owner
 * renders.
 */
function Pixels(p: {
  size: (w: number, h: number) => number
  draw: (g: Ctx, w: number, h: number, k: number) => void
  className: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    const room = el?.parentElement
    if (!el || !g || !room) return
    const { clientWidth: w, clientHeight: h } = room
    if (w === 0 || h === 0) return
    const k = Math.max(1, Math.floor(p.size(w, h)))
    const W = Math.ceil(w / k)
    const H = Math.ceil(h / k)
    if (el.width !== W || el.height !== H) {
      Object.assign(el, { width: W, height: H })
      Object.assign(el.style, { width: `${W * k}px`, height: `${H * k}px` })
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.clearRect(0, 0, W, H)
    p.draw(g, W, H, k)
  })
  return (
    <span className={`tmx-px ${p.className}`} aria-hidden>
      <canvas ref={canvas} />
    </span>
  )
}

/**
 * His height with a hat on, and a little air, in his own pixels: he is drawn as large as this fits. Asleep he is
 * lower.
 */
const TALL = 46
const LOW = 28
/** With both hands over his head. */
const ARMS_UP = 50
/** Half of him with his hand out: he comes no nearer to the bar's left end. */
const HALF = 28
/** As he falls his picture goes on this many CSS pixels under the bar (scenes.css .falls). */
const FALL = 320
/** His own pixels a second, when he has to be somewhere else. */
const PACE = 66

interface Doing {
  pose: ClaudePose
  t: number // seconds into the pose
  x: number
  dir?: 1 | -1
  hat?: Hat
  reach?: number
}

/**
 * Where on a bar `W` wide he stands with `f` of the work done: at its start he has a place to stand, at its end his
 * arm reaches it.
 */
const placeAt = (W: number, f: number): number => HALF + Math.max(0, W - HALF - FLAG_REACH) * f

function doing(s: GameState, t: Terminal, W: number, clock: boolean): Doing | null {
  const now = s.clock.sec + t.id * 1.7 // no two swing together
  const job = t.job
  // It is out, and they have made it.
  if (s.build.launch) return { pose: t.id === 3 ? 'coffee' : 'lift', t: now, x: W / 2 }
  if (!job) {
    if (!justDone(t)) return { pose: t.prompt.at > 0 ? 'sit' : 'sleep', t: now, x: W / 2 }
    const end = placeAt(W, 1)
    return t.idleSec < PLANT_SEC
      ? { pose: 'plant', t: t.idleSec, x: end, reach: endOf(W, t, passes(t) - 1) - end }
      : { pose: 'stand', t: now, x: end, hat: 'hard' }
  }
  const x = placeAt(W, job.done / job.sec)
  switch (termState(s, t)) {
    case 'ask':
      return null // he holds it up beside its answers (Holds)
    case 'steer':
      // Off he goes, the other way, and he is out of the picture when it lands.
      return { pose: 'march', t: now, dir: -1, x: -HALF + (clock ? W : x + HALF) * (showingTurn(job)!.left / AGENTS.steerSec) }
    case 'paused':
      return { pose: 'coffee', t: now, x }
    case 'money':
      return { pose: 'broke', t: now, x }
    case 'reread':
      return { pose: 'stand', t: now, x, hat: 'hard' }
    default: {
      // What he has just allowed himself he stamps first.
      const stamps = t.slip ? s.clock.sec - t.slip.at : -1
      if (stamps >= 0 && stamps < STAMP_SEC) return { pose: 'stamp', t: stamps, x }
      const since = (job.done - job.pass.from) / speedOf(s)
      if (job.pass.from > 0 && since < PLANT_SEC)
        return { pose: 'plant', t: since, x, reach: endOf(W, t, flags(t) - 1) - x }
      return { pose: 'hammer', t: now * (speedOf(s) > 1 ? 1.35 : 1), x }
    }
  }
}

const passes = (t: Terminal): number => Math.ceil((t.job?.sec ?? AGENTS.jobSec) / AGENTS.passSec)
/** Passes landed: one flag each. */
const flags = (t: Terminal): number =>
  t.job ? Math.round(t.job.pass.from / AGENTS.passSec) : justDone(t) ? passes(t) : 0
const endOf = (W: number, t: Terminal, pass: number): number => Math.round(((pass + 1) * W) / passes(t)) - 2

/**
 * He is the progress bar: on its top edge, where the work is, with a flag at the end of each pass done. `clock`: the bar
 * is a wrong turn's seconds, and it runs out with him.
 */
export function Guy({ s, t, clock = false }: { s: GameState; t: Terminal; clock?: boolean }) {
  const was = useRef<{ x: number; sec: number } | null>(null) // x in CSS pixels: he is not always drawn the same size
  const crash = t.scene?.kind === 'crash' ? AGENTS.sceneSec - t.scene.left : null
  const boss = !!t.trust
  const draw = (g: Ctx, W: number, H: number, k: number): void => {
    const sec = s.clock.sec
    if (crash !== null) {
      const x = Math.max(HALF, was.current ? was.current.x / k : W / 2)
      return void drawClaude(g, 'fall', crash, { x: Math.round(x), ground: H - Math.round(FALL / k), boss })
    }
    const planted = t.job ? (t.job.done - t.job.pass.from) / speedOf(s) : t.idleSec
    for (let i = 0; i < (clock ? 0 : flags(t)); i++) {
      const last = i === flags(t) - 1
      if (!last || planted >= PLANT_SEC) drawFlag(g, endOf(W, t, i), H, last ? planted - 0.3 : sec + i)
    }
    const d = doing(s, t, W, clock)
    if (!d) return void (was.current = null)
    // He walks to where he should be. A picture that was not looked at for a while finds him there, and asleep he is
    // there.
    const from = was.current ? was.current.x / k : d.x
    const dt = was.current ? sec - was.current.sec : -1
    const far = dt >= 0 && dt < 1 ? d.x - from : 0
    const go = far !== 0 && (t.job !== null || justDone(t)) && Math.abs(far) > PACE * dt && d.pose !== 'march'
    const x = go ? from + Math.sign(far) * PACE * dt : d.x
    was.current = { x: x * k, sec }
    const at = { x: Math.round(x), ground: H, boss }
    if (go) drawClaude(g, 'walk', sec * 1.6, { ...at, dir: far < 0 ? -1 : 1, hat: t.job ? 'hard' : 'none' })
    else drawClaude(g, d.pose, d.t, { ...at, dir: d.dir, hat: d.hat, reach: d.reach })
  }
  const tall = s.build.launch ? ARMS_UP : t.job || justDone(t) ? TALL : LOW
  const falls = crash !== null
  return <Pixels className={`tmx-guy${falls ? ' falls' : ''}`} size={(_, h) => (falls ? h - FALL : h) / tall} draw={draw} />
}

/** He points at the third button this often, for so long. */
const HINT = { every: 5, sec: 1.4 }

/** Allow?: he stands under the question and holds it up. Now and then he lets go with one hand, for the button under him. */
export function Holds({ s, t }: { s: GameState; t: Terminal }) {
  const ask = t.job?.pass.ask
  const up = (s.clock.sec - (ask?.since ?? 0)) % HINT.every
  const hints = ask?.third && up > 1.6 && up < 1.6 + HINT.sec
  const draw = (g: Ctx, W: number, H: number): void =>
    void drawClaude(g, hints ? 'hint' : 'hold', hints ? up - 1.6 : s.clock.sec + t.id, { x: Math.round(W / 2), ground: H })
  return <Pixels className="tmx-holds" size={(w, h) => Math.min(w / 46, h / 41)} draw={draw} />
}

/** Nothing to do, on the stream: he sleeps, `size` CSS pixels to one of his. A prompt being typed wakes him. */
export function Sleeper({ s, t, size }: { s: GameState; t: Terminal; size: number }) {
  const draw = (g: Ctx, W: number, H: number): void =>
    void drawClaude(g, t.prompt.at > 0 ? 'sit' : 'sleep', s.clock.sec, { x: Math.round(W / 2), ground: H, boss: !!t.trust })
  return <Pixels className="tmx-sleeper" size={() => size} draw={draw} />
}
/** His box on the stream, in his own pixels, and how much of its top is only for what he snores. */
export const SLEEPER = { w: 72, h: 46, air: 9 } as const

/** What he has made, over his head: `sec` since it was finished. The thing's pixels are twice his, or three times. */
export function Made({ feature, sec }: { feature: string; sec: number }) {
  const tall = (m: number): number => 44 + THING.h * m
  const draw = (g: Ctx, W: number, H: number): void => {
    const m = H >= tall(3) && W >= THING.w * 3 ? 3 : 2
    const x = Math.round(W / 2)
    const { left } = drawClaude(g, 'lift', sec, { x, ground: H + Math.round((1 - outBack(span(sec, 0, 0.3))) * 60) })
    g.save()
    g.translate(x - (THING.w * m) / 2, left[1] - 2 - THING.h * m)
    g.scale(m, m)
    thingOf(feature)(g, sec)
    g.restore()
  }
  return <Pixels className="tmx-made" size={(w, h) => Math.min(w / 62, h / tall(2))} draw={draw} />
}
