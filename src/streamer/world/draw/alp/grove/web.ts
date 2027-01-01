// The spider's web in the wood (alp/places/wood/web.ts): threads one hardly sees, and on them more than two thousand drops, each a lens in which the wood stands on its head. Somebody who flies into it pushes it through; then they all let go at once.
import { ACROSS, AT, DROP, STRAND, THROUGH, WIDE, type Swings, type Threads } from '../../../alp/places/wood/web'
import type { State } from '../../../types'
import { NEAR, type View } from '../../eye'
import { pass, type GL, type Pass } from '../../gpu'
import { AIR } from '../../light'
import { COMMON } from '../../shade'
import type { Counted } from '../../still'
import { styled } from '../../surface'

const v3 = (v: readonly number[]): string => `vec3(${v.map((n) => n.toFixed(5)).join()})`
/** Seconds after which there is dew on it again, and in how many it has grown. */
const DRY = 9, GROWS = 14

const HUNG = `
uniform mat4 vp;
uniform vec4 swing;   // where somebody hangs in it, across and up; how far he pushes it through; how much it trembles
const vec3 AT_=${v3(AT)}, ACROSS_=${v3(ACROSS)}, THROUGH_=${v3(THROUGH)};
/** A point of the web as it hangs now. */
vec3 spun_(vec2 p){
  float edge=clamp(1.-length(p)/${(WIDE * 1.18).toFixed(2)},0.,1.);
  vec2 d=p-swing.xy;
  float near_=exp(-dot(d,d)/7.), deep=swing.z*(near_*.82+.18)*smoothstep(0.,.45,edge);
  // It is drawn together to him, and in the wind it breathes.
  p-=d*near_*.32*min(abs(swing.z)*.4,1.)*smoothstep(0.,.4,edge);
  float breath=(sin(time*.8+p.x*.35)*.10+sin(time*1.9+p.y*.6)*.03)*edge*keyWind.w+swing.w*sin(time*31.+length(p)*2.2)*.12*edge;
  return AT_+ACROSS_*p.x+vec3(0.,p.y,0.)+THROUGH_*(deep+breath);
}`
const STRAND_VERTEX = `
layout(location=0) in float nth;
layout(location=1) in vec4 ends;
layout(location=2) in vec4 kind; // how thick, its number
${AIR}
${COMMON}
${HUNG}
out vec3 P;
out float side_;
flat out vec2 how_;
void main(){
  int i=int(nth+.5);
  float along_=float(i>>1), side=float(i&1)*2.-1.;
  vec3 a=spun_(ends.xy), b=spun_(ends.zw), o=mix(a,b,along_), way=o-eye;
  float far=length(way), px=DRAWN*far, wide=.008*kind.x, w=max(wide,px*.62);
  vec3 x=cross(b-a,way);
  x/=max(length(x),1e-4);
  P=o+x*side*w;
  side_=side;
  how_=vec2(min(wide/w*1.6,1.),kind.y);
  gl_Position=vp*vec4(P,1.);
}`
const DEPTH = `
uniform highp sampler2D depth;
bool hidden(){ return ${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,1e-6)<${NEAR}/max(1.-gl_FragCoord.z,1e-6)-.02; }`
const STRAND_FRAGMENT = `
${AIR}
in vec3 P;
in float side_;
flat in vec2 how_;
out vec4 color;
${COMMON}
${DEPTH}
void main(){
  if(hidden()) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=far;
  float into=max(dot(way,normalize(vec3(key.x,.3,key.z))),0.), i4=into*into*into*into;
  // Silk shines where the light runs along it.
  // (And it is wet all along: where one saw the drops and not what they hang on, it was the noise of a screen without a picture: an art director, 2027-01-01.)
  vec3 lit=glow*(.17+1.5*i4*i4+.25*i4)+shade*.5;
  float a=(1.-side_*side_*.6)*how_.x*(.62+.38*i4)*(1.-smoothstep(70.,130.,far));
  color=vec4(packed(lit),a);
}`
const DROP_VERTEX = `
layout(location=0) in float nth;
layout(location=1) in vec4 drop; // where on the web, how large, its number
${AIR}
${COMMON}
uniform vec3 right, up;
uniform vec2 dew;     // seconds since they flew off (below 0: they hang), how large they have grown again
${HUNG}
out vec3 P;
out vec2 U;
flat out float own_, small_;
void main(){
  vec3 o=spun_(drop.xy)-vec3(0.,drop.z*.7,0.);
  float size=drop.z*(dew.x>=0.?1.:dew.y);
  if(dew.x>=0.){
    // Each flies off the way its thread went.
    vec4 r=fract(sin(vec4(drop.w*127.1,drop.w*311.7,drop.w*74.7,drop.w*269.5)+drop.x)*43758.5453);
    float t=max(dew.x-r.x*.09,0.);
    vec2 d=drop.xy-swing.xy;
    float near_=exp(-dot(d,d)/16.);
    vec3 v=THROUGH_*(3.+9.*r.y)*(.4+near_)+ACROSS_*(r.z-.5)*7.+vec3(0.,1.5+6.5*r.w*(.5+near_),0.)+ACROSS_*d.x*.5+vec3(0.,d.y*.4,0.);
    o=AT_+ACROSS_*drop.x+vec3(0.,drop.y,0.)+THROUGH_*2.2*near_+v*t*exp(-t*.35)-vec3(0.,5.6*t*t,0.);
    size*=1.-smoothstep(1.5,2.3,dew.x);
  }
  float far=length(o-eye), px=DRAWN*far*.9;
  small_=min(size/px,1.);
  size=size<.002?0.:max(size,px);
  int i=int(nth+.5);
  U=vec2(float(i&1),float(i>>1))*2.-1.;
  P=o+(right*U.x+up*U.y)*size;
  own_=drop.w;
  gl_Position=size<=0.?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
}`
const DROP_FRAGMENT = `
${AIR}
in vec3 P;
in vec2 U;
flat in float own_, small_;
out vec4 color;
uniform vec3 right, up;
${COMMON}
${DEPTH}
void main(){
  float r2=dot(U,U);
  if(r2>1.||hidden()) discard;
  vec3 way=normalize(P-eye), to=normalize(vec3(key.x,max(key.y,.3),key.z));
  float z=sqrt(1.-r2), far=length(P-eye);
  vec3 n=normalize(right*U.x+up*U.y-way*z);
  // One looks through it, and what is above is below: the light stands at its foot, the dark of the wood over it.
  vec3 in_=normalize(way-n*.95);
  float into=max(dot(way,to),0.), high=in_.y*1.6+.2;
  vec3 through=mix(shade*vec3(.06,.10,.06),mix(shade*vec3(.55,.62,.6),glow*vec3(.55,.5,.36),.35+.5*into),smoothstep(-.25,.75,high));
  float e=1.-z;
  vec3 lit=through*(1.-.65*e*e)+shade*.35*e*e*e;
  // And in each of them the sun, twice: where it goes in, small and hard, and where it comes out.
  float hit=pow(max(dot(reflect(way,n),to),0.),220.), out_=pow(max(dot(in_,to),0.),7.);
  lit+=glow*(9.*hit+(1.1+3.2*into*into)*out_);
  // Whichever way one looks: towards the sun a small hard light on it, and opposite, inside, a warm one.
  vec2 s_=vec2(dot(to,right),dot(to,up));
  s_/=max(length(s_),.05);
  vec2 a_=U-s_*.48, b_=U+s_*.5;
  // A few steps off they are beads on a thread, and only those towards the sun are sparks.
  float close_=1.-smoothstep(8.,24.,far);
  lit=lit*mix(.55,1.,close_)+glow*mix(.16+.5*into*into,1.,close_)*(1.5*exp(-dot(a_,a_)*26.)+.55*exp(-dot(b_,b_)*7.)*(1.-.5*e));
  // Far off it is one spark, now this one, now that one.
  float spark=pow(max(into,0.),3.)*(.5+.5*sin(own_*90.+time*(.5+own_)))*2.6+.35;
  lit=mix(lit,glow*spark+shade*.15,1.-smoothstep(.5,1.,small_));
  float edge=1.-smoothstep(.82,1.,sqrt(r2));
  color=vec4(packed(lit),edge*mix(.25,1.,small_)*(1.-smoothstep(80.,140.,far)));
}`

export function spun(gl: GL, { strands, drops }: Threads) {
  const buffers: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = []
  const buffer = (data: Float32Array): void => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); buffers.push(b) }
  // (`each`, and not `of`: `of / 4` in the head of a loop is the beginning of a pattern for whoever bundles this.)
  const many = (data: Float32Array, each: number): { vao: WebGLVertexArrayObject; n: number } => {
    const vao = gl.createVertexArray()!
    arrays.push(vao)
    gl.bindVertexArray(vao)
    buffer(data)
    for (let i = 0; i < each / 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, each * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1) }
    buffer(Float32Array.of(0, 1, 2, 3))
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return { vao, n: data.length / each }
  }
  const lines = many(strands, STRAND), dew = many(drops, DROP)
  let programs: { strand: Pass; drop: Pass } | null = null
  const all = () => (programs ??= { strand: pass(gl, STRAND_VERTEX, STRAND_FRAGMENT, [...styled('alp'), 'STRAND']), drop: pass(gl, DROP_VERTEX, DROP_FRAGMENT, [...styled('alp'), 'DROP']) })
  return {
    tries(): void { all() },
    /** Into the light, over what is there: `told` gives a program what they all get, and the picture's depth. */
    draw(s: State, me: Swings | undefined, view: View, told: (p: Pass) => void, level: number, cost: Counted): void {
      if (Math.hypot(view.at[0] - AT[0], view.at[1] - AT[1], view.at[2] - AT[2]) > 140) return
      const { strand, drop } = all(), since = me?.flung ? (s.tick - me.flung) / 60 : -1, off = me?.flung && since < DRY
      for (const [p, { vao, n }] of [[strand, lines], [drop, dew]] as const) {
        if (p === drop && off && since > 2.4) continue
        told(p)
        gl.uniform4f(p.at('swing'), me?.at[0] ?? 0, me?.at[1] ?? 0, me?.x ?? 0, Math.min(1, Math.abs(me?.v ?? 0) * 0.12))
        gl.uniform2f(p.at('dew'), off ? since : -1, me?.flung ? Math.min(1, Math.max(0, (since - DRY) / GROWS)) : 1)
        const some = p === drop && level > 1 ? Math.ceil(n / 2) : n
        gl.bindVertexArray(vao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, some)
        cost.triangles += some * 2
        cost.calls++
      }
      gl.bindVertexArray(null)
    },
    dispose(): void {
      for (const b of buffers) gl.deleteBuffer(b)
      for (const a of arrays) gl.deleteVertexArray(a)
      for (const p of Object.values(programs ?? {})) p.dispose()
    },
  }
}
