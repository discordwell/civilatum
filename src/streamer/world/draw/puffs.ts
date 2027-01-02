// The soft things: dust, spray, wind, the smear a skid leaves, and the bright strip where the gap comes round. All of it out of fx/, laid into the light of the
// picture after the world and he are in it, and before the lens looks at it (paint.ts): thin where it touches something, never before his face.
import { cross, unit, type V3 } from '../../deadwatch/ending/mesh'
import { fxOf, shadowNow, softNow, type Fx, type Lands } from '../fx/memory'
import type { Below } from '../hero/mark'
import type { Cone, State } from '../types'
import { below, GOLD as LEARNS } from './below'
import { CONED } from './cones'
import { NEAR, type View } from './eye'
import { bindTexture, forNobody, laidOver, pass, type GL, type Pass, type Target } from './gpu'
import { AIR } from './light'
import { BLOTS } from './marks'
import { MELT, MELTS, MELT_VERTEX, smear } from './melt'
import { LIGHT } from './shade'

/** What it is stands in its own number, two and two: a cloud or the wind, water, a flake, light in the air, rain. */
const KINDS = `
const int WATER=1, FLAKE=2, SHAFT=3, RAIN=4, DUST=5, SHINE=6, BEAM=7;
`
const KIND = { water: 2, flake: 4, shaft: 6, rain: 8, dust: 10, shine: 12, beam: 14 } as const

const VERTEX = `
${AIR}
${KINDS}
layout(location=0) in vec4 where;  // its middle, and how large
layout(location=1) in vec4 paint;  // its colour, and how thick
layout(location=2) in vec4 way;    // the way it rushes, and its own number
layout(location=3) in float nth;   // which of its four corners
uniform mat4 vp;
uniform vec3 right, up;
uniform highp sampler2DShadow nearShade;
out vec2 q;
out vec4 tint;
out vec3 lies;
out float deep, sun, odd, big, rushes;
flat out vec4 his_; // where his face is in the picture, and how much of that is a metre there, across and up; for a beam
flat out float at_;  // and how far off
out vec3 lamps; // what falls on it from above, as on the floor it comes from (cones.ts): in the stunt lot one had not seen it
${CONED}
void main(){
  int corner=int(nth+.5);
  q=vec2(corner&1,corner>>1)*2.-1.;
  vec3 a=right, b=up;
  // How long it is for its width; 0: it is round.
  rushes=length(way.xyz)/where.w;
  lies=vec3(0.,1.,0.);
  if(rushes>0.){
    a=way.xyz/where.w;
    vec3 side=cross(way.xyz,where.xyz-eye);
    b=side/max(length(side),1e-5);
    if(int(way.w*.5)==FLAKE){
      // It does not turn to the eye: it turns about its own length.
      vec3 u=way.xyz/length(way.xyz), s0=normalize(cross(u,abs(u.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), t0=cross(s0,u);
      float r=fract(way.w)*6.2832;
      b=s0*cos(r)+t0*sin(r);
      lies=cross(u,b);
    }
  }
  gl_Position=vp*vec4(where.xyz+(a*q.x+b*q.y)*where.w,1.);
  vec3 s=(sunNear*vec4(where.xyz+vec3(0.,.2,0.),1.)).xyz;
  // It hangs over the shadow it is in: half of it is in the light all the same.
  sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?.45+.55*texture(nearShade,s*.5+.5):1.;
  tint=paint; deep=gl_Position.w; odd=way.w; big=where.w;
  lamps=coned(vec3(1.),where.xyz,vec3(0.,1.,0.));
  vec4 face_=vp*vec4(foot.xyz+vec3(0.,2.7,0.),1.);
  at_=max(face_.w,.1);
  his_=vec4(face_.xy/at_,length(vec3(vp[0].x,vp[1].x,vp[2].x))/at_,length(vec3(vp[0].y,vp[1].y,vp[2].y))/at_);
}`

const FRAGMENT = `
${AIR}
${KINDS}
in vec2 q;
in vec4 tint;
in vec3 lies;
in float deep, sun, odd, big, rushes;
flat in vec4 his_;
flat in float at_;
in vec3 lamps;
uniform highp sampler2D depth;
uniform sampler2DArray marks;
uniform vec3 right, up, ahead;
uniform vec2 size;
uniform float flits;   // 1: only the mark that it flits, for what does (steady.ts)
out vec4 color;
${LIGHT}
/** Water: thick in its middle, rags at its edge, and at the end only drops. */
void water(float world){
  vec2 p=q*vec2(max(rushes,1.),1.)*big, o=vec2(fract(odd*5.7),fract(odd*3.3));
  float r=dot(q,q);
  if(r>=1.) discard;
  float lace=texture(marks,vec3(p/1.3+o,${BLOTS}.)).b*.6+texture(marks,vec3(p.yx/.5+o,${BLOTS}.)).g*.4;
  float much=lace+(1.-r)*.62-mix(1.22,.5,clamp(tint.a,0.,1.));
  float a=smoothstep(0.,.1,much)*clamp((world-deep+.05)/(big*.35),0.,1.)*smoothstep(.6,2.2,deep);
  if(a<.02) discard;
  // Where it is thin the light goes through it and it is the colour of the sea; where it is thick it is white.
  float white=smoothstep(.02,.34,much), through=max(dot(ahead,key),0.), over=clamp(.5+.5*q.y,0.,1.);
  vec3 light=glow*sun*(.5+.3*over+.75*through*through*(1.-.5*white))+shade*(.85+.35*over);
  color=vec4(packed(mix(vec3(.3,.68,.74),lin(tint.rgb),white)*light*(.86+.24*lace)),a*mix(.72,.97,white));
}
/** A bit of paper or a petal: folded along its middle, so that it has a light half and a dark one, cut round by hand, and its edge lets the light through. */
void flake(float world){
  vec2 p=vec2(q.x,q.y+.16*sin(q.x*2.4+tint.g*9.));
  float d=pow(p.x*p.x*p.x*p.x+p.y*p.y*p.y*p.y,.25), edge=1.-smoothstep(.62,.98,d);
  float a=edge*tint.a*step(deep,world+big)*smoothstep(.6,2.2,deep);
  if(a<.01) discard;
  vec3 n=normalize(lies+.45*sign(q.y)*cross(lies,vec3(.3,.9,.3)));
  float l=abs(dot(n,key)), fold_=smoothstep(-.12,.12,q.y);
  vec3 c=lin(tint.rgb)*mix(vec3(.62,.56,.66),vec3(1.06,1.03,.98),fold_);
  color=vec4(packed(c*(glow*sun*(.22+.62*l+.3*(1.-edge))+shade*(.72+.2*n.y))),a);
}
/** A drop on its way down: a bright head and a pale tail, both of the sky that is behind it and of the sun that comes through it. */
void rain(float world){
  float x=1.-q.y*q.y, head=smoothstep(.1,.8,q.x);
  float a=x*x*(1.-smoothstep(.72,1.,abs(q.x)))*mix(.34,.95,head)*tint.a*step(deep,world)*smoothstep(1.2,3.,deep);
  if(a<.01) discard;
  float through=max(dot(ahead,key),0.);
  color=vec4(packed(lin(tint.rgb)*(shade*mix(.9,1.5,head)+low*.25+glow*sun*(.16+.5*through*through)*(.4+head))),a);
}
/** Light one sees in the air: a cone, wide at the ground, brightest in its middle and under its lamp. */
void shaft(float world){
  // Without a lamp over it, it rises from the thing itself, golden, and is gone further up: "an orange smear without a source" is what falls from nowhere by day (three strangers, 2026-12-31).
  bool rises=odd>float(SHAFT)*2.+.5;
  float up=q.x*.5+.5, x=abs(q.y)/mix(1.,rises?.7:.2,up);
  if(x>=1.) discard;
  float body=1.-x*x;
  if(rises){
    float a=tint.a*body*body*(1.-up)*smoothstep(0.,.09,up)*clamp((world-deep)/(big*1.6)+.5,0.,1.)*smoothstep(1.5,5.,deep);
    if(a<.004) discard;
    color=vec4(packed(vec3(1.4,.64,.13)),min(a,.8));
    return;
  }
  // Its edge is that of a lamp and not that of smoke, and nothing drifts in it: with dust it looked like fog.
  float a=body*smoothstep(0.,.8,body)*mix(.45,1.,up)*smoothstep(0.,.1,up)*(1.-smoothstep(.85,1.,up));
  a*=tint.a*clamp((world-deep)/(big*1.6)+.5,0.,1.)*smoothstep(1.5,5.,deep);
  // The sun's own: over the bridge it had stood before the blue sky as a grey column with an edge (2027-01-01).
  if(odd>float(SHAFT)*2.+.1) a*=1.-.94*smoothstep(70.,320.,world);
  if(a<.004) discard;
  // Its own colour, deeper than on what it falls on: laid over a bright place a pale one is only a veil.
  vec3 c=tint.rgb/max(max(tint.r,tint.g),max(tint.b,.01));
  color=vec4(packed(c*c*min(1.9,.5+max(tint.r,tint.b)*.7)),min(a,.9));
}
/** Light on something: round, and nobody finds where it ends. What stands before it covers it, what it lies on does not. It is added to what is there (\`draw\`, below): laid over it, as dust is, it had been a grey spot on the brass. */
void shine(float world){
  float r=dot(q,q);
  if(r>=1.) discard;
  float a=tint.a*exp(-r*4.2)*(1.-r)*smoothstep(-big,0.,world-deep);
  if(a<.004) discard;
  color=vec4(packed(tint.rgb)*min(a,1.),1.);
}
/** Sun in the dust under a roof: brightest along its middle, without an edge, in a few streaks that drift; it ends softly on what it falls on, and nothing of it lies before his face. */
void beam(float world){
  float x=1.-q.y*q.y;
  if(x<=0.) discard;
  float along_=q.x*rushes*big, n=texture(marks,vec3(vec2(along_*.02+time*.006,q.y*big*.16+odd*3.1),${BLOTS}.)).r;
  vec2 to=(gl_FragCoord.xy/size*2.-1.-his_.xy)/his_.zw;
  float face_=1.-smoothstep(1.3,3.4,length(to*vec2(1.,.8))), before_=1.-smoothstep(-1.2,1.,deep-at_);
  float a=tint.a*x*x*(.72+.56*n)*(1.-smoothstep(.45,1.,abs(q.x)))*clamp((world-deep)/(big*.9)+.25,0.,1.)*smoothstep(2.5,8.,deep)*(1.-.94*face_*before_);
  if(a<.004) discard;
  color=vec4(packed((glow*.55+shade)*lin(tint.rgb)),a);
}
void blown_(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  int kind=int(odd*.5+.001); // what is handed from corner to corner is a hair less now and then
  if(kind==WATER) { water(world); return; }
  if(kind==FLAKE) { flake(world); return; }
  if(kind==SHAFT) { shaft(world); return; }
  if(kind==RAIN) { rain(world); return; }
  if(kind==SHINE) { shine(world); return; }
  if(kind==BEAM) { beam(world); return; }
  if(rushes>0.){
    // Whoever wants no sweeps (calm) gets none of it.
    color=vec4(packed((glow*.55+shade)*lin(tint.rgb)),smoothstep(.2,.6,keyWind.w)*tint.a*(1.-abs(q.y))*(1.-smoothstep(.2,1.,abs(q.x)))*step(deep,world));
    return;
  }
  float r=dot(q,q);
  if(r>=1.) discard;
  // Lumps of it, and never the same one twice.
  vec3 n=texture(marks,vec3(q*.17+vec2(odd*5.7,odd*3.3),${BLOTS}.)).rgb;
  float far_=sqrt(r)+(n.r-.5)*.62+(n.g-.5)*.2, body=1.-smoothstep(.12,.98,far_), thick=tint.a;
  if(kind==DUST){
    // What he throws up is lumps with an edge, and as it thins it tears from outside inwards: only paler and paler it was a spot on the lens.
    float left_=clamp(tint.a,0.,1.);
    far_+=(texture(marks,vec3(q*.31+vec2(odd*2.3,odd*7.1),${BLOTS}.)).r-.5)*.3;
    body=1.-smoothstep(.66*left_-.3,.66*left_+.3,far_);
    thick=.3+.6*left_;
  }
  // Thin where it touches something, and right before the eye.
  float a=min(body*thick,1.)*clamp((world-deep+.05)/(big*.7),0.,1.)*smoothstep(.6,2.2,deep);
  if(a<.004) discard;
  vec3 m=right*q.x+up*q.y-ahead*sqrt(1.-r)*.8+(n.b-.5)*.9*up;
  float l=clamp(dot(m,key)/max(length(m),.01)*.55+.5,0.,1.);
  // The sun comes through its edge from behind.
  float through=max(dot(ahead,key),0.);
  vec3 light=glow*sun*(.34+.6*l*l+through*through*(.45+.6*(1.-body)))+shade*(.8+.28*m.y)+lamps*(.7+.4*l);
  color=vec4(packed(lin(tint.rgb)*light),a);
}
void main(){
  blown_();
  if(flits<.5) return;
  int kind=int(odd*.5+.001);
  if(color.a<.1||!(kind==WATER||kind==FLAKE||kind==RAIN||(kind!=SHAFT&&rushes>0.))) discard;
  color=vec4(0.,0.,0.,.3334);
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
${LIGHT}
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  // Only on the ground itself: over it stand blades, and whatever has been rolled there since. The light of the strip lies on nothing else at all: it had been a plate over the foot of his cheese.
  float a=tint.a*(now.z>0.?1.-smoothstep(.03+.006*deep,.08+.02*deep,abs(world-deep)):1.-smoothstep(.25+.03*deep,.6+.07*deep,abs(world-deep)));
  float x=abs(q.y);
  if(now.z>0.){
    // A warm pool of light without an edge, brightest where the gap comes down.
    float along_=1.-smoothstep(0.,1.,abs(q.x-now.x)/max(q.x<now.x?now.x:1.-now.x,.05)), across=1.-x*x;
    a*=along_*across*across*(.42+.5*now.y);
    color=vec4(packed(lin(tint.rgb)*(1.3+1.1*now.y)),a);
    return;
  }
  float grain=texture(marks,vec3(q*vec2(1.7,.21),${BLOTS}.)).r-.5;
  float inside=1.-smoothstep(.55,.86,x+grain*.35), rim=smoothstep(.5,.8,x)*(1.-smoothstep(.84,1.,x));
  // Half is as it was; less is darker, and the edge that was pushed up catches the light.
  color=vec4(mix(vec3(.5),tint.rgb*.5,inside*a*(.85+grain*.5))+rim*a*.05,1.);
}`

/** How many numbers one of each takes. */
const SOFT = 12, FLOOR = 9
/** So many at most in a picture, and so many that are light and nothing else. */
const MOST = 480, SHINES = 64
/** Wind: so many specks round him, in a box so wide, from which speed on one sees them and at which they are all there. */
const WIND = { n: 60, box: 15, from: 9, to: 16 }

export interface Shades { sharp: Target; tiles(): WebGLTexture | null }
/** The colour of the strip. */
const GOLD = [1, 0.66, 0.3]
/** How high over his foot it may be before him: over that is he himself. */
const FACE = 1.1

export function puffs(gl: GL) {
  let made: ReturnType<typeof make> | null = null
  const make = () => {
    const [air, floor, melt] = [pass(gl, VERTEX, FRAGMENT), pass(gl, GROUND_VERTEX, GROUND), pass(gl, MELT_VERTEX, MELT)]
    const four = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, four)
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.of(0, 1, 2, 3), gl.STATIC_DRAW)
    const lay = (each: number, parts: readonly (readonly [size: number, at: number])[], every: number) => {
      const vao = gl.createVertexArray(), vbo = gl.createBuffer()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      parts.forEach(([size, at], i) => {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, each * 4, at * 4)
        if (every) gl.vertexAttribDivisor(i, every)
      })
      if (every) {
        // The corners by their number, as a list: from gl_VertexID alone Firefox makes one up for every picture (gpu.ts).
        gl.bindBuffer(gl.ARRAY_BUFFER, four)
        gl.enableVertexAttribArray(3)
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0)
      }
      gl.bindVertexArray(null)
      return { vao, vbo }
    }
    return { frame: laidOver(gl), four, air, floor, melt, below: below(gl), soft: lay(SOFT, [[4, 0], [4, 4], [4, 8]], 1), flat: lay(FLOOR, [[4, 0], [4, 4], [1, 8]], 0),
      run: lay(MELTS, [[4, 0], [4, 4], [4, 8], [2, 12]], 0) }
  }
  const d = new Float32Array(SOFT * MOST), lit = new Float32Array(SOFT * SHINES), g = new Float32Array(MELTS * 6 * 170)

  /** All that is in the air, the farthest first. */
  function gather(fx: Fx, s: State, view: View, cones: readonly Cone[], dry: boolean): number {
    const far = (p: readonly number[]): number => (p[0]! - view.at[0]) * view.ahead[0] + (p[1]! - view.at[1]) * view.ahead[1] + (p[2]! - view.at[2]) * view.ahead[2]
    const his = far(s.ride.at), face = [s.ride.at[0], s.ride.at[1] + 2.7, s.ride.at[2]]
    /** Metres from the line on which one sees his face, at its own distance. */
    const beside = (p: readonly number[], k: number): number => Math.hypot(...[0, 1, 2].map((a) => p[a]! - view.at[a]! - ((face[a]! - view.at[a]!) * k) / Math.max(his, 0.1)))
    let n = 0
    const put = (at: readonly number[], size: number, c: readonly number[], thick: number, way: readonly number[], odd: number) => {
      if (n >= MOST) return
      d.set([at[0]!, at[1]!, at[2]!, size, c[0]!, c[1]!, c[2]!, thick, way[0]!, way[1]!, way[2]!, odd], n++ * SOFT)
    }
    // Light in the air is behind all that floats in it.
    for (const { at: [x, y, z], r, high, hue, air, rises, sunny } of cones) {
      const mid = [x, y + high / 2, z], k = far(mid), clear = k < his - 0.5 ? Math.min(1, Math.max(0, beside(mid, k) - r * 0.6)) : 1
      // From near by one sees the thing itself and its stars, and there it would be a smudge on the sky; far off it is all one sees.
      const thin = rises ? Math.min(1, Math.max(0.28, (k - 5) / 24)) : 1
      if (air * clear > 0.02) put(mid, r * (rises ? 1.5 : 1.12), hue, air * clear * thin, [0, high / 2, 0], KIND.shaft + (rises ? 1 : sunny ? 0.25 : 0))
    }
    const list = [...fx.puffs, ...(dry ? softNow().filter((p) => p.kind !== 'water' && p.kind !== 'shine') : softNow().filter((p) => p.kind !== 'shine'))].map((p) => [far(p.at), p] as const).filter(([k, p]) => k > 0.4 || ('kind' in p && p.kind === 'beam')).sort((a, b) => b[0] - a[0])
    for (const [k, p] of list) {
      if (!('born' in p)) {
        if (p.kind === 'beam' && p.way) {
          // Whoever stands in it sees next to nothing of it: how far the lens is from its middle line. (By its middle alone it had been milk over all of the picture: two art directors, 2027-01-02.)
          const l = Math.hypot(...p.way), on = [0, 1, 2].map((a) => view.at[a]! - p.at[a]!), u = Math.max(-l, Math.min(l, on.reduce((t, v, a) => t + (v * p.way![a]!) / l, 0))), off = Math.hypot(...on.map((v, a) => v - (p.way![a]! / l) * u))
          put(p.at, p.size, p.tint, p.thick * Math.min(1, Math.max(0, off / p.size - 0.5)), p.way, p.odd + KIND.beam)
          continue
        }
        // Large and thick, and so it gives way only where it would lie on his face.
        put(p.at, p.size, p.tint, k < his ? p.thick * Math.min(1, Math.max(0.12, beside(p.at, k) - p.size * 0.6)) : p.thick, p.way ?? [0, 0, 0], p.odd + (p.kind ? KIND[p.kind] : 0))
        continue
      }
      const u = (s.tick - p.born) / p.life
      const hides = k < his ? Math.min(1, Math.max(0, (p.at[1] + p.size * 0.6 - s.ride.at[1] - FACE) * 2)) : 0
      put(p.at, p.size, p.tint, p.thick * Math.min(1, u * 9 + 0.35) * (1 - u) ** 1.4 * (1 - 0.85 * hides) * (k < his - 0.3 ? 0.62 : 1), [0, 0, 0], p.odd + KIND.dust)
    }
    const r = s.ride
    const much = s.fall || r.kind !== 'wheel' ? 0 : Math.min(1, Math.max(0, (Math.hypot(r.v, r.vy) - WIND.from) / (WIND.to - WIND.from)))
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
        // Over the clouds of the alp they had looked like rain.
        put(at, 0.014 + 0.007 * k ** 0.5, [1, 1, 0.96], much * (dry ? 0.16 : 0.72) * Math.min(1, Math.max(0, (k - 1.5) / 3)), way, 0)
      }
    }
    return n
  }

  /** The lights on things. Before his face there is next to nothing of one. */
  function shines(s: State, view: View): number {
    const far = (p: readonly number[]): number => (p[0]! - view.at[0]) * view.ahead[0] + (p[1]! - view.at[1]) * view.ahead[1] + (p[2]! - view.at[2]) * view.ahead[2], his = far(s.ride.at)
    let n = 0
    for (const { kind, at, size, tint, thick } of softNow()) if (kind === 'shine' && n < SHINES && thick > 0.005 && far(at) > 0.4) {
      const k = far(at), beside = k < his ? Math.hypot(...[0, 1, 2].map((a) => at[a]! - view.at[a]! - ((s.ride.at[a]! + (a === 1 ? 2.7 : 0) - view.at[a]!) * k) / Math.max(his, 0.1))) : 9
      lit.set([...at, size, ...tint, thick * Math.min(1, Math.max(0.12, beside - size * 0.6)), 0, 0, 0, KIND.shine], n++ * SOFT)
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
  /** Where he would come down if he let go now: there his shadow lies already, in the light of the strip. */
  const lies = ({ way, ahead, side, full }: Lands, much: number): Below => ({ at: way.at(-1)!, n: unit(cross(side, ahead)), yaw: Math.atan2(-ahead[2], ahead[0]), form: 'rides', high: full >= 1 ? 0 : 1.5, much })
  function strip({ line, side, much }: Pick<NonNullable<Fx['now']>, 'line' | 'side' | 'much'>, c: readonly number[]): number {
    let n = 0
    for (let i = 1; i < line.length; i++) {
      const [a, b, u, v] = [line[i - 1]!, line[i]!, (i - 1) / (line.length - 1), i / (line.length - 1)]
      for (const [p, x, w] of [[a, -1, u], [a, 1, u], [b, 1, v], [a, -1, u], [b, 1, v], [b, -1, v]] as const)
        g.set([p[0] + side[0] * x, p[1] + side[1] * x, p[2] + side[2] * x, x, ...c, much, w], n++ * FLOOR)
    }
    return n
  }

  return {
    /** `flits`: what flies says so in the picture's fourth number (steady.ts). `dry`: somebody else draws the water (alp/spray.ts). */
    draw(from: Shades, s: State, view: View, screen: Target, cones: readonly Cone[] = [], flits = false, dry = false) {
      const fx = fxOf(s), under = shadowNow()
      if (!under && !forNobody(gl) && (!fx || (!fx.puffs.length && !fx.ruts.length && !fx.melt.length && !softNow().length && !cones.length && !fx.now && Math.abs(s.ride.v) < WIND.from))) return
      const k = (made ??= make())
      const strokes = from.tiles()
      // The same picture without its depth: that is read here.
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screen.color, 0)
      gl.viewport(0, 0, screen.w, screen.h)
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.colorMask(true, true, true, false)
      bindTexture(gl, 0, strokes, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 2, screen.depth)
      const begin = (p: typeof k.air) => {
        p.use()
        gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
        p.int('marks', 0)
        p.int('depth', 2)
        gl.uniform2f(p.at('size'), screen.w, screen.h)
      }
      const send = ({ vao, vbo }: typeof k.soft, data: Float32Array, n: number) => {
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, n)
      }
      // Each of the three in all the ways in which it is ever laid on (gpu.ts).
      if (forNobody(gl)) for (const [p, to, each, ways] of [[k.floor, k.flat, FLOOR, [[gl.DST_COLOR, gl.SRC_COLOR], [gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA]]], [k.melt, k.run, MELTS, [[gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA]]], [k.air, k.soft, SOFT, [[gl.ONE, gl.ONE_MINUS_SRC_COLOR], [gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA], null]]] as readonly (readonly [Pass, typeof k.soft, number, readonly (readonly [number, number] | null)[]])[]) {
        begin(p)
        if (p.at('nearShade')) { bindTexture(gl, 3, from.sharp.depth); p.int('nearShade', 3) }
        send(to, g, 4 * each)
        for (const way of ways) {
          if (way) gl.blendFunc(...way)
          else { gl.disable(gl.BLEND); gl.colorMask(false, false, false, true) }
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        gl.enable(gl.BLEND)
        gl.colorMask(true, true, true, false)
      }
      if (forNobody(gl)) k.below.tries(view, screen)
      if (under) k.below.draw(under, view, screen, s.night ?? 0, undefined, s.map === 'alp')
      const ruts = fx ? floors(fx, s.tick) : 0
      if (ruts || fx?.now) begin(k.floor)
      if (ruts) {
        gl.uniform3f(k.floor.at('now'), 0, 0, 0)
        send(k.flat, g, ruts * FLOOR)
        gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR)
        gl.drawArrays(gl.TRIANGLES, 0, ruts)
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      const runs = fx ? smear(g, fx, s.tick) : 0
      if (runs) {
        begin(k.melt)
        bindTexture(gl, 3, from.sharp.depth)
        k.melt.int('nearShade', 3)
        send(k.run, g, runs * MELTS)
        gl.drawArrays(gl.TRIANGLES, 0, runs)
        if (fx?.now) begin(k.floor)
      }
      if (fx?.now) {
        gl.uniform3f(k.floor.at('now'), fx.now.best, fx.now.hot, 1)
        const gold = fx.now.tint ?? GOLD, n = strip(fx.now, gold)
        send(k.flat, g, n * FLOOR)
        gl.drawArrays(gl.TRIANGLES, 0, n)
        const { lands, much } = fx.now
        if (lands?.over) k.below.draw(lies(lands, much), view, screen, 0, LEARNS)
      }
      const n = fx ? gather(fx, s, view, cones, dry) : 0, many = fx ? shines(s, view) : 0
      if (n || many) {
        begin(k.air)
        bindTexture(gl, 3, from.sharp.depth)
        k.air.int('nearShade', 3)
        for (const what of ['right', 'up', 'ahead'] as const) gl.uniform3fv(k.air.at(what), view[what])
        gl.uniform1f(k.air.at('flits'), 0)
      }
      if (many) {
        // The less of it the brighter it is there already, or it would burn holes.
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
        send(k.soft, lit, many * SOFT)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      }
      if (n) {
        send(k.soft, d, n * SOFT)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
        if (flits) {
          gl.uniform1f(k.air.at('flits'), 1)
          gl.disable(gl.BLEND)
          gl.colorMask(false, false, false, true)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
        }
      }
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
      gl.colorMask(true, true, true, true)
    },
    /** Compiled before he raises the first dust. */
    ready() { (made ??= make()).below.ready() },
    dispose() {
      if (!made) return
      for (const { vao, vbo } of [made.soft, made.flat, made.run]) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
      }
      gl.deleteFramebuffer(made.frame)
      gl.deleteBuffer(made.four)
      made.air.dispose()
      made.below.dispose()
      made.floor.dispose()
      made.melt.dispose()
      made = null
    },
  }
}
