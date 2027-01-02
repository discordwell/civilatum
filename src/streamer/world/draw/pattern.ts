import { body } from './body'
import { dairy } from './dairy'
import { portrait } from './portrait'
import type { Sculpt } from './sculpt'

export function* pattern(m: Sculpt, alp = false) {
  yield* portrait(m, alp)
  yield
  yield* body(m)
  yield
  yield* dairy(m, false)
  yield* dairy(m, true)
}
