// The soft things: dust, spray, wind, the rut behind him, and the bright strip where the gap comes round. All of it out of fx/, in one go of its own
// after the world is painted and before he is laid on it; what is nearer than he is, and low, once more over his wheel.
//
// For whoever paints anew: `draw` wants the picture bound with its viewport, the depth of the world as `1 - NEAR / metres`, the strokes, the sharp
// shadow and the block `Air`. It takes the light as `glow` and `shade` and gives back plain colour with its alpha multiplied in.
import type { V3 } from '../../deadwatch/ending/mesh'
import { fxOf, type Fx } from '../fx/memory'
import type { State } from '../types'
import { NEAR, type View } from './eye'
import { bindTexture, pass, type GL, type Target } from './gpu'
import { AIR } from './light'
import { BLOTS } from './marks'

const VERTEX = `
${AIR}
layout(location=0) in vec4 where;  // its middle, and how large
layout(location=1) in vec4 paint;  // its colour, and how thick
layout(location=2) in vec4 way;    // the way it rushes, and its own number
uniform mat4 vp;
uniform vec3 right, up;
uniform highp sampler2DShadow nearShade;
out vec2 q;
out vec4 tint;
out float deep, sun, odd, big, rushes;
void main(){
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec3 a=right, b=up;
  rushes=dot(way.xyz,way.xyz)>0.?1.:0.;
  if(rushes>0.){
    a=way.xyz/where.w;
    vec3 side=cross(way.xyz,where.xyz-eye);
    b=side/max(length(side),1e-5);
  }
  gl_Position=vp*vec4(where.xyz+(a*q.x+b*q.y)*where.w,1.);
  vec3 s=(sunNear*vec4(where.xyz+vec3(0.,.2,0.),1.)).xyz;
  // It hangs over the shadow it is in: half of it is in the light all the same.
  sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?.45+.55*texture(nearShade,s*.5+.5):1.;
  tint=paint; deep=gl_Position.w; odd=way.w; big=where.w;
}`

const FRAGMENT = `
${AIR}
in vec2 q;
in vec4 tint;
in float deep, sun, odd, big, rushes;
uniform highp sampler2D depth;
uniform sampler2DArray marks;
uniform vec3 right, up, ahead;
uniform vec2 size;
out vec4 color;
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  if(rushes>0.){
    float a=tint.a*(1.-abs(q.y))*smoothstep(1.,.2,abs(q.x))*step(deep,world);
    color=vec4(tint.rgb*a,a);
    return;
  }
  float r=dot(q,q);
  if(r>=1.) discard;
  // Lumps of it, and never the same one twice.
  vec3 n=texture(marks,vec3(q*.17+vec2(odd*5.7,odd*3.3),${BLOTS}.)).rgb;
  float body=1.-smoothstep(.12,.98,sqrt(r)+(n.r-.5)*.62+(n.g-.5)*.2);
  // Thin where it touches something, and right before the eye.
  float a=body*tint.a*clamp((world-deep+.05)/(big*.7),0.,1.)*smoothstep(.6,2.2,deep);
  if(a<.004) discard;
  vec3 m=right*q.x+up*q.y-ahead*sqrt(1.-r)*.8+(n.b-.5)*.9*up;
  float l=clamp(dot(m,key)/max(length(m),.01)*.55+.5,0.,1.);
  // The sun comes through its edge from behind.
  float through=max(dot(ahead,key),0.);
  vec3 light=mix(shade,glow*1.04,sun*l)+glow*through*through*sun*(1.-body)*.5;
  color=vec4(min(tint.rgb*light,vec3(1.))*a,a);
}`

const GROUND_VERTEX = `
layout(location=0) in vec4 where;  // a point, and how far across, -1 to 1
layout(location=1) in vec4 paint;  // what it does, and how much
layout(location=2) in float along;
uniform mat4 vp;
out vec4 tint;
out vec2 q;
out float deep;
void main(){
  gl_Position=vp*vec4(where.xyz,1.);
  tint=paint; q=vec2(along,where.w); deep=gl_Position.w;
}`
const GROUND = `
in vec4 tint;
in vec2 q;
in float deep;
uniform highp sampler2D depth;
uniform sampler2DArray marks;
uniform vec2 size;
uniform vec3 now;    // where in the strip it is best; how hot it is; 1 for the strip, 0 for a rut
out vec4 color;
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  // Only on the ground itself: over it stand blades, and whatever has been rolled there since.
  float a=tint.a*(1.-smoothstep(.25+.03*deep,.6+.07*deep,abs(world-deep)));
  float x=abs(q.y);
  if(now.z>0.){
    float edge=(1.-smoothstep(.86,1.,x))*smoothstep(0.,.05,q.x)*(1.-smoothstep(.95,1.,q.x));
    float rim=smoothstep(.72,.84,x)+(1.-smoothstep(.0,.07,abs(q.x-now.x)))*.9;
    a*=edge*clamp(.24+.42*now.y+rim*(.5+.5*now.y),0.,1.);
    color=vec4(mix(tint.rgb,vec3(1.,1.,.92),.55*now.y+.2*rim)*a,a);
    return;
  }
  float grain=texture(marks,vec3(q*vec2(1.7,.21),${BLOTS}.)).r-.5;
  float inside=1.-smoothstep(.55,.86,x+grain*.35), rim=smoothstep(.5,.8,x)*(1.-smoothstep(.84,1.,x));
  // Half is as it was; less is darker, and the edge that was pushed up catches the light.
  color=vec4(mix(vec3(.5),tint.rgb*.5,inside*a*(.85+grain*.5))+rim*a*.05,1.);
}`

/** How many numbers one of each takes. */
const SOFT = 12, FLOOR = 9
/** Wind: so many specks round him, in a box so wide, from which speed on one sees them and at which they are all there. */
const WIND = { n: 60, box: 15, from: 9, to: 16 }

export interface Shades { sharp: Target; tiles(): WebGLTexture | null }

export function puffs(gl: GL) {
  let made: ReturnType<typeof make> | null = null
  const make = () => {
    const [air, floor] = [pass(gl, VERTEX, FRAGMENT), pass(gl, GROUND_VERTEX, GROUND)]
    const lay = (each: number, parts: readonly (readonly [size: number, at: number])[], every: number) => {
      const vao = gl.createVertexArray(), vbo = gl.createBuffer()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      parts.forEach(([size, at], i) => {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, each * 4, at * 4)
        if (every) gl.vertexAttribDivisor(i, every)
      })
      gl.bindVertexArray(null)
      return { vao, vbo }
    }
    return { air, floor, soft: lay(SOFT, [[4, 0], [4, 4], [4, 8]], 1), flat: lay(FLOOR, [[4, 0], [4, 4], [1, 8]], 0) }
  }
  const d = new Float32Array(SOFT * 200), g = new Float32Array(FLOOR * 6 * 170)

  /** All that is in the air, the farthest first; `front` only what is nearer than he and no higher than his axle. */
  function gather(fx: Fx, s: State, view: View, front: boolean): number {
    const far = (p: readonly number[]): number => (p[0]! - view.at[0]) * view.ahead[0] + (p[1]! - view.at[1]) * view.ahead[1] + (p[2]! - view.at[2]) * view.ahead[2]
    const his = far(s.ride.at)
    let n = 0
    const put = (at: readonly number[], size: number, c: readonly number[], thick: number, way: readonly number[], odd: number) => {
      if (n >= 200) return
      d.set([at[0]!, at[1]!, at[2]!, size, c[0]!, c[1]!, c[2]!, thick, way[0]!, way[1]!, way[2]!, odd], n++ * SOFT)
    }
    const list = fx.puffs.map((p) => [far(p.at), p] as const).filter(([k, p]) => k > 0.4 && (!front || (k < his - 0.2 && p.at[1] < s.ride.at[1] + 0.75))).sort((a, b) => b[0] - a[0])
    for (const [, p] of list) {
      const u = (s.tick - p.born) / p.life
      put(p.at, p.size, p.tint, p.thick * Math.min(1, u * 9 + 0.35) * (1 - u) ** 1.4 * (front ? 0.7 : 1), [0, 0, 0], p.odd)
    }
    const r = s.ride
    const much = s.fall || front || r.kind !== 'wheel' ? 0 : Math.min(1, Math.max(0, (Math.hypot(r.v, r.vy) - WIND.from) / (WIND.to - WIND.from)))
    if (much > 0) {
      const l = 0.035 + 0.03 * much
      const way: V3 = [Math.cos(r.yaw) * r.v * l, r.vy * l, -Math.sin(r.yaw) * r.v * l]
      for (let i = 0; i < WIND.n; i++) {
        // They stand still in the world; whoever falls behind is there again before him.
        const at = [0, 1, 2].map((a) => {
          const own = ((i * [0.618, 0.755, 0.57][a]! + 0.13 * a) % 1) * WIND.box, from = view.at[a]! + view.ahead[a]! * WIND.box * 0.42
          return own + Math.round((from - own) / WIND.box) * WIND.box
        })
        if (at[1]! < r.at[1] + 0.3) continue
        const k = far(at)
        put(at, 0.014 + 0.007 * k ** 0.5, [1, 1, 0.96], much * 0.72 * Math.min(1, Math.max(0, (k - 1.5) / 3)), way, 0)
      }
    }
    return n
  }

  function floors(fx: Fx, tick: number): number {
    let n = 0
    const corner = (p: V3, side: V3, x: number, tint: readonly number[], a: number, along: number) => {
      g.set([p[0] + side[0] * x, p[1] + side[1] * x, p[2] + side[2] * x, x, tint[0]!, tint[1]!, tint[2]!, a, along], n++ * FLOOR)
    }
    const old = (r: Fx['ruts'][number]): number => Math.min(1, 3 * (1 - (tick - r.tick) / (r.stays * 60))) * r.deep
    for (let i = 1; i < fx.ruts.length; i++) {
      const [a, b] = [fx.ruts[i - 1]!, fx.ruts[i]!]
      if (b.cut) continue
      const [u, v] = [old(a), old(b)], k = (r: typeof a) => (r.tick * 0.013) % 64
      for (const [r, x, w] of [[a, -1, u], [a, 1, u], [b, 1, v], [a, -1, u], [b, 1, v], [b, -1, v]] as const) corner(r.at, r.side, x, r.tint, w, k(r))
    }
    return n
  }
  function strip({ line, side, much }: NonNullable<Fx['now']>): number {
    let n = 0
    const c = [1, 0.8, 0.22]
    for (let i = 1; i < line.length; i++) {
      const [a, b, u, v] = [line[i - 1]!, line[i]!, (i - 1) / (line.length - 1), i / (line.length - 1)]
      for (const [p, x, w] of [[a, -1, u], [a, 1, u], [b, 1, v], [a, -1, u], [b, 1, v], [b, -1, v]] as const)
        g.set([p[0] + side[0] * x, p[1] + side[1] * x, p[2] + side[2] * x, x, ...c, much, w], n++ * FLOOR)
    }
    return n
  }

  return {
    /** `front`: he is laid on by now, and only what lies before the foot of his wheel goes over him. */
    draw(from: Shades, s: State, view: View, depth: WebGLTexture | null, width: number, height: number, front: boolean) {
      const fx = fxOf(s)
      if (!fx || (!fx.puffs.length && !fx.ruts.length && !fx.now && Math.abs(s.ride.v) < WIND.from)) return
      const k = (made ??= make())
      const strokes = from.tiles()
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      bindTexture(gl, 0, strokes, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 2, depth)
      const begin = (p: typeof k.air) => {
        p.use()
        gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
        gl.uniform1i(p.at('marks'), 0)
        gl.uniform1i(p.at('depth'), 2)
        gl.uniform2f(p.at('size'), width, height)
      }
      const send = ({ vao, vbo }: typeof k.soft, data: Float32Array, n: number) => {
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, n)
      }
      if (!front) {
        const ruts = floors(fx, s.tick)
        if (ruts || fx.now) begin(k.floor)
        if (ruts) {
          gl.uniform3f(k.floor.at('now'), 0, 0, 0)
          send(k.flat, g, ruts * FLOOR)
          gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR)
          gl.drawArrays(gl.TRIANGLES, 0, ruts)
        }
        if (fx.now) {
          gl.uniform3f(k.floor.at('now'), fx.now.best, fx.now.hot, 1)
          const n = strip(fx.now)
          send(k.flat, g, n * FLOOR)
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
          gl.drawArrays(gl.TRIANGLES, 0, n)
        }
      }
      const n = gather(fx, s, view, front)
      if (n) {
        begin(k.air)
        bindTexture(gl, 3, from.sharp.depth)
        gl.uniform1i(k.air.at('nearShade'), 3)
        for (const what of ['right', 'up', 'ahead'] as const) gl.uniform3fv(k.air.at(what), view[what])
        send(k.soft, d, n * SOFT)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
      }
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
    },
    /** Compiled before he raises the first dust. */
    ready() { made ??= make() },
    dispose() {
      if (!made) return
      for (const { vao, vbo } of [made.soft, made.flat]) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
      }
      made.air.dispose()
      made.floor.dispose()
      made = null
    },
  }
}
