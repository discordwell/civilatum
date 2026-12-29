import type { Look } from './types'

/** Where in the picture the eye has what it looks at, -1 to 1 from left to right and from bottom to top, and its height in metres. */
interface Place { x: number; y: number; size: number }

/** A face wider than this share of the picture leaves no room to roll beside it. */
const WIDE = 0.28
/** He and his wheel, from his middle to either side, in metres; and in a fall what catches him, and the question that stands
 * over your head and is wider than your face. */
const HALF = 1.5, FALLS = 2.3
/** The cheese comes down behind him, and is in the picture too: so much of it to his left. */
const CHEESE = 4
/** From the way to the top of his helmet, and as far again as the picture gives when he comes down with a thump. */
const HIGH = 4.1 + 0.7
/** What a viewer asks stands right over your head, up to this share of its height when it is long. */
export const ASKS = 0.23
/** Over a face he rolls further left and is seen from further off, this many metres from top to bottom; and he is over what
 * is asked there too, up to this share of its height, and at the top the button with him. */
const OVER = { x: -0.46, size: 14.6, note: 0.17, top: 0.34 }

/** He rolls over your face, or hangs over it, because there is no room beside it. */
export const overFace = ({ face }: Look) => !!face && face.w > WIDE
const below = (face: { y: number; h: number }) => face.y + face.h / 2 > 0.5
/**
 * With the whole Heap in the picture he would stand behind your face, where that is in the right corner of half a stream:
 * the eye goes round so far that he is beside it.
 */
export const turnedFrom = (look: Look) => (overFace(look) && look.face!.x > 0.1 && below(look.face!) ? 0.6 : 0)

/**
 * Your face lies over a corner of the picture. On the whole stream he rolls beside it. On half of it he would lose the way
 * ahead to that, so there he rolls over it; and while he falls he swings out beside it, so that one sees what catches him.
 * From one to the other, and when your face comes or goes, he glides (`time` seconds since the last picture).
 * A picture that hangs upside down is laid out as it is drawn, with your face in an upper corner (glitcheye.ts, `overhead`).
 */
export function aside() {
  let dx = 0, dy = 0
  return <P extends Place>(p: P, falls: boolean, look: Look, aspect: number, time: number, top = false): P => {
    const { face } = look
    const tight = overFace(look)
    const size = tight ? Math.max(p.size, OVER.size) : p.size
    let { x, y } = p
    if (falls) x = Math.max(x, (2 * CHEESE) / (size * aspect) - 1)
    if (face && tight && !falls) {
      const note = (top ? OVER.top : OVER.note) * face.h
      x = OVER.x
      y = below(face) ? Math.max(y, 1 - 2 * (face.y - note)) : Math.min(y, 1 - 2 * (face.h + note + HIGH / size))
    } else if (face) {
      const room = (falls && tight ? FALLS : HALF) / (size * aspect)
      x = face.x < 0.1 ? Math.max(x, 2 * (face.x + face.w + room) - 1) : Math.min(x, 2 * (face.x - room) - 1)
    }
    // Round what is asked over your head, not through it: aside before he goes down, and up before he comes back over it. In a
    // fall the whole view changes within a fifth of a second.
    const k = (rate: number) => 1 - Math.exp(-time * rate)
    dx += (x - p.x - dx) * k(falls ? 20 : tight ? 4 : 9)
    dy += (y - p.y - dy) * k(falls || (tight && !top) ? 14 : 7)
    return { ...p, size, x: p.x + dx, y: p.y + dy }
  }
}
