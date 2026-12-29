// What Gamblor does to whoever calls his balls, piece by piece and alive: ?game=streamer&only=gacha-duel.
// show=faces (all of them, still) or one of shades, back, sweat, wipe, moustache, wig, bag, shutter, banner; r=<px>,<px> how large he is
// (125 fills a stream, 88 is half of one, 58 a third); at=<sec> holds that second; closed=<n> (with back): who he is.
import { useEffect, useRef } from 'react'
import { drawHost, posed } from '../host'
import type { Feel } from '../host'
import { body } from '../bigwinFace'
import { GUISES, fromBehind, newDress } from './dress'
import { shop, wear } from './draw'
import type { Way } from './wear'
import '@fontsource-variable/archivo/wdth.css'

const FACES: [string, Feel, number][] = [
  ['waits', 'poker', 0], ['true, left', 'glance', -1], ['true, right', 'glance', 1], ['lies, left', 'bluff', -1], ['lies, right', 'bluff', 1],
  ['ouch', 'ouch', 0], ['sore', 'sore', 0], ['wipe', 'wipe', 0], ['laugh', 'laugh', 0],
]

/** A turn of four, one a second and a half: to the left, a lie to the left, to the right, a lie to the right. */
function turn(t: number): { side: Way; lies: boolean; k: number; u: number } {
  const n = Math.floor(t / 1.5) % 4
  const u = (t % 1.5) / 1.5
  return { side: n < 2 ? -1 : 1, lies: n % 2 === 1, k: Math.max(0, Math.min(1, u * 6, (0.75 - u) * 6)), u }
}

function piece(c: CanvasRenderingContext2D, show: string, t: number): void {
  const { side, lies, k, u } = turn(t)
  const hop = Math.sin(t * 5) * Math.exp(-(t % 3)) * 0.9
  if (show === 'shades') wear.shades(c, { on: Math.min(1, t / 0.35), glint: k > 0 ? side : 0, flash: k, t })
  if (show === 'back') body(c, 0, false)
  if (show === 'back') fromBehind(c, { ...newDress(), turn: 1, guise: GUISES[Number(new URLSearchParams(location.search).get('closed') ?? 0)] ?? 'bag' }, { shown: { way: side, much: k, lies }, hop, t })
  if (show === 'sweat') wear.sweat(c, { much: Math.min(1, t / 4), t })
  if (show === 'wipe') wear.wipe(c, { k: u, t })
  if (show === 'moustache') wear.moustache(c, { hop, t })
  if (show === 'wig') wear.wig(c, { hop, t })
  if (show === 'bag') wear.bag(c, { hop, t })
}

export default function Duel() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const show = q.get('show') ?? 'faces'
    const sizes = (q.get('r') ?? '125,88,58').split(',').map(Number)
    const cv = ref.current!
    const c = cv.getContext('2d')!
    const from = performance.now()
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const w = window.innerWidth
      const h = window.innerHeight
      const dpr = window.devicePixelRatio || 1
      if (cv.width !== w * dpr || cv.height !== h * dpr) Object.assign(cv, { width: w * dpr, height: h * dpr })
      const t = q.has('at') ? Number(q.get('at')) : (performance.now() - from) / 1000
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.fillStyle = '#24073a'
      c.fillRect(0, 0, w, h)
      if (show === 'shutter' || show === 'banner') {
        // Over a whole stream and over half of one.
        let x = 10
        for (const [bw, bh] of [[830, 745], [527, 530]] as const) {
          c.save()
          c.translate(x, 10)
          c.beginPath()
          c.rect(0, 0, bw, bh)
          c.clip()
          c.fillStyle = '#12052a'
          c.fillRect(0, 0, bw, bh)
          const s = t % 6
          const kicks = [1.2, 1.9, 2.3].filter((x) => s > x)
          if (show === 'banner') shop.banner(c, { w: bw, h: bh, on: Math.min(1, s / 0.6), t: s })
          else shop.shutter(c, { w: bw, h: bh, down: Math.min(1, (s / 0.45) ** 2), t: s - 0.45, peep: Math.max(0, Math.min(1, (s - 3) * 8, (4.6 - s) * 8)), look: Math.sin(s * 4), kicks: kicks.length, since: s - (kicks.at(-1) ?? s) })
          c.restore()
          x += bw + 20
        }
        return
      }
      let y = 20
      for (const r of sizes) {
        let x = 10
        for (const [name, feel, side] of show === 'faces' ? FACES : ([[show, 'poker', 0], [show, 'glance', turn(t).side], [show, 'bluff', turn(t).side], [show, 'laugh', 0]] as [string, Feel, number][])) {
          if (x + r * 2.6 > w) {
            x = 10
            y += r * 2.7
          }
          const at = { x: x + r * 1.3, y: y + r * 1.25, r }
          if (show !== 'back') drawHost(c, posed(feel, { x: side * 2, y: 0.1 }), at, 1, true)
          if (show !== 'faces') {
            c.save()
            c.translate(at.x, at.y)
            c.scale(r, r)
            c.lineJoin = c.lineCap = 'round'
            piece(c, show, t)
            c.restore()
          }
          c.fillStyle = '#fff'
          c.font = '13px system-ui'
          c.textAlign = 'center'
          if (show === 'faces') c.fillText(name, at.x, at.y + r * 1.2 + 10)
          x += r * 2.6
        }
        y += r * 2.7
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh' }} />
}
