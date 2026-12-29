import { hex } from '../../deadwatch/ending/mesh'
import type { RGB } from '../types'

/** The first colour of each place, as its folder's tab and its card have it. */
export const COATS: Record<string, RGB> = {
  plate: hex(0xb5c4d2), trail: hex(0xf5c257), exit: hex(0xf0793c), coast: hex(0xff8fb0), flips: hex(0x4f9dff), rally: hex(0xffffff), heap: hex(0xfff5d7), under: hex(0x39ff88), ring: hex(0x7ccf5a),
}
