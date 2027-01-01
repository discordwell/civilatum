// The one way in to publishing, for P, for a click on Publish, and for whoever finds another way to press it: pressPublish().
// It ends the run, so the first press only asks, at the button; the second, while the question stands, does it. With a feature
// still to test the sim says so at once.
import { useSyncExternalStore } from 'react'
import { showReady } from '../../../launch'
import { publishable } from '../../../sim/systems/build'
import { cue } from '../../audio/engine'
import { act, getState } from '../../store'

/** How long the question stands. */
const ASK_MS = 5000

let asked = false
let timer = 0
const subs = new Set<() => void>()

function ask(on: boolean): void {
  window.clearTimeout(timer)
  if (on) {
    timer = window.setTimeout(() => ask(false), ASK_MS)
    cue('publishAsk')
  }
  asked = on
  for (const l of subs) l()
}

/** The question alone, for him who rolls onto the button at the top of Big Cheese: that never publishes by itself. */
export function askPublish(): void {
  if (publishable(getState()) && !asked) ask(true)
}

/** Publish, pressed once. */
export function pressPublish(): void {
  if (publishable(getState()) && !asked) return askPublish()
  if (asked) ask(false)
  act({ type: 'build/publish', ...(!showReady() && { loads: true as const }) })
}

/** The question stands. */
export const useAsked = (): boolean =>
  useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    () => asked,
    () => asked,
  )
