// ?game=streamer&only=world-film&reel=flamingos : one of the directed films (index.ts), again and again, with its sound after the first key or click.
//   &upright=1 for a phone  &strip=24 so many pictures of it on a sheet, in place of the film
// From a script (scripts/reel.mjs): reels.strip(name, { many, from, to, upright }) in seconds, reels.big(name, second, upright), reels.scout(name, run, tick, eyes), reels.file(name, upright).
import { useEffect, useRef, useState } from 'react'
import '@fontsource-variable/archivo/standard.css'
import { painter as paint } from '../../draw'
import { GAMES } from '../../games'
import { buildNow } from '../../land/build'
import { rest } from '../../land/rest'
import { ownOut } from '../../noise/own'
import type { Eye, Game, Painter, V3, World } from '../../types'
import { lettersThere } from '../alp'
import { FPS, type Film } from '../cut'
import { make, pictureEncoder, soundEncoder } from '../make'
import { play } from '../play'
import { reel } from '../reel'
import { soundtrack } from '../sound'
import type { Track } from '../track'
import { him, off, wayOf } from './eyes'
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
/** All of it at once. */
function told<T>(work: Generator<void, T, void>): T {
  for (;;) {
    const x = work.next()
    if (x.done) return x.value
  }
}
const films = new Map<string, Film>()
async function film(name: string): Promise<Film> {
  const d: Directed | undefined = REELS[name]
  if (!d) throw new Error(`There is no film called ${name}: ${Object.keys(REELS).join(', ')}.`)
  if (!films.has(name)) {
    for (const r of Object.values(d.runs)) await island(r.play ?? 'bigCheese')
    films.set(name, told(directed(d, (id) => islands.get(id)!)))
    await lettersThere()
  }
  return films.get(name)!
}

/** A painter for whoever makes a file or a sheet: where there is no graphics card, or it has lost everything, or its first picture is not whole yet, it draws nothing and says nothing, and a whole sheet was black and passed for made (2027-01-01). */
function strict(canvas: HTMLCanvasElement, painter: Painter): { painter: Painter; stands(): Promise<void> } {
  const fails = (): never => {
    const gl = canvas.getContext('webgl2')
    throw new Error(!gl ? 'This browser has no WebGL2, and nothing was drawn: start it again.' : gl.isContextLost() ? 'The card has lost the picture: make it again.' : 'The painter had no picture to give: was it asked for a whole one (Look.fine, Look.waits)?')
  }
  return {
    painter: { draw: (...all) => painter.draw(...all) ?? fails(), dispose: () => painter.dispose() },
    /** The page hears of it only when whoever draws lets go for a moment: so once more after the last picture. */
    async stands() {
      await rest()
      if (canvas.getContext('webgl2')?.isContextLost() ?? true) fails()
    },
  }
}

const short = (f: Film, only?: number): Film => (only ? { ...f, length: Math.min(f.length, Math.round(only * FPS)) } : f)
interface StripHow { many?: number; from?: number; to?: number; upright?: boolean; cols?: number }

export default function Reels() {
  const sheet = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const [says, tell] = useState('')
  const up = query.get('upright') === '1', fast = query.get('fast') === '1'
  useEffect(() => {
    const canvas = document.createElement('canvas'), painter = paint(canvas), sure = strict(canvas, painter)
    const out = (w: number, h: number): CanvasRenderingContext2D => {
      const to = sheet.current!
      Object.assign(to, { width: w, height: h })
      Object.assign(to.style, { display: 'block', width: `${w}px`, height: `${h}px` })
      return to.getContext('2d')!
    }
    const about = (f: Film): string => `${(f.length / FPS).toFixed(1)} s, cuts at ${f.cuts.map((c) => (c / FPS).toFixed(1)).join(' ')}`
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
      film, names: Object.keys(REELS),
      /** What this browser can write into an MP4 by itself. */
      writes: async () => ({ pictures: !!(await pictureEncoder(sizeOf(false), 10)), sound: !!(await soundEncoder()) }),
      async strip(name: string, { many = 24, from = 0, to, upright = up, cols = upright ? 8 : 4 }: StripHow = {}): Promise<string> {
        const f = await film(name), r = reel(f), a = from * FPS, b = to === undefined ? f.length : to * FPS
        sheetOf(many, upright, cols, (i, w, h) => {
          const n = Math.min(f.length - 1, Math.round(a + ((i + (to === undefined ? 0 : 0.5)) / many) * (b - a)))
          r.draw(sure.painter, n, w, h, { look: { fine: !fast, waits: true } })
          return `${(n / FPS).toFixed(2)}${f.cuts.includes(n) ? ' cut' : ''}`
        })
        await sure.stands()
        return about(f)
      },
      async big(name: string, second: number, upright = up): Promise<string> {
        const f = await film(name), [w, h] = sizeOf(upright)
        if (second * FPS >= f.length) throw new Error(`${name} is ${(f.length / FPS).toFixed(1)} s long: there is no second ${second}.`)
        Object.assign(canvas, { width: w, height: h })
        reel(f).draw(sure.painter, Math.round(second * FPS), w, h, { look: { fine: true } })
        out(w, h).drawImage(canvas, 0, 0)
        await sure.stands()
        return about(f)
      },
      /** One tick of a run from several places, for whoever looks for one: an eye, or `by` and `to`, ahead of him, to his right and up. */
      async scout(name: string, run: string, tick: number, eyes: readonly Partial<Eye & { by: V3; to: V3 }>[], upright = up): Promise<string> {
        const d = REELS[name]!, r = d.runs[run]!, [from, at] = [Math.max(1, tick - 20), Math.min(20, tick - 1)]
        const eyeOf = ({ by, to = [0, 0, 0], wide = 0.8, ...e }: (typeof eyes)[number], k: Track): Eye => {
          const [o, f] = [him(k, at), wayOf(k, at)]
          return { talk: 0, up: [0, 1, 0], wide, ...e, at: by ? off(o, f, ...by) : e.at!, aim: by ? off(o, f, ...to) : e.aim! }
        }
        let k: Track | null = null
        const one: Directed = { name, runs: { [run]: r }, card: false, takes: [{ run, from, to: Math.min(r.long, tick + 20), eye: (_t, track) => eyeOf(eyes[0]!, (k = track)) }] }
        await island(r.play ?? 'bigCheese')
        const f = told(directed(one, (id) => islands.get(id)!)), line = reel(f)
        f.eye(0, 1)
        sheetOf(eyes.length, upright, Math.min(eyes.length, upright ? 4 : 3), (i, w, h) => {
          // Twice: whoever was out of the picture before is in it now.
          for (let n = 0; n < 2; n++) line.draw(sure.painter, at, w, h, { eye: eyeOf(eyes[i]!, k!), look: { fine: !fast, waits: true } })
          return String(i)
        })
        await sure.stands()
        return 'scouted'
      },
      /** What one hears, as a WAV in base64: for the ear, and for a browser that can write no sound into an MP4. */
      async sound(name: string, only?: number): Promise<string> {
        const buffer = await soundtrack(short(await film(name), only), rest)
        if (!buffer) throw new Error('This browser has no OfflineAudioContext.')
        const [l, r] = [buffer.getChannelData(0), buffer.getChannelData(1)], n = l.length, bytes = new DataView(new ArrayBuffer(44 + n * 4))
        const text = (at: number, t: string): void => [...t].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)))
        text(0, 'RIFF'), text(8, 'WAVEfmt '), text(36, 'data')
        for (const [at, v] of [[4, 36 + n * 4], [16, 16], [24, buffer.sampleRate], [28, buffer.sampleRate * 4], [40, n * 4]] as const) bytes.setUint32(at, v, true)
        for (const [at, v] of [[20, 1], [22, 2], [32, 4], [34, 16]] as const) bytes.setUint16(at, v, true)
        for (let i = 0; i < n; i++) bytes.setInt16(44 + i * 4, l[i]! * 32767, true), bytes.setInt16(46 + i * 4, r[i]! * 32767, true)
        const all = new Uint8Array(bytes.buffer)
        let out = ''
        for (let i = 0; i < all.length; i += 0x8000) out += String.fromCharCode(...all.subarray(i, i + 0x8000))
        return btoa(out)
      },
      /** The film as a file, which the page saves; with its sound, unless that is put to it elsewhere. `only`: so many seconds of it, a third as large, to see whether it works. */
      async file(name: string, upright = up, sound = true, only?: number): Promise<object> {
        const f = short(await film(name), only), from = performance.now()
        const made = await make(f, { canvas, painter: sure.painter }, { size: only ? (sizeOf(upright).map((x) => x / 3) as [number, number]) : sizeOf(upright), done: (u) => tell(`${name}: ${Math.round(u * 100)} %`), gone: () => false, mute: !sound })
        await sure.stands()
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
    {says && <p style={{ font: '13px system-ui', margin: 8 }}>{says}</p>}
  </main>
}
