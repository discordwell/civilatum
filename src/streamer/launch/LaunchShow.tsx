import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { out, progress } from '../builds/titles/frame'
import { fmtInt } from '../ui/format'
import type { Launch } from '../sim/systems/build/types'
import type { Run } from './island/stage'
import { launch, since, type Button } from './timing'
import { Arrow, Check, Head, Left, Ready, Upload } from './steam/Desk'
import { Falls, Finale, hushed, Late, Sum, Writes } from './steam/Last'
import { framed, inShop, PAGE, turned, type Rect } from './steam/layout'
import { Pictures } from './steam/Pictures'
import { Title } from './steam/Reveal'
import { Rating, Reviews, Shop } from './steam/Shop'
import { useStill } from './still'
import './show.css'
import './steam/shop.css'

export interface LaunchShowProps {
  /** Second of the show (timing.ts `showAt`), the button that can be pressed now, and for how long the show has stood still for it. */
  at: number
  /** Seconds since the second P: these do not wait. */
  life?: number
  asks: Button | null
  waited: number
  onPress?: () => void
  l: Launch
  /** The channel. */
  name: string
  face: ReactNode
  /** Who stands up there: his hats, and who watches. */
  run?: Run & { level?: number }
  /** Seconds it waits for the button on the island at most; below nought all of it is drawn (steam/Pictures.tsx). */
  late?: number
  /** He may leave it with Esc. */
  leaves?: boolean
  /** As for whoever wants less motion. */
  still?: boolean
}

function SwitchOff({ at }: { at: number }) {
  const line = progress(at, launch.line - 0.11, 0.11)
  const w = 1 - progress(at, launch.line + 0.1, launch.dot - launch.line - 0.1) ** 2
  const fade = 1 - out(progress(at, launch.dot + 0.17, 0.57))
  return <div className="ln-phosphor" style={{ opacity: line * fade }}>
    <i style={{ width: `${w * 99}%` }}/>
    <b style={{ transform: `scale(${(1 - w) * fade})` }}/>
  </div>
}

/** For who wants less motion: from each of these seconds on the show stands as it looks at the other. */
const STILLS = [
  [0, 1.2], [launch.upload, launch.stuck], [launch.check, launch.asks], [launch.take, 12], [launch.gone, launch.opens - 0.1], [launch.opens, launch.title + 1], [launch.back, launch.release],
  [launch.turned, launch.cricket + 0.7], [launch.ding, launch.ding + 0.6], [launch.mom, launch.mom + 1], [launch.rolls, launch.rolls + 1], [launch.rolls + 2.5, launch.rolls + 5], [launch.rolls + 5, launch.halts], [launch.writes, launch.writes + 0.5], [launch.bored, launch.bored + 0.5],
  [launch.edits, launch.edits + 0.9], [launch.slam, launch.slam + 5], [launch.line, launch.end],
] as const
const stillAt = (at: number): number => since(STILLS, at)![1]

/** The window, and how large the sheet lies in it. */
interface Fit { w: number; h: number; k: number; x: number; y: number }
function useFit() {
  const box = useRef<HTMLDivElement>(null)
  const [fit, set] = useState<Fit | null>(null)
  useLayoutEffect(() => {
    const el = box.current!
    const measure = (): void => {
      const { clientWidth: w, clientHeight: h } = el, k = Math.min(w / PAGE.w, h / PAGE.h)
      set({ w, h, k, x: (w - PAGE.w * k) / 2, y: (h - PAGE.h * k) / 2 })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return { box, fit }
}

/** The picture in the window's own pixels: a canvas in a sheet that is drawn smaller would be sharp for nobody, or paid for twice. */
function placed({ on, all }: { on: Rect; all: number }, { w, h, k, x, y }: Fit): { left: number; top: number; width: number; height: number } {
  const to = (a: number, b: number): number => a + (b - a) * all
  return { left: to(x + on.x * k, 0), top: to(y + on.y * k, 0), width: to(on.w * k, w), height: to(on.h * k, h) }
}

export function LaunchShow({ at: now, life = now, asks, waited, onPress, l, name, face, run = { seed: 1, hats: [] }, late, leaves, still: quiet }: LaunchShowProps) {
  const still = useStill() || !!quiet
  const at = still ? stillAt(now) : now
  const { box, fit } = useFit()
  const cut = progress(at, launch.cut, launch.line - launch.cut)
  const shock = (start: number, span: number) => at < start ? 0 : 1 - out(progress(at, start, span))
  const jolt = still ? 0 : 17 * shock(launch.press, 0.4) + 24 * shock(launch.slam + 0.16, 0.6)
  const move = `translate(${jolt * Math.sin(85 * at) / 11}%, ${jolt * Math.cos(72 * at) / 6}%)`
  const glass: CSSProperties = {
    transform: `${move} scale(${1 + jolt * 0.004}, ${1 + jolt * 0.004 - 0.996 * cut ** 3})`,
    filter: cut > 0 ? `brightness(${1 + cut ** 4 * 2}) saturate(${1 - cut})` : undefined,
  }
  const sheet = fit ? { transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.k})` } : undefined, k = { '--k': fit?.k ?? 1 } as CSSProperties
  const where = framed(at), shop = inShop(at), on = where && fit ? placed(where, fit) : { left: 0, top: 0, width: 0, height: 0 }
  return <div className="ln-show" data-shop={shop || undefined}>
    {at < launch.line && <>
      <div className="ln-glass" style={glass}>
        <div className="st-page" data-shop={shop || undefined} style={k} ref={box}>
          {fit && <div className="st-turn" style={{ transform: at > launch.release && at < launch.turned ? `rotateY(${turned(at)}deg)` : undefined }}>
            {at >= launch.upload && at < launch.slam + 0.5 && <div className="st-sheet" style={sheet}>
              {!shop && <Head name={name} step={at < launch.check ? 0 : at < launch.opens ? 1 : 2}/>}
              {at < launch.check ? <Upload t={at} hung={waited}/> : at < launch.opens + 1 ? <Check t={at} asks={asks} waited={waited} onPress={onPress}/> : shop ? <Shop t={at} l={l} name={name}/> : <Ready t={at} asks={asks} waited={waited} onPress={onPress}/>}
            </div>}
            <div className="st-picture" hidden={!where} style={on}>
              <Pictures t={at} life={life} w={fit.w} h={fit.h} bw={on.width} bh={on.height} still={still} run={run} late={late}/>
            </div>
            <div className="st-sheet st-front" style={sheet}><Arrow t={at}/><Left t={at}/><Title t={at} high={fit.h / fit.k / PAGE.h}/></div>
          </div>}
        </div>
      </div>
      {/* Nothing of the window holds these back: they lie over its edge, and over his face. */}
      <div className="ln-over" style={{ ...glass, clipPath: at >= launch.slam + 0.16 && at < launch.slam + 0.75 ? 'inset(0)' : undefined }}>
        <div className="st-page" data-bare>
          {at >= launch.slam && <div className="ln-clip"><div className="st-sheet" style={sheet}><Finale t={at}/></div></div>}
        </div>
        <div className="ln-face" data-large={at < launch.upload ? 'button' : at >= launch.slam + 0.08 ? 'last' : undefined}>{face}</div>
        <div className="st-page" data-bare><div className="st-sheet" style={sheet}><Reviews t={at} dark={hushed(at)}/></div></div>
        <div className="st-page ln-clip" data-bare><div className="st-sheet" style={sheet}><Rating t={at} l={l}/><Writes t={at}/></div></div>
        <div className="st-page" data-bare><div className="st-sheet" style={sheet}><Falls t={at}/><Sum t={at} l={l}/><Late t={at}/></div></div>
      </div>
    </>}
    {leaves && at > launch.upload && at < launch.slam && <span className="ln-leaves"><kbd>Esc</kbd></span>}
    {at >= launch.cut && <SwitchOff at={at}/>}
    <p className="ln-told" role="status">{at < launch.slam ? '' : `Big Cheese. Overwhelmingly Positive. ${fmtInt(l.wishlists)} wishlists.`}</p>
  </div>
}
