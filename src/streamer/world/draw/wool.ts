import type { GL } from './gpu'

/** A handful of wool brushed in several directions. Lay a shadow alongside
 * each strand. Another channel keeps the little craters left by the needle. */
export function* wool(gl: GL): Generator<void, WebGLTexture> {
  const n = 256, bits = n - 1
  let seed = 53019
  const rnd = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  const index = (x: number, y: number) => ((y & bits) * n + (x & bits)) * 4
  const field = new Float32Array(n * n * 4)
  function dab(x: number, y: number, value: number, channel: number) {
    const a = x - Math.floor(x), b = y - Math.floor(y)
    field[index(x, y) + channel]! += value * (1 - a) * (1 - b)
    field[index(x + 1, y) + channel]! += value * a * (1 - b)
    field[index(x, y + 1) + channel]! += value * (1 - a) * b
    field[index(x + 1, y + 1) + channel]! += value * a * b
  }
  for (let i = 0; i < 5632; i++) {
    if (!(i % 256)) yield
    let x = rnd() * n, y = rnd() * n
    const a = 2.4 * Math.sin(x * Math.PI / 64) + 1.7 * Math.cos(y * Math.PI / 64) + 2.32 * rnd()
    const bend = 0.124 * (rnd() - 0.5)
    const cx = Math.cos(bend), cy = Math.sin(bend)
    let dx = Math.cos(a), dy = Math.sin(a)
    const l = 8 + 26 * rnd(), v = rnd() * 55 - 19
    for (let j = 0; j < l; j++) {
      const turn = dx * cx - dy * cy
      dy = dx * cy + dy * cx
      dx = turn
      const strength = Math.min(1, j / 4, (l - j) / 5)
      dab(x, y, strength * v, 0)
      dab(x - dy, y + dx, -strength * 12, 0)
      dab(x, y, strength * v, 2)
      x += dx
      y += dy
    }
  }
  for (let i = 0; i < 980; i++) {
    if (!(i % 150)) yield
    const x = rnd() * n, y = rnd() * n
    const k = 0.45 + rnd() * 1.5
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
      const d = (a * a + b * b) / k
      dab(x + a, y + b, -156 * Math.exp(-d * 0.47), 1)
      dab(x + a, y + b - 1.6, 53 * Math.exp(-d * 0.31), 1)
    }
  }
  const data = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < data.length; i += 4) {
    if (!(i % 131072)) yield
    data[i] = 129 + field[i]! * 2.1
    data[i + 1] = 135 + field[i + 1]!
    data[i + 2] = 80 + field[i + 2]! * 1.86
    data[i + 3] = rnd() * 255
  }
  const texture = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  return texture
}
