// The picture of an ending.
import type { MakeEnding } from './ending'

export const makeEnding: MakeEnding = ({ scene }) => {
  const c = scene.getContext('2d')
  if (!c) return null
  return {
    draw(f) {
      c.setTransform(f.dpr, 0, 0, f.dpr, 0, 0)
      c.fillStyle = f.won ? '#123' : '#300'
      c.fillRect(0, 0, f.w, f.h)
      c.fillStyle = '#fff'
      c.font = '800 40px sans-serif'
      c.fillText(`${f.won ? 'WON' : 'LOST'} ${f.streak} ${f.sec.toFixed(2)}`, 20, 60)
    },
    dispose() {},
  }
}
