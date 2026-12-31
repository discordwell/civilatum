// A room in which nothing can be seen but lines of light, and those only where something has just touched them or a sound runs over them (Look.wires; places/under). Lines a pixel wide with a soft glow round
// them, however far away; bodies that are black, so that they hide what is behind them, with lines round them at even steps, as a modelling program draws them; and eyes, which shine by themselves.
// Who is lit how brightly is worked out on the graphics card: of our own time a line costs nothing.
import { add, cross, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import type { Wires } from '../types'
import type { View } from './eye'
import { NEAR } from './eye'
import { pass, type GL, type Pass } from './gpu'
import type { Counted } from './still'

const TOUCHES = 40, WAVES = 3, BONES = 12

/** Seconds a line shines after it was touched, and after a wave has come by: that is the longest, each goes out at a time of its own. */
const FADES = 2.6, SHOWS = 3.4
/** How fast a sound runs, in metres a second, and how far. Rules ask for it too: whoever is lit by it does not move (places/under/mind.ts). */
export const RUNS = 40, REACH = 62
/** The same for a body, where it does not say so itself: it is the first to be dark again. */
export const LIT = 2.45

const LIGHT = `
uniform vec4 touch[${TOUCHES}];    // where, and how far it lights
uniform vec2 since[${TOUCHES}];    // seconds ago, and how brightly
uniform int touches;
uniform vec4 wave[${WAVES}];       // where it began, and seconds ago; -1: there is none
uniform float gain;                // what is as bright as paper, for the film as it is now
float hash(float n){ return fract(sin(mod(n,619.)*12.9898+4.1)*43758.5453); }
vec3 packed(vec3 c){ c=max(c,0.); return sqrt(c/(c+1.)); }
/** It burns down a little and then goes out, at a time of its own, as a tube does: once more bright, and dark. */
float burns(float age,float most,float seed){
  float end=most*(.42+.58*seed);
  return age>end?0.:(1.-.5*age/most)*(1.+.5*smoothstep(end-.09,end-.03,age));
}
/** least: only by what lights so many metres. */
float touched(vec3 p,float seed,float least){
  float k=0.;
  for(int i=0;i<touches;i++){
    if(touch[i].w<least) continue;
    float d=distance(p,touch[i].xyz)/touch[i].w;
    if(d<1.) k=max(k,min(1.,(1.-d)*1.6)*burns(since[i].x,${FADES.toFixed(1)},seed)*since[i].y);
  }
  return k;
}
/** What a sound shows: green for as long as it lasts, and the front of it, which is white. */
vec2 heard(vec3 p,float seed,float most){
  vec2 k=vec2(0.);
  for(int i=0;i<${WAVES};i++){
    if(wave[i].w<0.) continue;
    float d=distance(p,wave[i].xyz), t=wave[i].w-d/${RUNS.toFixed(1)}, far=1.-smoothstep(${(REACH * 0.72).toFixed(1)},${REACH.toFixed(1)},d);
    if(t<0.) continue;
    k=max(k,vec2(.8*burns(t,most,seed),exp(-t*20.))*far);
  }
  return k;
}
const vec3 GREEN=vec3(.035,.80,.24), FRONT=vec3(.62,1.15,.86);
`

const LINE_VERTEX = `
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in vec4 kind;   // how strong, a number of its own, what it is (0 a line, 1 of a letter, -1 a spark), and how thick in metres
layout(location=3) in vec2 corner;
uniform mat4 vp, own;
uniform vec2 size;
uniform float near, thin, scale;
out vec3 P;
out vec3 W;       // across it in pixels, half its core, half all of it
flat out vec3 S;
out float T;
${LIGHT}
void main(){
  vec3 p=(own*vec4(a,1.)).xyz, q=(own*vec4(b,1.)).xyz;
  float strong=kind.x;
  gl_Position=vec4(2.,2.,2.,1.);
  if(kind.z<0.){
    // A spark: it lies in the edge until the front of a sound runs over it, and flies off.
    float t=9.;
    for(int i=0;i<${WAVES};i++) if(wave[i].w>=0.){ float d=distance(a,wave[i].xyz), u=wave[i].w-d/${RUNS.toFixed(1)}; if(u>=0.&&d<${(REACH * 0.7).toFixed(1)}) t=min(t,u); }
    float lives=.22+.4*kind.y;
    if(t>=lives) return;
    vec3 v=b-vec3(0.,5.*t,0.);
    p=a+b*t-vec3(0.,2.5*t*t,0.);
    q=p-v*.075;
    strong*=1.-t/lives;
  }
  vec4 A=vp*vec4(p,1.), B=vp*vec4(q,1.);
  if(A.w<near&&B.w<near) return;
  if(A.w<near){ float u=(near-A.w)/(B.w-A.w); A=mix(A,B,u); p=mix(p,q,u); }
  else if(B.w<near){ float u=(near-B.w)/(A.w-B.w); B=mix(B,A,u); q=mix(q,p,u); }
  vec2 way=(B.xy/B.w-A.xy/A.w)*size;
  way=length(way)>1e-4?normalize(way):vec2(1.,0.);
  vec4 at=corner.x<.5?A:B;
  P=corner.x<.5?p:q;
  // Near by it is a little thicker, but it stays a line; and right before the lens it is not there.
  float core=clamp(kind.w*scale/at.w,thin,2.4*thin), all=core+7.*thin;
  W=vec3(corner.y*all,core,all);
  S=vec3(strong*smoothstep(.8,3.2,at.w),kind.y,kind.z>.5?.25:1.); // round letters there is hardly a glow: they are small
  T=kind.z<0.?1.:touched(P,kind.y,kind.z*12.);
  at.xy+=vec2(-way.y,way.x)*corner.y*all/size*2.*at.w;
  gl_Position=at;
}`
const LINE = `
in vec3 P;
in vec3 W;
flat in vec3 S;
in float T;
uniform float thin;
out vec4 color;
${LIGHT}
void main(){
  float d=abs(W.x), out_=max(d-W.y,0.)/(3.2*thin);
  float line=1.-smoothstep(W.y-.5,W.y+.6,d), halo=exp(-out_*out_)*.13*(1.-smoothstep(W.z*.8,W.z,d))*S.z;
  vec2 h=heard(P,S.y,${SHOWS.toFixed(1)});
  float green=max(T,h.x);
  vec3 c=GREEN*(line*1.5+halo)*green+FRONT*(line*3.2+halo*2.2)*h.y;
  color=vec4(packed(c*S.x*gain),1.);
}`

const BODY_VERTEX = `
layout(location=0) in vec3 place;
layout(location=1) in vec3 normal;
layout(location=2) in float field;
layout(location=3) in vec4 held;   // three bones, or fewer, and how much the first holds
layout(location=4) in float second;
uniform mat4 vp;
uniform vec4 bones[${BONES * 3}];
out vec3 P, N, L;
out float F, T;
${LIGHT}
vec3 by(int i,vec4 v){ return vec3(dot(bones[i*3],v),dot(bones[i*3+1],v),dot(bones[i*3+2],v)); }
void main(){
  ivec3 b=ivec3(held.xyz+.5);
  vec3 w=vec3(held.w,second,max(1.-held.w-second,0.));
  vec4 p=vec4(place,1.), n=vec4(normal,0.);
  P=by(b.x,p)*w.x+by(b.y,p)*w.y+by(b.z,p)*w.z;
  N=by(b.x,n)*w.x+by(b.y,n)*w.y+by(b.z,n)*w.z;
  L=place;
  F=field;
  T=touched(P,.75,0.);
  gl_Position=vp*vec4(P,1.);
}`
const BODY = `
in vec3 P, N, L;
in float F, T;
uniform vec3 eye;
uniform float thin;
uniform vec4 gaze;     // of an eye: where it looks on its face, how wide its pupil is, how far it is open; below 0: this is no eye
uniform float lasts;    // seconds after which it is dark again
uniform vec2 shines;   // how brightly it shines by itself, and on which side of the nose it is; below 0: it has no lines, and only hides what is behind it
out vec4 color;
${LIGHT}
float edge(float d){ return 1.-smoothstep(.5,1.6,d/thin); }
void main(){
  if(shines.x<0.){ color=vec4(0.,0.,0.,1.); return; }
  vec2 grown=vec2(dFdx(F),dFdy(F));
  float px=max(length(dFdx(L.xy)),length(dFdy(L.xy)));
  vec3 toEye=normalize(eye-P), n=normalize(N+1e-6);
  if(gaze.w>=0.){
    // Two lids, their outer corner higher, and shut they meet low down. Beyond them the face goes on.
    float u=L.x, v=L.y-.2*u*shines.y, wide=max(1.-u*u*1.03,0.), shut=wide*-.42*(1.-gaze.w), up=shut+wide*.86*gaze.w, low=shut-wide*.70*gaze.w;
    if(abs(u)>1.||v>wide*.97||v<-wide*.84) discard;
    vec2 h=heard(P,1.,lasts);
    float lit=max(T,h.x), lid=edge(min(abs(v-up),abs(v-low))/max(px,1e-5));
    vec3 c=(GREEN*1.5*lit+FRONT*3.*h.y+vec3(.10,.42,.05)*shines.x*gaze.w)*lid;
    if(v<up&&v>low){
      vec2 q=vec2(u,L.y)-gaze.xy;
      float r=length(q), a=r>1e-4?atan(q.y,q.x):0., pupil=length(q/vec2(.075+.50*gaze.z,.60+.04*gaze.z));
      float iris=smoothstep(1.,1.+5.*px,pupil), rays_=.66+.34*sin(a*31.+3.*sin(a*7.))*smoothstep(.2,.7,r), rim=smoothstep(.62,.9,r);
      // By the pupil it is gold, further out green, and dark where it goes under the lids.
      vec3 hue=mix(vec3(1.15,1.05,.10),vec3(.22,1.05,.16),smoothstep(.15,.85,r));
      float shade_=smoothstep(0.,.22,min(up-v,v-low));
      c+=hue*iris*rays_*(1.-.62*rim)*(.35+.65*shade_)*shines.x;
      float one=length(vec2(u,L.y)-vec2(-.24,.30)), two=length(vec2(u,L.y)-vec2(.22,-.20));
      c+=vec3(1.5)*shines.x*((1.-smoothstep(.10,.10+3.*px,one))+.45*(1.-smoothstep(.05,.05+3.*px,two)))*smoothstep(.1,.5,gaze.w)*(1.-smoothstep(.05,.12,px));
    }
    color=vec4(packed(c*gain),1.);
    return;
  }
  float g=max(length(grown),1e-5), ring=floor(F+.5), d=abs(F-ring)/g, seed=hash(ring*7.3+3.);
  // Where they come closer than two pixels they are an even shimmer.
  float apart=smoothstep(1.8,4.5,1./g/thin), out_=max(d/thin-.6,0.)/3.;
  float line=mix(.30,1.-smoothstep(.45,1.6,d/thin),apart), halo=exp(-out_*out_)*.12*apart, rim=pow(1.-clamp(dot(n,toEye),0.,1.),4.);
  vec2 h=heard(P,seed,lasts);
  float green=max(T,h.x);
  vec3 c=GREEN*(line*1.8+halo*1.2+rim*.34)*green+FRONT*(line*2.6+halo*2.+rim*.5)*h.y;
  color=vec4(packed(c*gain),1.);
}`

/** Numbers to a line (from, to, how strong, its seed, what it is, how thick), and to a corner of a body (place, normal, field, three bones, and how much the first two of them hold). */
export const LINE_NUMBERS = 10, BODY_NUMBERS = 12

export function wire(gl: GL) {
  let made: { line: Pass; body: Pass; four: WebGLBuffer } | null = null
  const kept = new Map<Float32Array, { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; n: number }>()
  const ready = () => {
    if (made) return made
    const four = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, four)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
    return (made = { line: pass(gl, LINE_VERTEX, LINE), body: pass(gl, BODY_VERTEX, BODY), four })
  }
  /** Sent once: whoever hands the same numbers again gets the same lines. */
  function sent(data: Float32Array, ix?: Uint32Array) {
    const had = kept.get(data)
    if (had) return had
    const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!, bufs = [vbo]
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const parts = ix ? [3, 3, 1, 4, 1] : [3, 3, 4], long = (ix ? BODY_NUMBERS : LINE_NUMBERS) * 4
    parts.reduce((from, n, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, long, from * 4)
      if (!ix) gl.vertexAttribDivisor(i, 1)
      return from + n
    }, 0)
    if (ix) {
      const ibo = gl.createBuffer()!
      bufs.push(ibo)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW)
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, ready().four)
      gl.enableVertexAttribArray(3)
      gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0)
    }
    gl.bindVertexArray(null)
    const it = { vao, bufs, n: ix ? ix.length : data.length / LINE_NUMBERS }
    kept.set(data, it)
    return it
  }
  const touch = new Float32Array(TOUCHES * 4), since = new Float32Array(TOUCHES * 2), wave = new Float32Array(WAVES * 4), own = new Float32Array(16)

  return {
    /** Into the picture that is being drawn, after all else. `gain`: how bright something as white as paper is in it. */
    draw(it: Wires | null | undefined, view: View, width: number, height: number, gain: number, cost: Counted) {
      if (!it) return
      const { line, body } = ready(), thin = Math.max(1, height / 1000) * 0.72, n = Math.min(TOUCHES, it.touches.length)
      it.touches.slice(-n).forEach((t, i) => {
        touch.set([...t.at, t.far], i * 4)
        since.set([t.age, t.much ?? 1], i * 2)
      })
      wave.fill(-1)
      it.waves.slice(-WAVES).forEach((v, i) => wave.set([...v.at, v.age], i * 4))
      const begin = (p: Pass) => {
        p.use()
        gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
        gl.uniform4fv(p.at('touch'), touch)
        gl.uniform2fv(p.at('since'), since)
        gl.uniform1i(p.at('touches'), n)
        gl.uniform4fv(p.at('wave'), wave)
        gl.uniform1f(p.at('gain'), gain)
        gl.uniform1f(p.at('thin'), thin)
      }
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      if (it.bodies.length) {
        begin(body)
        gl.uniform3f(body.at('eye'), ...view.at)
        for (const b of it.bodies) {
          const { vao, n: many } = sent(b.mesh.data, b.mesh.ix)
          gl.uniform4fv(body.at('bones'), b.bones)
          gl.uniform4f(body.at('gaze'), ...(b.eye?.gaze ?? [0, 0, 0, -1]) as [number, number, number, number])
          gl.uniform2f(body.at('shines'), b.blind ? -1 : b.eye?.shines ?? 0, b.eye?.side ?? 0)
          gl.uniform1f(body.at('lasts'), b.lasts ?? LIT)
          gl.bindVertexArray(vao)
          gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, 0)
          cost.triangles += many / 3
          cost.calls++
        }
      }
      begin(line)
      gl.uniform2f(line.at('size'), width, height)
      gl.uniform1f(line.at('near'), NEAR * 1.5)
      gl.uniform1f(line.at('scale'), height / 2 / view.high)
      gl.enable(gl.BLEND)
      // Where two of them cross it is brighter, and never more than white.
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
      gl.depthMask(false)
      gl.colorMask(true, true, true, false)
      for (const l of it.lines) {
        const { vao, n: many } = sent(l.data)
        own.set(l.frame ?? (l.at ? towards(l.at, view) : HERE))
        gl.uniformMatrix4fv(line.at('own'), false, own)
        gl.bindVertexArray(vao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many)
        cost.triangles += many * 2
        cost.calls++
      }
      gl.bindVertexArray(null)
      gl.colorMask(true, true, true, true)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.depthFunc(gl.LESS)
    },
    /** Compiled with all the others: he falls in without a warning. */
    ready() { ready() },
    dispose() {
      for (const { vao, bufs } of kept.values()) {
        gl.deleteVertexArray(vao)
        for (const b of bufs) gl.deleteBuffer(b)
      }
      kept.clear()
      if (!made) return
      made.line.dispose()
      made.body.dispose()
      gl.deleteBuffer(made.four)
      made = null
    },
  }
}

const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** Upright, and turned to whoever looks. */
function towards(at: V3, view: View): number[] {
  const z = unit(sub([view.at[0], at[1], view.at[2]], at)), x = unit(cross([0, 1, 0], z)), o = add(at, z, 0)
  return [...x, 0, 0, 1, 0, 0, ...z, 0, ...o, 1]
}
