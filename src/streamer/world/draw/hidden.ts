// What lay behind something in the last picture need not be drawn in the next one. From inside the hen house the card had painted the racks on the hut, three hundred metres off, and then the boards of its own wall over them: half of
// all that stands there, and on the high meadow two fifths of it (2027-01-01). So each picture leaves a small map behind: how far one sees at the most in each of its cells. It comes back from the card a picture or two later, and
// whoever lies behind that with all of himself is left out. Nobody waits for it: while there is none, or when the eye has jumped, everything is drawn.
import type { V3 } from '../../deadwatch/ending/mesh'
import { NEAR, type View } from './eye'
import { bindTexture, floats, FULL, isSoft, openTexture, pass, whole, type GL, type Pass, type Target } from './gpu'

/** Its cells, and the largest ones they are put together to, by twos. */
const W = 160, H = 100, STEPS = 6
/** So many points of the picture, each way, one point of the first step is. */
const FIRST = 4
/** What is nearer than so many metres hides nothing: it goes by too quickly. There are two maps, for what is as near as that goes by three times as quickly as what is a few steps off: each knows how much room it has to leave. */
const CLOSE = [3.2, 10] as const
/** It is of no use any more when the eye has gone so many metres since, when it has turned so far (a cosine), or after so many pictures. */
const OLD = { metres: 1.6, turned: 0.985, pictures: 10 }
/** So many are on their way at a time. */
const MANY = 3

const COARSER = `
uniform highp sampler2D depth;
uniform vec2 close;
out vec4 color;
void main(){
  ivec2 o=ivec2(gl_FragCoord.xy)*${FIRST}, last=textureSize(depth,0)-1;
  vec2 most=vec2(0.);
  for(int y=0;y<${FIRST};y++) for(int x=0;x<${FIRST};x++){
    float d=texelFetch(depth,min(o+ivec2(x,y),last),0).r;
    most=max(most,mix(vec2(d),vec2(1.),lessThan(vec2(d),close)));
  }
  color=vec4(most,0.,1.);
}`
const CELLS = `
uniform highp sampler2D depth;
uniform vec2 used;
uniform float near;
out vec4 color;
void main(){
  vec2 k=used/vec2(${W}.,${H}.);
  ivec2 a=ivec2(floor((gl_FragCoord.xy-.5)*k)), b=min(ivec2(ceil((gl_FragCoord.xy+.5)*k)),ivec2(used));
  vec2 most=vec2(0.);
  for(int y=a.y;y<b.y;y++) for(int x=a.x;x<b.x;x++) most=max(most,texelFetch(depth,ivec2(x,y),0).rg);
  color=vec4(near/max(1.-most,vec2(1e-6)),0.,1.);
}`

/** Who can be left out of a picture, a ball or a box. */
export interface Hides { ball(x: number, y: number, z: number, r: number): boolean; box(low: V3, high: V3): boolean }
type Seen = Pick<View, 'at' | 'right' | 'up' | 'ahead' | 'wide' | 'high'>

export function hidden(gl: GL) {
  // (A machine without a card would be longer at the map than at what it saves.)
  const can = floats(gl) && !isSoft(gl), programs: readonly Pass[] = can ? [pass(gl, FULL, COARSER), pass(gl, FULL, CELLS)] : []
  const kept = (): { tex: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number } => ({ tex: gl.createTexture()!, frame: gl.createFramebuffer()!, w: 0, h: 0 })
  const first = can ? kept() : null, second = can ? kept() : null
  const sized = (to: NonNullable<typeof first>, w: number, h: number): void => {
    if (to.w !== w || to.h !== h) {
      openTexture(gl, to.tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, w, h, 0, gl.RG, gl.FLOAT, null)
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to.tex, 0)
      Object.assign(to, { w, h })
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
    gl.viewport(0, 0, w, h)
  }
  /** On their way, the oldest first. */
  const sent: { buffer: WebGLBuffer; sync: WebGLSync; view: Seen; nth: number }[] = [], free: WebGLBuffer[] = []
  const back = new Float32Array(W * H * 4)
  /** The newest that has come back, and its larger cells: each is as far as the farthest of its four. */
  const broad = Array.from({ length: STEPS }, (_, i) => Math.ceil(W / 2 ** i)), tall = broad.map((_, i) => Math.ceil(H / 2 ** i)), both = CLOSE.map(() => broad.map((w, i) => new Float32Array(w * tall[i]!)))
  let view: Seen | null = null, nth = 0, pictures = 0
  /** How many cells more round about have to be closed, and whether the edge of the picture is another one now. */
  const round = [1, 1]
  let swings = false
  const shut = (x0: number, x1: number, y0: number, y1: number, near: number): boolean => shutIn(both[1]!, round[1]!, x0, x1, y0, y1, near) || shutIn(both[0]!, round[0]!, x0, x1, y0, y1, near)
  const shutIn = (maps: readonly Float32Array[], round: number, x0: number, x1: number, y0: number, y1: number, near: number): boolean => {
    let a = Math.floor(x0 - round), b = Math.floor(x1 + round), c = Math.floor(y0 - round), d = Math.floor(y1 + round)
    if (a < 0 || b >= W || c < 0 || d >= H) {
      if (swings || b < 0 || a >= W || d < 0 || c >= H) return false
      a = Math.max(0, a); b = Math.min(W - 1, b); c = Math.max(0, c); d = Math.min(H - 1, d)
    }
    let l = 0
    while (l < STEPS - 1 && ((b >> l) - (a >> l) > 3 || (d >> l) - (c >> l) > 3)) l++
    const map = maps[l]!, w = broad[l]!
    for (let y = c >> l; y <= d >> l; y++) for (let x = a >> l; x <= b >> l; x++) if (map[y * w + x]! > near) return false
    return true
  }
  const hides: Hides = {
    ball(x, y, z, r) {
      const { at, right, up, ahead, wide, high } = view!, dx = x - at[0], dy = y - at[1], dz = z - at[2], deep = dx * ahead[0] + dy * ahead[1] + dz * ahead[2], near = deep - r
      if (near < CLOSE[0]) return false
      const u = (dx * right[0] + dy * right[1] + dz * right[2]) / deep, v = (dx * up[0] + dy * up[1] + dz * up[2]) / deep, s = (r * Math.sqrt(1 + u * u + v * v)) / near
      return shut(((u - s) / wide + 1) * (W / 2), ((u + s) / wide + 1) * (W / 2), ((v - s) / high + 1) * (H / 2), ((v + s) / high + 1) * (H / 2), near * 0.995 - 0.1)
    },
    box(low, top) {
      const { at, right, up, ahead, wide, high } = view!
      let near = Infinity, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
      for (let i = 0; i < 8; i++) {
        const dx = (i & 1 ? top : low)[0] - at[0], dy = (i & 2 ? top : low)[1] - at[1], dz = (i & 4 ? top : low)[2] - at[2], deep = dx * ahead[0] + dy * ahead[1] + dz * ahead[2]
        if (deep < CLOSE[0]) return false
        const u = (dx * right[0] + dy * right[1] + dz * right[2]) / deep, v = (dx * up[0] + dy * up[1] + dz * up[2]) / deep
        near = Math.min(near, deep); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
      }
      return shut((u0 / wide + 1) * (W / 2), (u1 / wide + 1) * (W / 2), (v0 / high + 1) * (H / 2), (v1 / high + 1) * (H / 2), near * 0.995 - 0.1)
    },
  }
  return {
    passes: (): readonly Pass[] => programs,
    /** Once for each picture, before it is drawn: takes in what has come back. */
    arrives(): void {
      pictures++
      let come: (typeof sent)[number] | null = null
      while (sent.length && gl.getSyncParameter(sent[0]!.sync, gl.SYNC_STATUS) === gl.SIGNALED) {
        come = sent.shift()!
        gl.deleteSync(come.sync)
        // (Each of them is read, or the browser says for every one that nobody came for it.)
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, come.buffer)
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, back)
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
        free.push(come.buffer)
      }
      if (!come) return
      ;({ view, nth } = come)
      for (const [k, maps] of both.entries()) for (let i = 0, to = maps[0]!; i < W * H; i++) to[i] = back[i * 4 + k]!
      for (const maps of both) for (let l = 1; l < STEPS; l++) {
        const from = maps[l - 1]!, to = maps[l]!, [w, h, fw, fh] = [broad[l]!, tall[l]!, broad[l - 1]!, tall[l - 1]!]
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const a = x * 2, b = Math.min(a + 1, fw - 1), c = y * 2 * fw, d = Math.min(y * 2 + 1, fh - 1) * fw
          to[y * w + x] = Math.max(from[c + a]!, from[c + b]!, from[d + a]!, from[d + b]!)
        }
      }
    },
    /** For an eye that looks like this now: who need not be drawn. Null: nobody knows, and everybody is. */
    for(now: Seen): Hides | null {
      if (!view || pictures - nth > OLD.pictures) return null
      const went = Math.hypot(now.at[0] - view.at[0], now.at[1] - view.at[1], now.at[2] - view.at[2]), along = now.ahead[0] * view.ahead[0] + now.ahead[1] * view.ahead[1] + now.ahead[2] * view.ahead[2]
      const upright = now.up[0] * view.up[0] + now.up[1] * view.up[1] + now.up[2] * view.up[2]
      if (went > OLD.metres || along < OLD.turned || upright < OLD.turned || Math.abs(now.high / view.high - 1) > 0.06) return null
      // So far what hides something has gone from before it since, at the most.
      // And half as far again, for the picture after this one.
      for (const [i, close] of CLOSE.entries()) round[i] = 0.75 + ((1.5 * went) / close / view.wide) * (W / 2)
      swings = (Math.sqrt(Math.max(0, 1 - Math.min(along, upright) ** 2)) + Math.abs(now.high - view.high)) / view.wide > 0.7 / W
      return hides
    },
    /** From a picture that has just been drawn: its map goes on its way. */
    looks(screen: Target, { at, right, up, ahead, wide, high }: View): void {
      if (!first || !second || !screen.depth || sent.length >= MANY) return
      if (!programs.every((p) => p.ready())) { for (const p of programs) p.ask(); return }
      const [coarser, cells] = programs as [Pass, Pass], [w, h] = [Math.ceil(screen.w / FIRST), Math.ceil(screen.h / FIRST)]
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      whole(gl)
      coarser.use()
      bindTexture(gl, 1, screen.depth)
      coarser.int('depth', 1)
      gl.uniform2f(coarser.at('close'), 1 - NEAR / CLOSE[0], 1 - NEAR / CLOSE[1])
      sized(first, w, h)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      cells.use()
      bindTexture(gl, 1, first.tex)
      cells.int('depth', 1)
      gl.uniform2f(cells.at('used'), w, h)
      gl.uniform1f(cells.at('near'), NEAR)
      sized(second, W, H)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      let buffer = free.pop()
      if (buffer) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
      else {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, (buffer = gl.createBuffer()!))
        gl.bufferData(gl.PIXEL_PACK_BUFFER, back.byteLength, gl.STREAM_READ)
      }
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, 0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      gl.enable(gl.DEPTH_TEST)
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (sync) sent.push({ buffer, sync, view: { at: [...at], right: [...right], up: [...up], ahead: [...ahead], wide, high }, nth: pictures })
      else free.push(buffer)
    },
    /** Nothing of what it knows is true any more. */
    forget(): void { view = null },
    dispose(): void {
      for (const p of programs) p.dispose()
      for (const it of [first, second]) if (it) { gl.deleteTexture(it.tex); gl.deleteFramebuffer(it.frame) }
      for (const s of sent) { gl.deleteSync(s.sync); gl.deleteBuffer(s.buffer) }
      for (const b of free) gl.deleteBuffer(b)
    },
  }
}
