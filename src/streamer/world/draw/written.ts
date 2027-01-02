import { kit } from './kit'

// Every program of a style, as a card gets it, but written down by one that there is not: for whoever asks what stands in them (pictures.test.ts, length.check.ts).
export interface Half { type: number; src: string }
export const LOWER = 2
export function written(style: string): Half[][] {
  const all: Half[][] = []
  const known: Record<string, unknown> = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: LOWER, FRAMEBUFFER_COMPLETE: 1, drawingBufferWidth: 64, drawingBufferHeight: 64, canvas: { width: 64, height: 64 },
    createProgram: () => { const p: Half[] = []; all.push(p); return p }, createShader: (type: number) => ({ type, src: '' }), shaderSource: (s: Half, src: string) => { s.src = src }, attachShader: (p: Half[], s: Half) => { p.push(s) },
    getExtension: () => null, getParameter: () => 16384, getError: () => 0, getProgramParameter: () => true, getUniformBlockIndex: () => 0, isContextLost: () => false, checkFramebufferStatus: () => 1,
  }
  const gl = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : /^[A-Z\d_]+$/.test(String(k)) ? 0 : () => ({})) }) as unknown as WebGL2RenderingContext
  const k = kit(gl)
  all.length = 0
  k.style(style as never)
  return all
}
