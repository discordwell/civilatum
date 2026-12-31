import { useEffect, useMemo, useRef, useState } from 'react'
import { add, clamp, FLOATS, Sink, sub } from '../../deadwatch/ending/mesh'
import { lens } from '../land/lens'
import { live } from '../land/stage'
import { towerHigh } from '../ride/hats'
import { past, sightOf } from '../ride/sight'
import { crownOf } from '../isle/tower'
import { heightAt } from '../solid'
import type { Eye, Look, State, V3 } from '../types'
import { whereOf } from './card'
import { Do, Up } from './Film'
import { fileName, type Easel } from './make'
import type { Tape } from './memory'
import { copies, copy, download, sends, share } from './send'
import { softener, type Soft } from './soft'

// The photograph: everything stands still, one goes round him, picks his face, and presses.

/** What he can do for it (hero/act.ts), and how long he has been at it, in ticks: the instant at which one sees it best. */
const FACES: readonly { name: string; kind: string | null; after: number }[] = [
  { name: 'as he was', kind: null, after: 0 }, { name: 'looks', kind: 'look', after: 30 }, { name: 'cheers', kind: 'cheer', after: 22 }, { name: 'ta-da', kind: 'tada', after: 34 }, { name: 'shrugs', kind: 'shrug', after: 30 },
  { name: 'holds his breath', kind: 'breath', after: 150 }, { name: 'cries', kind: 'cry', after: 70 }, { name: 'yawns', kind: 'yawn', after: 48 }, { name: 'bows', kind: 'bow', after: 24 },
]
const FAR = { least: 2.6, most: 70, first: 7.4 }
/** Twice full HD; and what a phone has to make do with if its graphics card gives no more. */
const SIZES = [[3840, 2160], [2560, 1440], [1920, 1080]] as const
/** For a hand: what goes through every messenger, and is there at once. */
const HAND = [[2560, 1440], [1920, 1080]] as const
/** Milliseconds nothing has moved. */
const STILL = 420
const SOFT = 0.03, WIDE = 0.62

interface Turn { yaw: number; up: number; far: number }

export default function Photo({ tape, state, easel, upright, line, turn: turned, close, back }: {
  tape: Tape
  /** The run as it stands in the picture. */
  state: State
  easel: Easel
  upright: boolean
  /** What goes with it when it is sent: what the film says about that moment. */
  line?: string
  turn(): void
  close(): void
  /** To the film; left out, there is none. */
  back?(): void
}) {
  const { w, game } = tape
  const stage = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, readonly [number, number]>())
  const [face, setFace] = useState(() => (state.fall || state.act ? 0 : 1))
  const [soft, setSoft] = useState(true)
  const [flash, setFlash] = useState(0)
  /** He has found out that one can go round him. */
  const [goes, finds] = useState(false)
  const [thumbs, setThumbs] = useState<(string | null)[]>(() => FACES.map(() => null))
  const lensOf = useRef<Soft | null>(null)
  const [first] = useState((): Turn => ({ yaw: state.ride.yaw + (state.fall ? 0.5 : 0.62), up: 0.06, far: FAR.first + towerHigh(state) * 1.3 }))
  const at = useRef<Turn>({ ...first })
  const dirty = useRef(true)
  const sink = useMemo(() => new Sink(), [])
  const see = useMemo(() => sightOf(w, state), [w, state])

  /** He, with that face. */
  const posed = (i: number): State => {
    const { kind, after } = FACES[i]!
    return kind ? { ...state, act: { kind, tick: state.tick - after }, acting: undefined } : state
  }
  /** On his wheel it is on the way from its foot to his head: he leans, and had stood at the edge of the picture from every side but one. */
  const upon = (): V3 => {
    const { at } = state.ride, top = crownOf(state).o, high = 1.85 + towerHigh(state) * 0.42, k = clamp(high / Math.max(1, top[1] - at[1]))
    return [at[0] + (top[0] - at[0]) * k, at[1] + high, at[2] + (top[2] - at[2]) * k]
  }
  const middle = useMemo((): V3 => (state.fall ? add(state.fall.him.at, [0, 1, 0], 0.2) : state.ride.kind === 'wheel' ? upon() : add(state.ride.at, [0, 1, 0], 1.9)), [state])
  const eyeOf = ({ yaw, up, far }: Turn, wide = WIDE): Eye => {
    const way: V3 = [Math.cos(yaw) * Math.cos(up), Math.sin(up), -Math.sin(yaw) * Math.cos(up)]
    // Not into the ground: it goes along it. And not through a wall: it comes nearer.
    const over = (p: V3): V3 => {
      const land = heightAt(w.land, p[0], p[2]), roof = w.solid.under(p[0], middle[1] + 0.5, p[2])?.y ?? -Infinity
      return [p[0], Math.max(p[1], Math.max(land === land && land < middle[1] + 1.5 ? land : -Infinity, roof, w.map.sea ?? -Infinity) + 0.4), p[2]]
    }
    const to = over(add(middle, way, far)), free = past(see, middle, to)
    return { at: free < 1 ? over(add(middle, sub(to, middle), Math.max(1.6 / far, free - 0.5 / far))) : to, aim: middle, up: [0, 1, 0], wide: upright ? wide * 1.15 : wide, on: middle }
  }
  const draw = (s: State, eye: Eye, width: number, height: number, him = true): void => {
    const look: Look = { style: s.style ?? game?.style ?? 'trash', finish: s.finish, ...game?.look?.(s.game, s, w, width), face: null, inset: null, fine: true }
    const hero = live(sink, w, s, lens(eye, width, height), game?.draw && ((sk, st, shot) => game.draw!(st.game, sk, st, w, shot)), game?.hero && ((sk, st, shot) => game.hero!(st.game, sk, st, w, shot)), look.style)
    if (!him) sink.n = hero * FLOATS
    easel.painter.draw(w, s, eye, sink, hero, look)
  }
  /** The whole picture, and on which canvas it is. */
  const take = (width: number, height: number): HTMLCanvasElement => {
    const { canvas } = easel
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    const s = posed(face), eye = eyeOf(at.current)
    if (!soft || !lensOf.current) {
      draw(s, eye, width, height)
      return canvas
    }
    const shot = lens(eye, width, height)
    const high = (p: V3): number => { const q = shot.see(p); return q ? 1 - q.y / height : 0 }
    const feet: V3 = state.fall ? add(state.fall.him.at, [0, -1, 0], 0.5) : state.ride.at
    const back: V3 = [feet[0] - (eye.at[0] - feet[0]) * 4, feet[1], feet[2] - (eye.at[2] - feet[2]) * 4]
    lensOf.current.take(canvas, (him) => draw(s, eye, width, height, him), SOFT * clamp(9 / at.current.far, 0.25, 1.1), high(feet), clamp(high(back) - high(feet), 0.06, 0.5))
    return lensOf.current.canvas
  }

  const now = useRef({ take, picture: null! as (type: 'image/png' | 'image/jpeg', sizes?: readonly (readonly [number, number])[]) => Promise<Blob> })
  dirty.current = true
  useEffect(() => {
    lensOf.current = softener()
    let id = 0
    const frame = (): void => {
      id = requestAnimationFrame(frame)
      const box = stage.current!
      const k = Math.min(devicePixelRatio, 2, 1920 / Math.max(box.clientWidth, box.clientHeight))
      const [width, height] = [Math.round(box.clientWidth * k), Math.round(box.clientHeight * k)]
      if (!width || (!dirty.current && easel.canvas.width === width)) return
      dirty.current = false
      const shown = now.current.take(width, height)
      if (shown.parentElement !== box) {
        for (const c of [...box.querySelectorAll('canvas')]) c.remove()
        box.prepend(shown)
      }
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      lensOf.current?.canvas.remove()
      lensOf.current?.dispose()
      lensOf.current = null
    }
  }, [easel])

  // His faces, small: each is he himself, one a frame.
  useEffect(() => {
    let [i, id] = [0, 0]
    const small = document.createElement('canvas')
    Object.assign(small, { width: 120, height: 120 })
    const next = (): void => {
      if (i >= FACES.length) return void (dirty.current = true)
      const s = posed(i), top = crownOf(s).o
      const eye: Eye = { at: add(top, [Math.cos(first.yaw), 0.05, -Math.sin(first.yaw)], 4.4), aim: add(top, [0, 1, 0], -0.55), up: [0, 1, 0], wide: 0.42 }
      Object.assign(easel.canvas, { width: 240, height: 240 })
      draw(s, eye, 240, 240)
      small.getContext('2d')!.drawImage(easel.canvas, 0, 0, 120, 120)
      const url = small.toDataURL('image/jpeg', 0.85), k = i++
      setThumbs((t) => t.map((x, n) => (n === k ? url : x)))
      id = requestAnimationFrame(next)
    }
    id = window.setTimeout(() => (id = requestAnimationFrame(next)), 120)
    return () => (clearTimeout(id), cancelAnimationFrame(id))
  }, [state])

  const go = (yaw: number, up: number, far = 1): void => {
    const t = at.current
    at.current = { yaw: t.yaw + yaw, up: clamp(t.up + up, -0.5, 1.45), far: clamp(t.far * far, FAR.least, FAR.most) }
    dirty.current = true
    changed()
  }
  /** All of it as a file, as large as the graphics card gives it. */
  const picture = async (type: 'image/png' | 'image/jpeg', sizes: readonly (readonly [number, number])[] = SIZES): Promise<Blob> => {
    for (const [long, short] of sizes) {
      const shown = take(upright ? short : long, upright ? long : short)
      const blob = await new Promise<Blob | null>((done) => {
        try {
          shown.toBlob(done, type, 0.92)
        } catch {
          done(null)
        }
      })
      dirty.current = true
      if (blob && blob.size >= 2000) return blob
    }
    throw new Error('The graphics card gives no picture.')
  }
  now.current = { take, picture }
  const [phone] = useState(() => sends('image/jpeg'))
  /** What he has done to it, counted; and the picture of it, taken as soon as his finger is still: so the phone's sheet opens with the tap. */
  const changes = useRef({ n: 0, at: 0 }), ready = useRef<{ n: number; blob: Blob } | null>(null), painted = thumbs.every(Boolean)
  const changed = (): void => { changes.current = { n: changes.current.n + 1, at: performance.now() } }
  useEffect(changed, [face, soft, upright])
  useEffect(() => {
    if (!phone || !painted) return
    let busy = false
    const id = window.setInterval(() => {
      const { n, at } = changes.current
      if (busy || ready.current?.n === n || performance.now() - at < STILL || fingers.current.size) return
      busy = true
      void now.current.picture('image/jpeg', HAND).then((blob) => { ready.current = { n, blob } }, () => {}).finally(() => { busy = false })
    }, 120)
    return () => clearInterval(id)
  }, [phone, painted])
  /** What has become of it, for as long as it stands on the button. */
  const [did, tell] = useState<'copied' | 'late' | 'sent' | null>(null)
  useEffect(() => {
    if (did !== 'copied' && did !== 'sent') return
    const id = window.setTimeout(tell, 1800, null)
    return () => clearTimeout(id)
  }, [did])
  const press = async (what: 'send' | 'save' | 'copy'): Promise<void> => {
    setFlash((f) => f + 1)
    if (what === 'copy') return copy(picture('image/png', SIZES.slice(-1))).then(() => tell('copied'), console.error)
    const has = ready.current?.n === changes.current.n ? ready.current.blob : null
    const blob = has ?? (await picture(phone ? 'image/jpeg' : 'image/png', phone ? HAND : SIZES)), name = fileName(tape, FACES[face]!.name, phone ? 'jpg' : 'png')
    if (what === 'save') return download(blob, name)
    const how = await share(new File([blob], name, { type: blob.type }), `${line ?? ''} https://${whereOf(game)}/`.trim(), !!has)
    tell(how === 'late' || how === 'sent' ? how : null)
  }

  const acts = { press: () => void press(phone ? 'send' : 'save').catch(console.error), save: () => void press('save').catch(console.error), copy: () => { if (copies()) void press('copy') }, soft: () => setSoft(!soft), turn: turned, back: back ?? close, face: setFace, go }
  const live_ = useRef(acts)
  live_.current = acts
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      e.stopPropagation()
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const a = live_.current, k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const step: Record<string, () => void> = {
        ArrowLeft: () => a.go(-0.09, 0), ArrowRight: () => a.go(0.09, 0), ArrowUp: () => a.go(0, 0.06), ArrowDown: () => a.go(0, -0.06), a: () => a.go(-0.09, 0), d: () => a.go(0.09, 0), w: () => a.go(0, 0, 0.93), s: () => a.go(0, 0, 1.075), '+': () => a.go(0, 0, 0.93), '-': () => a.go(0, 0, 1.075),
      }
      const once: Record<string, () => void> = { Enter: a.press, c: a.copy, b: a.soft, u: a.turn, Escape: a.back, p: a.back }
      const n = Number(k)
      const act = step[k] ?? (e.repeat ? undefined : once[k] ?? (n >= 1 && n <= FACES.length ? () => a.face(n - 1) : undefined))
      if (!act) return
      e.preventDefault()
      act()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])

  // One finger or the mouse goes round him; two, or the wheel, nearer and farther.
  const apart = (): number => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0 }
  useEffect(() => {
    const box = stage.current!
    const wheel = (e: WheelEvent): void => (e.preventDefault(), live_.current.go(0, 0, Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)))
    box.addEventListener('wheel', wheel, { passive: false })
    return () => box.removeEventListener('wheel', wheel)
  }, [])

  return <div className="film film-photo" data-upright={upright} data-phone={phone || undefined} role="dialog" aria-label="A photograph">
    <div className="film-stage" ref={stage}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]) }}
      onPointerMove={(e) => {
        const was = fingers.current.get(e.pointerId)
        if (!was) return
        finds(true)
        const wide = apart()
        fingers.current.set(e.pointerId, [e.clientX, e.clientY])
        if (fingers.current.size > 1) return go(0, 0, wide / Math.max(20, apart()))
        const k = 3.4 / Math.max(320, e.currentTarget.clientWidth)
        go(-(e.clientX - was[0]) * k, (e.clientY - was[1]) * k)
      }}
      onPointerUp={(e) => fingers.current.delete(e.pointerId)} onPointerCancel={(e) => fingers.current.delete(e.pointerId)}>
      {!goes && <p className="film-hint">drag to go round him</p>}
      {flash > 0 && <div key={flash} className="film-flash" />}
    </div>
    <div className="film-faces" role="group" aria-label="His face">
      {FACES.map(({ name }, i) => <button key={name} className="film-face" aria-pressed={i === face} aria-label={name} title={name} onClick={(e) => { setFace(i); e.currentTarget.blur() }}>
        {thumbs[i] && <img src={thumbs[i]!} alt="" />}
      </button>)}
    </div>
    <div className="film-bar">
      {phone && <Do act={acts.press} main calls={did === 'late'}><Up />{did === 'late' ? 'Ready. Send' : did === 'sent' ? 'Sent' : 'Send'}</Do>}
      <Do act={acts.save} main={!phone} hint="Enter">Save</Do>
      {!phone && copies() && <Do act={acts.copy} hint="C">{did === 'copied' ? 'Copied' : 'Copy'}</Do>}
      <Do act={acts.soft} hint="B" on={soft}>Soft</Do>
      <Do act={acts.turn} hint="U">{upright ? 'Wide' : 'Upright'}</Do>
      <Do act={acts.back} hint="Esc">{back ? 'The film' : 'Close'}</Do>
      {back && <Do act={close}>Close</Do>}
    </div>
  </div>
}
