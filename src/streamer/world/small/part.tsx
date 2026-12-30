// ?game=streamer&only=world-small: things everybody knows, at their true size, on the real island. Without more: all of them on stands, and one rolls past (W A S D).
//   &thing=mug one of them beside him; &on=plate|grass|road, &round=(radians round it), &back=(metres from it), &far=1 as it is drawn from far away
//   &scene=plate|grass|road a drawer that was emptied there (scenes.ts), &empty=1 the same picture without it, to see what it costs  &small=1 all of them, 60 pixels each  &still=1 nothing moves
import { useEffect, useMemo, useRef } from 'react'
import { buildNow } from '../land/build'
import { create, eyeOf as behind, step } from '../ride'
import { heightAt } from '../solid'
import { smalls } from '../things/small'
import type { Eye, State } from '../types'
import { WorldView } from '../view'
import { alone, eyeOf, laidOut, MIDDLE, sheetEye, spotOf, triangles } from './lay'
import { SCENES } from './scenes'

const query = new URLSearchParams(location.search)
const num = (key: string): number | undefined => (query.get(key) === null ? undefined : Number(query.get(key)))
const thing = query.get('thing') ?? '', on = query.get('on') ?? ''
const scene = smalls[thing] ? alone(thing, on in MIDDLE ? on as keyof typeof MIDDLE : undefined, num('round'), num('back')) : SCENES[query.get('scene') ?? '']
const sheet = query.has('small'), far = query.has('far'), still = query.get('still') === '1' || !!scene || sheet

export default function SmallPart() {
  const world = useMemo(() => buildNow(laidOut({ scenes: scene && !query.has('empty') ? [scene] : [], row: !scene && !sheet, sheet, far })), [])
  const land = (x: number, z: number): number => (scene?.of === 'plate' ? 4 : heightAt(world.land, x, z))
  const run = useRef<State>()
  run.current ??= create(world, { ride: 'wheel', seed: 1, bugs: [], at: scene ? spotOf(scene, land) : world.spots.start })
  const held = useRef(new Set<string>()), time = useRef(0)
  useEffect(() => {
    const down = (e: KeyboardEvent) => held.current.add(e.code), up = (e: KeyboardEvent) => held.current.delete(e.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    Object.assign(window, { small: { list: triangles, names: Object.keys(smalls) } })
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  const frame = (now: number): State => {
    const s = run.current!, k = (c: string) => Number(held.current.has(c))
    for (let ticks = Math.min(5, Math.floor((now - time.current) * 0.06)); ticks > 0 && !still; ticks--) {
      step(world, s, { drive: k('KeyW') - k('KeyS'), lean: k('KeyD') - k('KeyA'), jump: !!k('Space'), squeak: false })
      time.current = now
    }
    return s
  }
  const eye = (_: unknown, s: State): Eye => (sheet ? sheetEye : scene ? eyeOf(scene, land) : behind(world, s))
  return <main style={{ position: 'fixed', inset: 0 }}><WorldView world={world} frame={frame} eye={eye} still={still} look={{ style: 'trash' }} /></main>
}
