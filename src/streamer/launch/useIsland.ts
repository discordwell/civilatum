import { useEffect, useRef, useState } from 'react'
import { drawsGl } from '../builds/MouseView'
import type { Loaded } from '../builds/worldGame'
import { load, loadedAny } from '../builds/worldLoad'

// The show is on the island he made, if that is there when it begins: it has been in the window until now, and is taken over.
// Where it is not, or cannot be drawn, or less motion is asked for, the drawn one runs, and goes on running.

type Part = typeof import('./island/Island')
let part: Part | null = null

/** To be called before he can publish: then the show goes on in the picture in which he does. `level`: the round of it he plays. */
export async function prepareIsland(level = 0): Promise<void> {
  await Promise.all([import('./island/Island').then((p) => (part = p)), load('bigCheese', level, () => new Promise((go) => setTimeout(go)))])
}
const there = () => {
  const g = part && loadedAny('bigCheese')
  return g && { g, Island: part!.Island }
}

export interface TheIsland {
  g: Loaded
  Island: Part['Island']
  /** Its first picture is there; until then the drawn one is to be seen. */
  shown: boolean
  onShown: () => void
  /** It broke: the drawn one goes on. */
  cannot: () => void
}

/** `late`: so many seconds of the show may go by before the first picture of the island, and then it stays the drawn one. */
export function useIsland(at: number, level: number, still: boolean, late = 0.1): TheIsland | null {
  const [can, cannot] = useState(() => !still && drawsGl())
  const [got, set] = useState(() => (can ? there() : null))
  const [shown, show] = useState(false)
  const from = useRef(at)
  useEffect(() => {
    // A stream that was reloaded stands still until he goes on with it: time enough to build all of it again.
    if (!got && can) prepareIsland(level).then(() => set(there()), console.error)
  }, [])
  const missed = !shown && at - from.current > late
  useEffect(() => {
    if (missed) cannot(false)
  }, [missed])
  return can && got && !missed ? { ...got, shown, onShown: () => show(true), cannot: () => cannot(false) } : null
}
