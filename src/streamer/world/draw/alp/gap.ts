// The light one sees in the air of the cellar: what falls through the gap between its door and the frame (alp/places/yard/dark.ts says how wide that is). It has the shape of the gap, goes the way the strip on the floor goes, and is soft at its sides; the
// dust in it is thickest at the door. Of a leaning box the far sides are drawn, and for every point the way of the eye through it is looked at in a few places: seen from its end or from its side it is always the same light. A row of soft discs had
// stood there, and together with the glow round the sun (film.ts) they were a golden cloud before the shut leaf and the wall (an art director, 2027-01-01).
import { gapOf, LOW } from '../../alp/places/yard/dark'
import { DOOR, FLOOR } from '../../alp/places/yard/plan'
import type { State } from '../../types'
import { NEAR, type View } from '../eye'
import { bindTexture, pass, type GL, type Pass, type Target } from '../gpu'
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { styled } from '../surface'

/** Where a card finds how far off everything is, for what is laid over it. */
const DEEP = 9
/** Metres that it reaches into the cellar; and out into the thickness of the wall. */
const LONG = 52, WALL = DOOR.out - DOOR.in - 0.6
/** How far it goes to the side and down for each metre to the door. */
const LEANS = `vec2(${(LOW[0] / LOW[2]).toFixed(4)},${(LOW[1] / LOW[2]).toFixed(4)})`

const VERTEX = `
layout(location=0) in vec3 corner;
${AIR}
uniform mat4 vp;
uniform vec4 gap;   // from where to where it goes in the wall, how high; how soft its sides are, in metres
out vec3 at_;
void main(){
  float pad=gap.w*3.;
  vec3 q=vec3(mix(gap.x-pad,gap.y+pad,corner.x),mix(${FLOOR.toFixed(1)},gap.z+pad,corner.y),mix(-${LONG}.,${WALL.toFixed(1)},corner.z));
  at_=vec3(q.xy+q.z*${LEANS},q.z+${DOOR.in}.);
  gl_Position=vp*vec4(at_,1.);
}`
const FRAGMENT = `
${AIR}
uniform vec4 gap;
uniform float much, steps;
uniform highp sampler2D depth;
uniform vec3 ahead;
in vec3 at_;
out vec4 color;
${COMMON}
/** As it stands in the wall: there the light goes straight in. */
vec3 upright(vec3 v){ return vec3(v.xy-v.z*${LEANS},v.z); }
void main(){
  vec3 way=normalize(at_-eye), o=upright(eye-vec3(0.,0.,${DOOR.in}.)), d=upright(way);
  float pad=gap.w*3.;
  vec3 over=1./mix(d,vec3(1e-4),lessThan(abs(d),vec3(1e-4))), a=(vec3(gap.x-pad,${FLOOR.toFixed(1)},-${LONG}.)-o)*over, b=(vec3(gap.y+pad,gap.z+pad,${WALL.toFixed(1)})-o)*over, in_=min(a,b), out_=max(a,b);
  float stands=${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,1e-6)/max(dot(way,ahead),.05);
  float t0=max(max(in_.x,in_.y),max(in_.z,.2)), t1=min(min(out_.x,out_.y),min(out_.z,stands));
  if(t1<=t0) discard;
  float dt=(t1-t0)/steps, t=t0+dt*fract(grainy()+.5), sum=0.;
  for(int i=0;i<8;i++){
    if(float(i)>=steps) break;
    vec3 q=o+d*t, P=eye+way*t;
    // The sun is no point: the farther from the gap, the softer.
    float s=gap.w+max(-q.z,0.)*.011;
    float lit=smoothstep(gap.x-s,gap.x+s,q.x)*(1.-smoothstep(gap.y-s,gap.y+s,q.x))*(1.-smoothstep(gap.z-2.4*s,gap.z+s,q.y));
    // Whoever stands in it throws his shadow through it.
    vec3 n=(sunNear*vec4(P,1.)).xyz;
    if(max(max(abs(n.x),abs(n.y)),abs(n.z))<.97) lit*=texture(nearShade,n*.5+.5);
    float dust=textureLod(marks,vec3(q.xy*.055+vec2(time*.0021,q.z*.017-time*.0014),${BLOTS}.),0.).r*.6+textureLod(marks,vec3(q.xy*vec2(.19,.13)+vec2(q.z*.041,-time*.003),${BLOTS}.),0.).g*.4;
    sum+=lit*(.35+1.3*dust)*exp(-max(-q.z,0.)*.042)*smoothstep(${WALL.toFixed(1)},1.,q.z);
    t+=dt;
  }
  float into=max(dot(way,key),0.);
  // However long one looks along it, one still sees what stands behind.
  float cover=.6*(1.-exp(-sum*dt*much*(.3+.12*into*into*into)));
  if(cover<.002) discard;
  color=vec4(packed(glow*vec3(.21,.2,.19)),cover);
}`

/** Its corners, three for each half of a side; looked at from outside they go round one way. */
function box(): Float32Array {
  const out: number[] = []
  for (const a of [0, 1, 2]) for (const side of [0, 1]) {
    const at = (u: number, v: number): number[] => { const p = [0, 0, 0]; p[a] = side; p[(a + 1) % 3] = u; p[(a + 2) % 3] = v; return p }, all = [at(0, 0), at(1, 0), at(1, 1), at(0, 0), at(1, 1), at(0, 1)]
    for (const p of side ? all : all.reverse()) out.push(...p)
  }
  return Float32Array.from(out)
}

export function gap(gl: GL) {
  let made: { p: Pass; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; frame: WebGLFramebuffer } | null = null
  const make = () => {
    const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, box(), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return { p: pass(gl, VERTEX, FRAGMENT, styled('alp')), vao, vbo, frame: gl.createFramebuffer()! }
  }
  return {
    ready(): void { made ??= make() },
    /** Over all that is there, before the lens looks at it. `begin` dresses a program with what every shader reads. */
    draw(s: State, view: View, screen: Target, level: number, begin: (p: Pass) => void, cost: Counted): void {
      const g = gapOf(s)
      if (!g) return
      const { p, vao, frame } = (made ??= make())
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screen.color, 0)
      gl.viewport(0, 0, screen.w, screen.h)
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.colorMask(true, true, true, false)
      gl.enable(gl.CULL_FACE)
      gl.cullFace(gl.FRONT)
      begin(p)
      bindTexture(gl, DEEP, screen.depth)
      p.int('depth', DEEP)
      gl.uniform3fv(p.at('ahead'), view.ahead)
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      gl.uniform4f(p.at('gap'), g.from, g.to, g.high, g.soft)
      gl.uniform1f(p.at('much'), g.much)
      gl.uniform1f(p.at('steps'), [8, 6, 5, 4][level]!)
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, 0, 36)
      gl.bindVertexArray(null)
      gl.cullFace(gl.BACK)
      gl.disable(gl.CULL_FACE)
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      cost.triangles += 12
      cost.calls++
    },
    dispose(): void {
      if (!made) return
      gl.deleteVertexArray(made.vao)
      gl.deleteBuffer(made.vbo)
      gl.deleteFramebuffer(made.frame)
    },
  }
}
