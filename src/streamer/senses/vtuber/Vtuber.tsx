// A VTuber: the face viewers see of a player with no webcam. (user, 2026-12-22) "if you don't, the game will let you
// pick a VTuber avatar & TTS so you can type and it'll read your 'responses' live to you."
//
// It takes what the cartoon face takes (senses/avatar/XqcFace.tsx) and moves on the same rig. React draws the SVG once;
// one animation-frame loop writes the attributes that changed.
import { useId, useLayoutEffect, useRef } from 'react'
import { CutEdge, readPose, type XqcFaceProps } from '../avatar/XqcFace'
import { goneAside, restingMotion, rigTarget, slide, stepRig, type Rig, type RigMotion } from '../avatar/rig'
import type { FaceMood } from '../avatar/types'
import { AT_REST, Wearing, dresser, ownParts } from '../stuff/Wearing'
import type { StuffId } from '../stuff/types'
import type { Painted } from './kit'
import { character } from './cast'
import type { VtuberId } from './cast'

/** With no camera, how long a new mood opens with its biggest face: a key pressed to rage rages now, not in a while. */
const BURST_SEC = 1.7

/** The mood's biggest face over the target, for as long as `since` (seconds into the mood) is in the burst. */
function burst(r: Rig, mood: FaceMood, since: number): Rig {
  if (since > BURST_SEC || (mood !== 'happy' && mood !== 'frustrated')) return r
  if (mood === 'happy')
    return { ...r, smile: 1, open: 1, drop: 1, laugh: 1, eyeL: 0, eyeR: 0, browL: 0.7, browR: 0.7, pitch: -8, blush: 1 }
  return { ...r, open: 0.95, drop: 0.9, furrow: 1, rage: 1, shake: 1, lean: 0.9, frown: 0, smile: 0, eyeL: 1, eyeR: 1 }
}

const NOTHING: readonly StuffId[] = []

/** Cut out of the room: head and shoulders, with air for what flies off (desk/grid.ts FACE_WIDE is its shape). */
const CUT = '30 -30 340 370'

/** With things on him he needs so much room, from the bird on one shoulder to the lamp on the other (stuff.css has it too). */
const LADEN = 368
/** The part of the drawing a window shows: whole from its bottom edge up, closer in when small, as wide as it is. */
function viewBox(w: number, h: number, preview: boolean, laden: boolean): string {
  if (!(w > 0 && h > 0)) return '0 0 400 340'
  const small = !preview && w < 260
  const s = Math.min(h / (small ? 334 : 376), w / (laden ? LADEN : small ? 244 : 330))
  return `${200 - w / s / 2} ${340 - h / s} ${w / s} ${h / s}`
}

/** A directory preview starts partway through its idle and only needs twelve pictures a second. */
export function Vtuber(given: XqcFaceProps & { who: VtuberId; previewAt?: number }) {
  const { previewAt } = given
  const { who, pose, mood = 'neutral', voice, at, className, label = 'This is you', cut = false, left, wears = NOTHING, worn, edge } = given
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const props = useRef({ pose, mood, voice, at, left, worn })
  props.current = { pose, mood, voice, at, left, worn }
  const on = wears.join()
  const { Drawing, paint } = character(who)
  useLayoutEffect(() => {
    const root = svg.current
    if (!root) return
    const els = new Map<string, Element[]>()
    const dress = dresser(root)
    for (const el of ownParts(root)) {
      const part = el.getAttribute('data-part')!
      els.set(part, [...(els.get(part) ?? []), el])
    }
    const shown = new Map<string, string>()
    const apply = (next: Painted): void => {
      for (const [part, attrs] of Object.entries(next)) {
        const to = els.get(part)
        if (!to) continue
        for (const [k, v] of Object.entries(attrs)) {
          const key = `${part} ${k}`
          if (shown.get(key) === v) continue
          shown.set(key, v)
          for (const el of to) el.setAttribute(k, v)
        }
      }
    }
    const fit = (): void => {
      if (cut) return root.setAttribute('viewBox', CUT)
      const box = root.getBoundingClientRect()
      root.setAttribute('viewBox', viewBox(box.width, box.height, previewAt !== undefined, on !== ''))
    }
    fit()
    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    resized?.observe(root)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let motion: RigMotion | null = null
    let last = performance.now()
    let raf = 0
    const start = last - (previewAt ?? 0) * 1000
    let was = props.current.mood
    let moodAt = -BURST_SEC
    const draw = (now: number): void => {
      const p = props.current
      const t = p.at ?? (now - start) / 1000
      if (p.mood !== was) {
        was = p.mood
        moodAt = t
      }
      const read = readPose(p.pose)
      let target = rigTarget(read, p.mood, p.voice ?? {}, t, p.left)
      if (!read?.mouth) {
        // A VTuber talks with the whole mouth.
        if (p.voice?.talk) target = { ...target, open: Math.min(1, target.open * 1.6) }
        if (p.at === undefined) target = burst(target, p.mood, t - moodAt)
      }
      if (p.at !== undefined || !motion) motion = restingMotion(target)
      else stepRig(motion, target, (now - last) / 1000)
      last = now
      const next = paint(motion.at, motion.vel, t, reduce?.matches ? 0 : 1)
      const x = slide(motion.at.roll * 0.85 + motion.at.slump * 4, 220, { cut, left: p.left ?? false, laden: on !== '' }) + goneAside(motion.at, 420, p.left)
      const w = on === '' ? AT_REST : (p.worn?.() ?? AT_REST)
      next.who = { ...next.who, transform: `translate(${(x + w.jolt).toFixed(1)} ${(-w.lift).toFixed(1)}) ${next.who?.transform ?? ''}` }
      apply(next)
      if (on !== '') dress(w, t, reduce?.matches ? 0 : 1)
    }
    draw(last)
    const frame = (now: number): void => {
      raf = requestAnimationFrame(frame)
      if (previewAt !== undefined && (document.hidden || reduce?.matches || now - last < 1000 / 12)) return
      draw(now)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      resized?.disconnect()
    }
  }, [paint, cut, previewAt, on, left])
  const id = (name: string): string => `${uid}-${name}`
  const url = (name: string): string => `url(#${id(name)})`
  const drawing = (
    <>
      <Drawing id={id} url={url} />
      {on !== '' && <Wearing who={who} ids={wears} id={id} flip={left} room={!cut} />}
    </>
  )
  return (
    <svg
      key={`${who} ${cut}`}
      ref={svg}
      className={className}
      viewBox={cut ? CUT : '0 0 400 340'}
      data-cut={cut || undefined}
      role="img"
      aria-label={label}
      data-vtuber={who}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      {cut ? (
        <>
          <CutEdge id={id('edge')} wide={5} color={edge} />
          <g filter={url('edge')}>{drawing}</g>
        </>
      ) : (
        drawing
      )}
    </svg>
  )
}
