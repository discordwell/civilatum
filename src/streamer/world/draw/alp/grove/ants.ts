// The ants on their hill (alp/places/wood/anthill.ts): more than five hundred, each on a way of its own, up and down and round, in no hurry; and when somebody has run into it all of them have a great deal to do. All of it is worked out on the card.
import { ANT } from '../../../alp/places/wood/anthill'
import { ANTHILL } from '../../../alp/places/wood/plan'
import type { View } from '../../eye'
import { pass, type GL, type Pass } from '../../gpu'
import { AIR } from '../../light'
import { COMMON } from '../../shade'
import type { Counted } from '../../still'
import { styled } from '../../surface'
import { WOODEN } from './stuffs'

/** An ant, a metre long, looking along x: three beads and six legs. Of each corner: where it is, which way it looks, and which leg it is on (0: none; 1 to 6, and how far down it). */
const CORNER = 8
function ant(fine: boolean): Float32Array {
  const out: number[] = [], bead = (x: number, y: number, rx: number, ry: number, rz: number, dark: number): void => {
    const [m, n] = fine ? [8, 5] : [5, 3], p = (i: number, j: number): number[] => { const a = (i / m) * 2 * Math.PI, b = (j / n) * Math.PI, v = [Math.cos(b), Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a)]; return [x + v[0]! * rx, y + v[1]! * ry, v[2]! * rz, v[0]!, v[1]!, v[2]!, 0, dark] }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; if (j) out.push(...a, ...b, ...c); if (j < n - 1) out.push(...a, ...c, ...d) }
  }
  bead(-0.3, 0.24, 0.24, 0.17, 0.17, 1)
  bead(0.06, 0.25, 0.17, 0.09, 0.08, 0)
  bead(0.34, 0.27, 0.14, 0.11, 0.13, 0.6)
  for (let l = 0; l < 6; l++) {
    const side = l % 2 ? 1 : -1, k = Math.floor(l / 2), x = 0.14 - k * 0.1, out_ = 0.3 + 0.05 * k, go = (1 - k) * 0.22, w = 0.017
    const knee = [x + go * 0.5, 0.36, side * out_ * 0.55], foot = [x + go, 0, side * out_], hip = [x, 0.24, side * 0.06]
    for (const [a, b, d0, d1] of [[hip, knee, 0, 0.5], [knee, foot, 0.5, 1]] as const) {
      const c = (p: readonly number[], e: number, d: number): number[] => [p[0]! + e * w, p[1]!, p[2]!, 0, 1, side * 0.4, l + 1 + d * 0.9, 0.8]
      out.push(...c(a, -1, d0), ...c(a, 1, d0), ...c(b, 1, d1), ...c(a, -1, d0), ...c(b, 1, d1), ...c(b, -1, d1))
    }
  }
  if (fine) for (const e of [-1, 1]) { const c = (x: number, y: number, z: number): number[] => [x, y, z * e, 0, 1, 0, 0, 0.8]; out.push(...c(0.44, 0.32, 0.04), ...c(0.45, 0.35, 0.05), ...c(0.6, 0.42, 0.16), ...c(0.6, 0.42, 0.16), ...c(0.61, 0.4, 0.17), ...c(0.76, 0.3, 0.2)) }
  return Float32Array.from(out)
}
const f = (n: number): string => n.toFixed(4)
const VERTEX = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 leg;
layout(location=3) in vec4 own;
${AIR}
uniform mat4 vp;
uniform vec3 lies;    // the ground under the hill
uniform float alarm;  // seconds since somebody ran into it
${COMMON}
out vec3 P,N,L_;
out float dark_;
vec3 onHill(vec2 q){
  float d=length(q)/${f(ANTHILL.r)};
  float h=d>=1.?0.:pow(max(1.-pow(d,1.7),0.),1.15);
  return vec3(${f(ANTHILL.x)}+q.x,lies.x+lies.y*q.x+lies.z*q.y+${f(ANTHILL.high)}*h+.16,${f(ANTHILL.z)}+q.y);
}
/** Where one is at a time: up and down between the foot and the top, and it never goes the straight way. */
vec2 way_(vec4 o, float t){
  float k=t*.021*o.z+o.y*2., u=abs(fract(k*.5)*2.-1.), r=mix(.10,1.16+.5*step(.86,o.x),u*u*(3.-2.*u)*.55+u*.45);
  float a=o.x*6.2832+floor(k*.5)*2.4+.55*sin(k*7.+o.y*9.)+.23*sin(k*19.+o.x*30.);
  return vec2(cos(a),sin(a))*r*${f(ANTHILL.r)};
}
void main(){
  // Frightened they run four times as fast; what they had gained they keep.
  float hurry=1.-exp(-max(alarm,0.)*.35), t=time+(alarm<900.?hurry*22.:22.);
  vec2 q=way_(own,t), q2=way_(own,t+.18/own.z);
  vec3 o=onHill(q), o2=onHill(q2), x=o2-o;
  x/=max(length(x),1e-4);
  float e=.3;
  vec3 up_=normalize(cross(onHill(q+vec2(0.,e))-onHill(q-vec2(0.,e)),onHill(q+vec2(e,0.))-onHill(q-vec2(e,0.))));
  vec3 z=normalize(cross(x,up_));
  up_=cross(z,x);
  float size=.62*own.w*(1.-smoothstep(70.,95.,length(o-eye)));
  vec3 p=pos;
  if(leg.x>.5){
    // Three feet are always down, and the other three go forward.
    float l=floor(leg.x), d=(leg.x-l)/.9, step_=t*own.z*9.+(mod(l,2.)+floor((l-1.)*.5))*3.1416, on_=max(sin(step_),0.);
    p.x+=cos(step_)*.09*d;
    p.y+=on_*.07*d;
  }
  P=o+(x*p.x+up_*p.y+z*p.z)*size;
  N=x*norm.x+up_*norm.y+z*norm.z;
  dark_=leg.y;
  L_=vec3(sunbeam(o+up_*.4,up_),0.,0.);
  gl_Position=size<.02?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
}`
const FRAGMENT = `
${AIR}
in vec3 P,N,L_;
in float dark_;
out vec4 color;
${COMMON}
${WOODEN}
void main(){
  vec3 way=P-eye, n=N/max(length(N),1e-4);
  float far=length(way);
  way/=max(far,.001);
  // Red in the middle and black at both ends, polished.
  vec3 c=lin(mix(vec3(.42,.16,.07),vec3(.07,.05,.045),smoothstep(.3,.9,dark_)));
  vec4 r=about(P,n);
  vec3 lit=painted(c,n,L_.x,r,.1)+mirrored(reflect(way,n),r,.15)*(.03+.2*pow(1.-max(dot(n,-way),0.),5.))*(1.-smoothstep(8.,30.,far))+glow*L_.x*.6*pow(max(dot(n,halfway(way)),0.),40.)*(1.-smoothstep(8.,30.,far));
  color=vec4(packed(hazy(lit*underHim(P),far,way,P.y)),SOLID);
}`

export function ants(gl: GL, colony: Float32Array, plane: readonly [number, number, number]) {
  const buffers: WebGLBuffer[] = [], buffer = (data: Float32Array): WebGLBuffer => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); buffers.push(b); return b }
  const each = buffer(colony), nets = [true, false].map((fine) => {
    const data = ant(fine), vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    buffer(data)
    for (const [i, size, at] of [[0, 3, 0], [1, 3, 3], [2, 2, 6]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, CORNER * 4, at * 4) }
    gl.bindBuffer(gl.ARRAY_BUFFER, each)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, ANT * 4, 0)
    gl.vertexAttribDivisor(3, 1)
    gl.bindVertexArray(null)
    return { vao, n: data.length / CORNER }
  })
  let program: Pass | null = null
  const it = () => (program ??= pass(gl, VERTEX, FRAGMENT, [...styled('alp'), 'ANTS']))
  return {
    tries(): void { it() },
    draw(alarm: number, view: View, begin: (p: Pass) => void, level: number, cost: Counted): void {
      const far = Math.hypot(view.at[0] - ANTHILL.x, view.at[2] - ANTHILL.z)
      if (far > 100) return
      const p = it(), { vao, n } = nets[far < 26 && level < 2 ? 0 : 1]!, many = Math.round((colony.length / ANT) * [1, 0.7, 0.45, 0.25][level]!)
      begin(p)
      gl.uniform3f(p.at('lies'), ...plane)
      gl.uniform1f(p.at('alarm'), alarm)
      gl.bindVertexArray(vao)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, n, many)
      gl.bindVertexArray(null)
      cost.triangles += (n / 3) * many
      cost.calls++
    },
    dispose(): void {
      for (const b of buffers) gl.deleteBuffer(b)
      for (const { vao } of nets) gl.deleteVertexArray(vao)
      program?.dispose()
    },
  }
}
