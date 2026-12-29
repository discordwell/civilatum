import { cloud } from '../../roll/props/storm'
import { at, box, halfPi, hex, ink, mix3, piece, puff, sides, white, type Frame, type Sink, type View } from './paint'

const overcast = piece((s, f) => cloud(s, f))
const rain = hex(0x686299)
interface Storm extends View { flash?: number, chase?: number, glare?: number }
export function stormCloud(s: Sink, f: Frame, p: Storm = {}) {
  const { flash = 0, chase = 0, glare = 0, far } = p
  const face = at(f, [0, 1.771 + chase * 0.344, 0], halfPi + glare, 0.246 * chase, 0.128 * chase)
  if (!far && flash === 0) overcast(s, face)
  else if (!far) cloud(s, face, flash)
  else {
    const tint = mix3(rain, white, flash)
    puff(s, at(face, [0, 1.541, 0]), [2.29, 1.616, 1.42], tint, 8)
    for (const k of sides) {
      puff(s, at(face, [1.968 * k, 1.014, 0]), [1.126, 1.018, 1.066], tint, 6)
      puff(s, at(face, [0.798 * k, 1.198, 1.273]), [0.466, 0.479, 0.204], white, 5)
      puff(s, at(face, [0.686 * k, 1.112, 1.46]), [0.164, 0.219, 0.132], ink, 4, 0, 2)
      box(s, at(face, [0.79 * k, 1.548, 1.433], 0, 0, k * 0.398), [0.679, 0.144, 0.125], ink)
    }
  }
}

export function stormWall(s: Sink, f: Frame, p: Storm = {}) {
  const { far, flash = 0, chase = 0 } = p
  for (let i = -4; i <= 4; i++) {
    const wave = (0.5 + 0.5 * Math.cos(2.57 * i + chase * 4))
    const bank = at(f, [-3 + wave, 0, i * 3.6])
    const tint = mix3(hex(0x434375), rain, wave + flash * 0.275)
    puff(s, at(bank, [0, 3, 0]), [2.724, 5.57, 3.21], tint, far ? 5 : 9)
    puff(s, at(bank, [-1, 7 + wave, 0]), [3.11, 2.99, 3.341], tint, far ? 5 : 9)
  }
  for (let i = -2; i <= 2; i++) {
    stormCloud(s, at(f, [1.4 - Math.abs(i) * 0.41, 1.641 + i % 2, i * 5.321]), {
      far, chase, flash: i === 0 ? flash : 0, glare: i * 0.124 + (p.glare ?? 0),
    })
  }
}
