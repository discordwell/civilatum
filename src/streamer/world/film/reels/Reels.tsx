// ?game=streamer&only=world-film&reel=flamingos : one of the directed films (index.ts), again and again, with its sound after the first key or click.
//   &upright=1 for a phone  &strip=24 so many pictures of it on a sheet, in place of the film
// From a script (scripts/reel.mjs): reels.strip(name, { many, from, to, upright }) in seconds, reels.big(name, second, upright), reels.scout(name, run, tick, eyes), reels.file(name, upright).
import { useEffect, useRef, useState } from 'react'
import { painter as paint } from '../../draw'
import { GAMES } from '../../games'
import { buildNow } from '../../land/build'
import { ownOut } from '../../noise/own'
import type { Eye, Game, World } from '../../types'
import { FPS, type Film } from '../cut'
import { make } from '../make'
import { play } from '../play'
import { reel } from '../reel'
import { REELS } from './index'
import { directed, type Directed } from './told'

const query = new URLSearchParams(location.search)
/** For the feed as it lies, and as a phone shows it: four to five. */
export const sizeOf = (up: boolean): [w: number, h: number] => (up ? [1080, 1350] : [1920, 1080])

const islands = new Map<string, { w: World; game: Game<any> }>()
async function island(id: string): Promise<void> {
  if (islands.has(id)) return
  const ask = GAMES[id]
  if (!ask) throw new Error(`There is no game called ${id}.`)
  const game = await ask()
  // The same island for all of them that have it: it takes a second to build.
  const map = game.maps?.(0) ?? game.map
  islands.set(id, { game, w: [...islands.values()].find((x) => x.w.map === map)?.w ?? buildNow(map) })
}
const films = new Map<string, Film>()
async function film(name: string): Promise<Film> {
  const d: Directed | undefined = REELS[name]
  if (!d) throw new Error(`There is no film called ${name}: ${Object.keys(REELS).join(', ')}.`)
  if (!films.has(name)) {
    for (const r of Object.values(d.runs)) await island(r.play ?? 'bigCheese')
    const work = directed(d, (id) => islands.get(id)!)
    for (;;) {
      const x = work.next()
      if (!x.done) continue
      films.set(name, x.value)
      break
    }
  }
  return films.get(name)!
}

interface StripHow { many?: number; from?: number; to?: number; upright?: boolean; cols?: number }

export default function Reels() {
  const sheet = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const [told, tell] = useState('')
  const up = query.get('upright') === '1', fast = query.get('fast') === '1'
  useEffect(() => {
    const canvas = document.createElement('canvas'), painter = paint(canvas)
    const out = (w: number, h: number): CanvasRenderingContext2D => {
      const to = sheet.current!
      Object.assign(to, { width: w, height: h })
      Object.assign(to.style, { display: 'block', width: `${w}px`, height: `${h}px` })
      return to.getContext('2d')!
    }
    const says = (f: Film): string => `${(f.length / FPS).toFixed(1)} s, cuts at ${f.cuts.map((c) => (c / FPS).toFixed(1)).join(' ')}`
    /** Small pictures on a sheet, drawn at half of full size, or at a third and in a hurry (&fast=1): a machine without a graphics card takes three seconds for one of the first. */
    const sheetOf = (many: number, upright: boolean, cols: number, draw: (i: number, w: number, h: number) => string): void => {
      const [w, h] = sizeOf(upright).map((x) => x / (fast ? 3 : 2)) as [number, number], [sw, sh] = sizeOf(upright).map((x) => x / 4) as [number, number]
      Object.assign(canvas, { width: w, height: h })
      const c = out(cols * (sw + 4), Math.ceil(many / cols) * (sh + 4))
      c.imageSmoothingQuality = 'high'
      for (let i = 0; i < many; i++) {
        const text = draw(i, w, h), [x, y] = [(i % cols) * (sw + 4), Math.floor(i / cols) * (sh + 4)]
        c.drawImage(canvas, x, y, sw, sh)
        c.fillStyle = '#000a'
        c.fillRect(x, y, 8 + text.length * 7, 17)
        c.fillStyle = '#fff'
        c.font = '12px ui-monospace, monospace'
        c.fillText(text, x + 4, y + 13)
      }
    }
    const door = {
      film,
      async strip(name: string, { many = 24, from = 0, to, upright = up, cols = upright ? 8 : 4 }: StripHow = {}): Promise<string> {
        const f = await film(name), r = reel(f), a = from * FPS, b = to === undefined ? f.length : to * FPS
        sheetOf(many, upright, cols, (i, w, h) => {
          const n = Math.min(f.length - 1, Math.round(a + ((i + (to === undefined ? 0 : 0.5)) / many) * (b - a)))
          r.draw(painter, n, w, h, { look: { fine: !fast } })
          return `${(n / FPS).toFixed(2)}${f.cuts.includes(n) ? ' cut' : ''}`
        })
        return says(f)
      },
      async big(name: string, second: number, upright = up): Promise<string> {
        const f = await film(name), [w, h] = sizeOf(upright)
        Object.assign(canvas, { width: w, height: h })
        reel(f).draw(painter, Math.min(f.length - 1, Math.round(second * FPS)), w, h, { look: { fine: true } })
        out(w, h).drawImage(canvas, 0, 0)
        return says(f)
      },
      /** One tick of a run from several places, for whoever looks for one. */
      async scout(name: string, run: string, tick: number, eyes: readonly (Omit<Eye, 'up'>)[], upright = up): Promise<string> {
        const d = REELS[name]!, one: Directed = { name: `${name} ${run} ${tick}`, runs: { [run]: d.runs[run]! }, card: false, takes: [{ run, from: tick, to: tick + 1, eye: () => ({ ...eyes[0]!, up: [0, 1, 0] }) }] }
        for (const r of Object.values(d.runs)) await island(r.play ?? 'bigCheese')
        const work = directed(one, (id) => islands.get(id)!)
        let x = work.next()
        while (!x.done) x = work.next()
        const r = reel(x.value)
        sheetOf(eyes.length, upright, Math.min(eyes.length, upright ? 4 : 3), (i, w, h) => {
          // Twice: whoever was out of the picture before is in it now.
          for (let k = 0; k < 2; k++) r.draw(painter, 0, w, h, { eye: { ...eyes[i]!, up: [0, 1, 0], talk: eyes[i]!.talk ?? 0 }, look: { fine: !fast } })
          return String(i)
        })
        return 'scouted'
      },
      /** The film as a file, which the page saves; `sound` is a second one, where the browser can write no MP4 with sound. */
      async file(name: string, upright = up): Promise<object> {
        const f = await film(name), from = performance.now()
        const made = await make(f, { canvas, painter }, { size: sizeOf(upright), done: (u) => tell(`${name}: ${Math.round(u * 100)} %`), gone: () => false })
        const a = document.createElement('a')
        Object.assign(a, { href: URL.createObjectURL(made.blob), download: `${name}${upright ? '-upright' : ''}.${made.name.split('.').at(-1)}` })
        a.click()
        return { how: made.how, megabytes: made.blob.size / 1e6, seconds: f.length / FPS, took: (performance.now() - from) / 1000 }
      },
    }
    Object.assign(window, { reels: door })
    const name = query.get('reel')!, strip = query.get('strip')
    // A script asks for what it wants itself.
    if (query.get('ask') === '1') return () => painter.dispose()
    if (strip) void door.strip(name, { many: Number(strip) || 24 }).then(tell, (e: Error) => tell(e.message))
    let stop = (): void => {}
    if (!strip) void film(name).then((f) => {
      const [w, h] = sizeOf(up), k = Math.min(innerWidth / w, innerHeight / h), loud = ownOut()
      Object.assign(box.current!.style, { width: `${w * k}px`, height: `${h * k}px` })
      Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' })
      box.current!.append(canvas)
      const on = play(f, { canvas, painter }, up, loud.out, (e) => tell(String(e)))
      stop = () => (on.stop(), loud.close())
    }, (e: Error) => tell(e.message))
    return () => {
      stop()
      painter.dispose()
    }
  }, [])
  return <main style={{ background: '#111', color: '#fff', minHeight: '100vh' }}>
    <canvas ref={sheet} style={{ display: 'none' }} />
    <div ref={box} style={{ margin: 'auto' }} />
    {told && <p style={{ font: '13px system-ui', margin: 8 }}>{told}</p>}
  </main>
}
