import { useEffect, useRef, useState } from 'react'
import { drawsGl } from '../builds/MouseView'
import type { Loaded } from '../builds/worldGame'
import { load, loaded } from '../builds/worldLoad'

// The show is on the island he made, if that is there when it begins: it has been in the window until now, and is taken over.
// Where it is not, or cannot be drawn, or less motion is asked for, the drawn one runs, and goes on running.

type Part = typeof import('./island/Island')
let part: Part | null = null
const fetchPart = () => import('./island/Island').then((p) => (part = p))

/** To be called before he can publish: then the show begins in the picture in which he does. */
export async function prepareIsland(level = 0): Promise<void> {
  await Promise.all([fetchPart(), load('bigCheese', level, () => new Promise((go) => setTimeout(go)))])
}

/** So long the drawn show is not yet the show. */
const LATE = 0.1

export function useIsland(at: number, level: number, still: boolean): { g: Loaded; Island: Part['Island'] } | null {
  const [can] = useState(() => !still && drawsGl())
  const now = useRef(at)
  now.current = at
  const [got, set] = useState(() => {
    const g = can && part ? loaded('bigCheese', level) : null
    return g && { g, Island: part!.Island }
  })
  useEffect(() => {
    // A stream that was reloaded stands still until he goes on with it: time enough to build it again.
    if (got || !can) return
    const from = now.current
    let here = true
    prepareIsland(level).then(() => {
      const g = loaded('bigCheese', level)
      if (here && g && now.current - from < LATE) set({ g, Island: part!.Island })
    }, console.error)
    return () => {
      here = false
    }
  }, [])
  return got
}
