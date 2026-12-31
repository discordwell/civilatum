// What hangs over the finished picture (Look.over): the window of isle/story and its arrow. It is no thing among things: trees, hills and grass lie under it, and only he is before it. So the world
// need not be cut for it, and it is drawn by itself, in the points of the screen and with four samples each, whatever the painter has had to go down to: it is there to be read.
//
//   fill    once a picture: what there is, and which part of the picture that takes up
//   clear   into the picture, before he is drawn: where it will lie nothing is before him any more, so there the picture knows all of him
//   lay     onto the finished picture, but not onto him and the thin line round him (film.ts)
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { STUFF, type Look, type Shot } from '../types'
import { NEAR, type View } from './eye'
import { bindTexture, FULL, pass, target, whole, type GL } from './gpu'

const VERTEX = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 tint;
layout(location=2) in float stuff;
uniform mat4 vp;
uniform vec4 part;  // the middle of the part of the picture it is drawn into, and half its sides
uniform int what;   // 0 all it covers, 1 its glass, 2 what is solid, 3 a shadow on it
out vec3 C;
void main(){
  C=tint;
  int is=stuff==${STUFF.pane}.?1:stuff==${STUFF.shade}.?3:2;
  gl_Position=what==is||(what==0&&is!=3)?vp*vec4(pos,1.):vec4(2.,2.,2.,1.);
  gl_Position.xy=(gl_Position.xy-part.xy*gl_Position.w)/part.zw;
}`
/** How much of what is behind it the glass covers, and how dark a shadow is. */
const GLASS = 0.82, SHADOW = 0.26
const FRAGMENT = `
in vec3 C;
uniform int what;
uniform float solid;  // what the picture's fourth number is wherever he is not
out vec4 color;
void main(){
  // As it is painted, day and night; only a little less loud, as everything on the film is.
  vec3 c=mix(C,vec3(dot(C,vec3(.3,.59,.11))),.1);
  color=what==0?vec4(0.,0.,0.,solid):what==1?vec4(c,1.)*${GLASS}:what==3?vec4(0.,0.,0.,${SHADOW}):vec4(c,1.);
}`
const LAY = `
in vec2 uv;
uniform sampler2D sheet, picture;
uniform vec2 used, size;  // how much of the sheet has been drawn on; the whole picture in points
uniform float solid;
out vec4 color;
float his(vec2 at){ return clamp(1.-3.*(1.-abs(texture(picture,at).a-solid)),0.,1.); }
void main(){
  vec4 c=texture(sheet,uv*used);
  vec2 at=gl_FragCoord.xy/size, pen=vec2(max(1.1,size.y*.00165))/size;
  float he=his(at);
  if(c.a>0.) for(int i=0;i<8;i++){ float a=float(i)*.7854; he=max(he,.9*his(at+vec2(cos(a),sin(a))*pen)); }
  color=c*(1.-he);
}`

/** Points it is drawn in at most: on a large screen with small points it is that much coarser while it is all over the picture, on its way there. */
const MOST = 2.6e6
/** The sheet it is drawn on grows in steps of so many points. */
const STEP = 128

export function over(gl: GL) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  for (const [i, size, at] of [[0, 3, 0], [1, 3, 6], [2, 1, 9]] as const) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, at * 4)
  }
  const thing = pass(gl, VERTEX, FRAGMENT), laid = pass(gl, FULL, LAY), sink = new Sink()
  let sheet: ReturnType<typeof target> | null = null
  /** From the left, from below, to the right, to the top: from -1 to 1. And how deep in the picture the farthest of it is, 0 to 1. */
  let part: [number, number, number, number] = [-1, -1, 1, 1], deep = 1, corners = 0
  const begin = (vp: Float32Array, [x, y, a, b]: readonly [number, number, number, number], solid: number): void => {
    thing.use()
    gl.uniformMatrix4fv(thing.at('vp'), false, vp)
    gl.uniform4f(thing.at('part'), x, y, a, b)
    gl.uniform1f(thing.at('solid'), solid)
    gl.bindVertexArray(vao)
  }
  const draw = (what: number): void => {
    gl.uniform1i(thing.at('what'), what)
    gl.drawArrays(gl.TRIANGLES, 0, corners)
  }
  return {
    fill(hangs: Look['over'], shot: Shot, { vp }: View): void {
      sink.clear()
      hangs?.(sink, shot)
      corners = sink.n / FLOATS
      if (!corners) {
        // It is seldom there, and its sheet is not kept for that.
        sheet?.dispose()
        sheet = null
        return
      }
      // Many corners, in every picture: so all by hand.
      const [m0, m1, , m3, m4, m5, , m7, m8, m9, , m11, m12, m13, , m15] = vp, d = sink.data
      let x0 = 1, y0 = 1, x1 = -1, y1 = -1, far = 0, behind = false
      for (let i = 0; i < sink.n; i += FLOATS) {
        const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!, w = m3! * x + m7! * y + m11! * z + m15!
        if (w < NEAR) {
          behind = true
          continue
        }
        const u = (m0! * x + m4! * y + m8! * z + m12!) / w, v = (m1! * x + m5! * y + m9! * z + m13!) / w
        if (u < x0) x0 = u
        if (u > x1) x1 = u
        if (v < y0) y0 = v
        if (v > y1) y1 = v
        if (w > far) far = w
      }
      part = behind ? [-1, -1, 1, 1] : [Math.max(-1, x0), Math.max(-1, y0), Math.min(1, x1), Math.min(1, y1)]
      deep = 1 - NEAR / Math.max(far * 1.02, 1)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, sink.data, gl.STREAM_DRAW, 0, sink.n)
    },
    /** `solid`: what the fourth number of the picture is wherever he is not. */
    clear({ vp }: View, solid: number): void {
      if (!corners) return
      begin(vp, [0, 0, 1, 1], solid)
      gl.colorMask(false, false, false, true)
      gl.depthFunc(gl.ALWAYS)
      gl.depthRange(deep, deep)
      draw(0)
      gl.depthRange(0, 1)
      gl.depthFunc(gl.LESS)
      gl.colorMask(true, true, true, true)
    },
    /** `picture`: the light it lies over, for the sake of its fourth number; `width` by `height` the screen, in points. */
    lay({ vp }: View, solid: number, picture: WebGLTexture | null, width: number, height: number): void {
      const at = (u: number, of: number, up: 0 | 1): number => Math.max(0, Math.min(of, Math.floor((u * 0.5 + 0.5) * of) + (up ? 2 : -1)))
      const [x0, y0, x1, y1] = [at(part[0], width, 0), at(part[1], height, 0), at(part[2], width, 1), at(part[3], height, 1)], [w, h] = [x1 - x0, y1 - y0]
      if (!corners || w < 1 || h < 1) return
      const fine = Math.min(1, Math.sqrt(MOST / (w * h))), [a, b] = [Math.ceil(w * fine), Math.ceil(h * fine)], room = (n: number, had = 0): number => Math.max(had, Math.ceil(n / STEP) * STEP)
      sheet ??= target(gl, 'colour')
      sheet.begin(room(a, sheet.w), room(b, sheet.h), 4)
      gl.viewport(0, 0, a, b)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      begin(vp, [(x0 + x1) / width - 1, (y0 + y1) / height - 1, w / width, h / height], solid)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      draw(1)
      gl.disable(gl.BLEND)
      gl.depthMask(true)
      draw(2)
      // It darkens what is there, and nothing beside it.
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
      gl.depthMask(false)
      draw(3)
      gl.depthMask(true)
      gl.disable(gl.DEPTH_TEST)
      sheet.settle()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(x0, y0, w, h)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      whole(gl)
      laid.use()
      bindTexture(gl, 1, sheet.color)
      gl.uniform1i(laid.at('sheet'), 1)
      bindTexture(gl, 2, picture)
      gl.uniform1i(laid.at('picture'), 2)
      gl.uniform2f(laid.at('used'), a / sheet.w, b / sheet.h)
      gl.uniform2f(laid.at('size'), width, height)
      gl.uniform1f(laid.at('solid'), solid)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.disable(gl.BLEND)
    },
    dispose(): void {
      sheet?.dispose()
      sheet = null
      gl.deleteBuffer(vbo)
      gl.deleteVertexArray(vao)
      thing.dispose()
      laid.dispose()
    },
  }
}
