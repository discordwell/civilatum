// Big Cheese on the screen: runs the rules at 60 ticks a second, draws them, and listens to the keys. It fills its box.
import { useEffect, useRef, useState } from 'react'
import type { Out } from '../../ui/audio/synth'
import { createBot } from './bot'
import type { Player } from './bot'
import { create, step } from './engine'
import { nowOf } from './pose'
import { compose, newScene, stillParts } from './scene'
import { createSound } from './sound'
import { makeStage } from './stage'
import { TICK } from './tuning'
import { NO_INPUT } from './types'
import type { Bug, Moment, RollInput, RollState } from './types'

export interface RollViewProps {
  seed: number
  bugs?: readonly Bug[]
  /** Nobody is at the keys: the bot plays. */
  bot?: boolean
  /** Listen to the keyboard; off while another window has the focus. */
  keys?: boolean
  paused?: boolean
  /** Where its sound goes: the desk's games bus. Left out, out of the page by itself; `false` is silence. */
  sound?: (() => Out | null) | false
  /** Moments for the stream, as they happen. */
  onMoments?: (moments: Moment[]) => void
  /** The live state, about four times a second, for whatever is drawn round the picture. */
  onState?: (s: RollState) => void
}

const KEYS: Record<string, keyof RollInput> = { w: 'up', ArrowUp: 'up', s: 'down', ArrowDown: 'down', a: 'left',
  ArrowLeft: 'left', d: 'right',
  ArrowRight: 'right', ' ': 'jump' }
const nameOf = (e: KeyboardEvent): string => (e.key.length === 1 ? e.key.toLowerCase() : e.key)

export function RollView(props: RollViewProps) {
  const { seed, bugs = [] } = props
  const ref = useRef<HTMLCanvasElement>(null)
  const [broken, setBroken] = useState(false)
  const live = useRef(props)
  live.current = props
  const which = `${seed}|${[...bugs].sort().join()}`

  useEffect(() => {
    const canvas = ref.current!
    const stage = makeStage(canvas)
    setBroken(!stage)
    if (!stage) return
    const parts = stillParts()
    const always = parts.always.map((x) => stage.still(x))
    const loose = parts.props.map((x) => stage.still(x))
    const s = create({ seed, bugs })
    const scene = newScene(s)
    const { sound: out } = live.current
    const sound = out === false ? null : createSound(out)
    let player: Player | null = null
    const held = new Set<string>()
    const down = (e: KeyboardEvent): void => {
      sound?.unlock()
      if (live.current.keys === false || live.current.paused || e.target instanceof HTMLInputElement) return
      if (!(nameOf(e) in KEYS)) return
      e.preventDefault()
      held.add(nameOf(e))
    }
    const up = (e: KeyboardEvent): void => void held.delete(nameOf(e))
    const clear = (): void => held.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    const fit = (): void => {
      const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / Math.max(1,
        canvas.clientWidth * canvas.clientHeight)))
      const k = Math.max(1, sharp)
      const [w, h] = [Math.max(64, Math.round(canvas.clientWidth * k)),
        Math.max(48, Math.round(canvas.clientHeight * k))]
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h]
    }
    const resize = new ResizeObserver(fit)
    resize.observe(canvas)
    fit()
    ;(window as { __roll?: unknown }).__roll = { state: () => s, scene }

    let raf = 0
    let owed = 0
    let last = performance.now()
    let sent = 0
    let told = 0
    const frame = (at: number): void => {
      const dt = Math.min(0.1, (at - last) / 1000)
      last = at
      if (!live.current.paused) {
        owed += dt
        while (owed >= TICK) {
          owed -= TICK
          scene.before = nowOf(s)
          let input: RollInput = { ...NO_INPUT }
          if (live.current.bot) input = (player ??= createBot(seed)).input(s)
          else for (const k of held) input[KEYS[k]!] = true
          step(s, input)
        }
        sound?.play(s)
        if (s.moments.length > sent) {
          live.current.onMoments?.(s.moments.slice(sent))
          sent = s.moments.length
        }
        if (at - told > 240) {
          told = at
          live.current.onState?.(s)
        }
      }
      const shot = compose(scene, s, owed / TICK, live.current.paused ? 0 : dt, canvas.width / canvas.height)
      stage.draw(shot, [...always, ...scene.idle.map((i) => loose[i]!)], scene.sink)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      for (const x of [...always, ...loose]) x.dispose()
      stage.dispose()
      sound?.dispose()
    }
  }, [which])
  return (
    <>
      <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {broken && <p style={{ position: 'absolute', inset: 0, display: 'grid',
        placeItems: 'center' }}>This browser cannot draw the game (no WebGL2).</p>}
    </>
  )
}
