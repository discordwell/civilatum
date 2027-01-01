import { useEffect, useRef, useState } from 'react'
import { MAPS } from '../world/maps'
import { climbing } from '../world/places/heap/gate'
import { buildWorld } from '../world/land/build'
import { rest } from '../world/land/rest'
import { create } from '../world/ride'
import type { State as World_, World } from '../world/types'
import { WorldView, type Lever } from '../world/view'
import type { Box } from './places'
import type { State } from './types'

/** The island is built a slice at a time, once for the page. */
let island: Promise<World> | null = null
const raised = (): Promise<World> => (island ??= (async () => {
  const work = buildWorld(MAPS.island)
  for (;;) {
    const slice = work.next()
    if (slice.done) return slice.value
    await rest()
  }
})())

/**
 * The climb alone, where it stands: on the Heap in the middle of the island. Whoever holds the run steps it in `frame` and hands the state back; `lit` is the button at the top:
 * this climb can finish the game. `face` is the corner that your face has, in CSS pixels of the box.
 */
export function RollView({ frame, lit = false, face = null, press, lever }: {
  frame: (now: number) => State
  lit?: boolean
  face?: Box | null
  /** The title or the pause was pressed with the pointer: the key that does the same (menu.ts menuKey). */
  press?: (key: string) => void
  lever?: { current: Lever | null }
}) {
  const [world, setWorld] = useState<World | null>(null)
  useEffect(() => { void raised().then(setWorld) }, [])
  const run = useRef<World_ | null>(null)
  if (!world) return <p className="roll-wait">The island is being built</p>
  const stage = (now: number): World_ => {
    const s = (run.current ??= Object.assign(create(world, { ride: 'wheel', seed: 1, at: world.spots['heap.gate'] }), { auto: true }))
    climbing(s, frame(now))
    s.lit = lit
    return s
  }
  return <WorldView world={world} frame={stage} eye={() => { throw new Error('the climb has an eye of its own') }} look={{ face, press }} lever={lever} />
}
