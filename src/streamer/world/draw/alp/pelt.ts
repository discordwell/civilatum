import { breath, openTexture, type GL } from '../gpu'

const N = 512, BITS = N - 1
/** Hairs, and tiles, over the whole width of the picture: it goes round without a seam. */
const HAIRS = 88

/**
 * What his skin and his cheese are made of, close by. Red: hairs that lie along v, each over the ones that begin farther up. Green: how the hair comes together in locks, broader and longer than a hair. Blue: soft
 * blots of three sizes. Alpha: cells, as on damp or wrinkled skin, bright in their middle and dark between them.
 */
export function* pelt(gl: GL): Generator<void, WebGLTexture> {
  let seed = 90210
  const rnd = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const tired = breath(), hair = new Float32Array(N * N).fill(0.16), lock = new Float32Array(N * N), blot = new Float32Array(N * N), cell = new Float32Array(N * N)
  // Hairs: from root to tip, brighter as they come up, and each covers what it lies on.
  for (let i = 0; i < 5200; i++) {
    if (!(i % 64) && tired()) yield
    const x = Math.floor(rnd() * HAIRS * 3) / (HAIRS * 3) * N + rnd() * 1.6, y = rnd() * N, long = 46 + rnd() * 84, own = 0.5 + rnd() * 0.5, sway = (rnd() - 0.5) * 7, turn = rnd() * 6.28, half = 1 + rnd() * 1.1
    for (let j = 0; j < long; j++) {
      const t = j / long, mid = x + sway * t * t + 1.1 * Math.sin(turn + t * 4), wide = half * Math.min(1, (1 - t) * 2.6)
      for (let k = Math.floor(mid - wide); k <= mid + wide + 1; k++) {
        const off = (k - mid) / Math.max(wide, 0.3)
        if (Math.abs(off) > 1.15) continue
        const at = ((Math.floor(y + j) & BITS) * N) + (k & BITS), body = own * (0.3 + 0.7 * t) * (1 - 0.55 * off * off), k_ = Math.min(1, (1.15 - Math.abs(off)) * 2.4) * Math.min(1, j / 5)
        hair[at] = hair[at]! * (1 - k_) + body * k_
      }
    }
  }
  yield
  for (let i = 0; i < 620; i++) {
    if (!(i % 16) && tired()) yield
    const x = rnd() * N, y = rnd() * N, long = 110 + rnd() * 150, own = rnd(), half = 7 + rnd() * 13, sway = (rnd() - 0.5) * 34
    for (let j = 0; j < long; j++) {
      const t = j / long, mid = x + sway * t * t, wide = half * (1 - t * 0.86)
      for (let k = Math.floor(mid - wide); k <= mid + wide; k++) {
        const off = (k - mid) / wide, at = ((Math.floor(y + j) & BITS) * N) + (k & BITS), k_ = Math.max(0, 1 - off * off) * Math.min(1, j / 14)
        lock[at] = lock[at]! * (1 - k_) + (own * 0.45 + 0.55 * t) * k_
      }
    }
  }
  yield
  for (const [n, much] of [[6, 0.5], [17, 0.3], [47, 0.2]] as const) {
    const grid = Float32Array.from({ length: n * n }, rnd)
    for (let y = 0; y < N; y++) {
      if (tired()) yield
      const v = (y / N) * n, j = Math.floor(v), b = (v - j) ** 2 * (3 - 2 * (v - j)), row = j * n, next = ((j + 1) % n) * n
      for (let x = 0; x < N; x++) {
        const u = (x / N) * n, i = Math.floor(u), a = (u - i) ** 2 * (3 - 2 * (u - i)), i1 = (i + 1) % n
        blot[y * N + x]! += much * ((grid[row + i]! * (1 - a) + grid[row + i1]! * a) * (1 - b) + (grid[next + i]! * (1 - a) + grid[next + i1]! * a) * b)
      }
    }
  }
  // Cells: one point in each square of a grid, and how much nearer the first of them is than the second.
  const C = 34, points = Float32Array.from({ length: C * C * 2 }, () => 0.12 + 0.76 * rnd())
  for (let y = 0; y < N; y++) {
    if (tired()) yield
    for (let x = 0; x < N; x++) {
      const u = (x / N) * C, v = (y / N) * C, i = Math.floor(u), j = Math.floor(v)
      let [one, two] = [9, 9]
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
        const k = (((j + b + C) % C) * C + ((i + a + C) % C)) * 2, d = Math.hypot(i + a + points[k]! - u, j + b + points[k + 1]! - v)
        if (d < one) [one, two] = [d, one]
        else if (d < two) two = d
      }
      cell[y * N + x] = Math.min(1, (two - one) * 1.7)
    }
  }
  yield
  const data = new Uint8Array(N * N * 4)
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = 255 * Math.min(1, Math.max(0, hair[i]!))
    data[i * 4 + 1] = 255 * Math.min(1, lock[i]!)
    data[i * 4 + 2] = 255 * Math.min(1, blot[i]!)
    data[i * 4 + 3] = 255 * cell[i]!
  }
  const texture = gl.createTexture()!
  openTexture(gl, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  return texture
}
