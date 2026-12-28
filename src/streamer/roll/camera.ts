import { add, dot, sub, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { aside } from './aside'
import { courseOf, floor, gapAt, nextGap } from './course'
import { along } from './fall'
import { clamp, ease, mix, wrap } from './math'
import { spotAt } from './model'
import type { Look, Shot, State } from './types'

// The eye: no perspective, from the open side and a little above, his feet always at the same spot of the picture. It
// knows where it was, so that it can ease; the rules know nothing of it.

/** Heights of the picture in metres, for a ride of 9.1 (Feel.size moves them all). */
const SIZE = { ride: 9.1, crouch: 8.6, lip: 12, slip: 11.5, drop: 16, well: 28, whole: 40, top: 7 }
/** Where his feet are, in the picture: -1 to 1 from left to right and from bottom to top. */
const FEET = { x: -0.36, y: -0.42 }
const DEEP = 90

function ortho(f: Frame, width: number, height: number, depth: number, dx = 0, dy = 0) {
  const { x, y, z, o } = f
  const a = 2 / width, b = 2 / height, c = -2 / depth
  return new Float32Array([
    x[0] * a, y[0] * b, z[0] * c, 0,
    x[1] * a, y[1] * b, z[1] * c, 0,
    x[2] * a, y[2] * b, z[2] * c, 0,
    dx - dot(o, x) * a, dy - dot(o, y) * b, -dot(o, z) * c, 1,
  ])
}

/** Where a place in the world stands in the picture, 0 to 1 from its left and from its top: for words laid over it. */
export function onPicture({ vp, flip }: Shot, [x, y, z]: V3): { left: number; top: number } {
  const u = vp[0] * x + vp[4] * y + vp[8] * z + vp[12]
  const v = vp[1] * x + vp[5] * y + vp[9] * z + vp[13]
  return { left: 0.5 + (u * flip) / 2, top: 0.5 - v / 2 }
}

/** What it wants to look at, before any easing. */
interface Want { at: V3; turn: number; size: number; x: number; y: number }

function wanted(s: State): Want {
  const c = courseOf(s)
  const f = s.fall
  if (f) {
    const m = along(f.mouse, f.time)
    const size = f.kind === 'slip' ? SIZE.slip : f.kind === 'well' ? mix(SIZE.drop, SIZE.well, clamp((f.deep - 8) / 13)) : SIZE.drop
    // Out of the world and in again: the eye stays about where the way is.
    const up = f.by === 'void' ? clamp(m.up, floor(c, f.from) - 3, floor(c, f.from) + 4) : m.up
    return { at: spotAt([m.turn, m.out, up]), turn: m.turn, size, x: -0.2, y: f.kind === 'slip' ? -0.2 : -0.08 }
  }
  const turn = c.shape.bearing(s.x)
  const at = spotAt([turn, c.shape.rad(s.x) + s.z * 0.35, mix(floor(c, s.x), s.height, 0.54)])
  let size = mix(SIZE.ride, SIZE.crouch, ease(s.charge))
  const gap = nextGap(c, s.x)
  const leap = s.jumping && !s.fall
  if ((gap && (gap.from - s.x) / Math.max(1.5, s.speed) < 1.5) || (leap && (gapAt(c, s.x) || s.vy > 4)) || (leap && s.boost)) size = SIZE.lip
  if (s.goal && s.course === 'full') size = SIZE.top
  return { at, turn, size, ...FEET }
}

export function camera() {
  let mode = ''
  let tick = -1
  let shown: Want | null = null
  let cut: { from: Want; to: Want; age: number } | null = null
  let size = 0
  let far = 0
  const clear = aside()

  return (s: State, width: number, height: number, look: Look = {}): Shot => {
    const c = courseOf(s)
    const aspect = width / height
    const past = (s.tick - tick) / 60
    const fresh = tick < 0 || past < 0 || past > 1.5
    const time = fresh || look.calm ? 1 : past
    tick = s.tick
    const small = (look.px ?? 600) < 300
    const want = clear(wanted(s), !!s.fall, look, aspect, time)

    // From one way of looking to another within half a second; along the way it is simply there.
    const now = `${s.fall ? s.falls.length + s.fall.kind : ''}${s.reset}`
    if (now !== mode && shown && !fresh && !look.calm) cut = { from: shown, to: want, age: 0 }
    mode = now
    let { at, turn, x, y } = want
    if (cut) {
      cut.age += time
      const k = 1 - ease(cut.age / 0.5)
      if (k <= 0) cut = null
      else {
        at = add(at, sub(cut.from.at, cut.to.at), k)
        turn += wrap(cut.from.turn - cut.to.turn) * k
        x += (cut.from.x - cut.to.x) * k
        y += (cut.from.y - cut.to.y) * k
      }
    }
    shown = { at, turn, size, x, y }

    const k = s.feel.size / SIZE.ride
    const goal = Math.max(small ? Math.min(16, want.size * k) : want.size * k, 10.5 / aspect)
    size = fresh ? goal : size + (goal - size) * (1 - Math.exp(-time * 7))
    // Standing, or a while after the top, it draws back until the whole Heap is in the picture; the first key brings it back.
    const title = s.menu?.kind === 'title'
    const rest = s.goal ? (s.tick - s.goalTick!) / 60 - 2 : s.still
    const back = title ? 1 : small || s.fall ? 0 : ease((rest - 3) / 4)
    far = fresh ? back : back > far ? back : Math.max(back, far - time * 2)
    const all = ease(far)
    const top = floor(c, c.long)
    const whole = Math.max(s.course === 'test' ? 19 : SIZE.whole, 48 / aspect)
    const high = mix(size, whole, all)

    const o: V3 = [mix(at[0], 0, all), mix(at[1], top * 0.45, all), mix(at[2], 0, all)]
    const jolt = 0.06 * clamp(1 - (s.tick - s.landed) / 10) * (look.calm ? 0 : 1)
    const view = turned(o, turn - 0.4, -0.37)
    const light = turned(o, turn - 0.88, -0.96)
    const span = high * 2.3
    return {
      vp: ortho(view, high * aspect, high, DEEP, mix(x, -0.16, all), mix(y, 0, all) - jolt),
      sun: ortho(light, span, span, Math.max(62, span * 1.6)),
      view, eye: view.z, key: light.z, aim: at, size: high, deep: DEEP,
      flip: 1, inside: 0, night: 0,
    }
  }
}
