// Draws what an ending puts together: the sky, everything solid under one key light and the fireworks' own colours, the
// same again upside down in the wet ground, its shadow, the lenses, and the streaks of light over it all.
import { multiply, perspective, program } from '../looks/gl'
import type { Mat4 } from '../looks/gl'
import { SPARK_FLOATS } from './fireworks'
import type { Sparks } from './fireworks'
import { FLOATS, STUFF } from './mesh'
import type { RGB, Sink, V3 } from './mesh'

export interface Light {
  at: V3
  c: RGB
}
export interface Shot {
  /** Where the eye is, and how far it is turned and rolled. */
  eye: V3
  pitch: number
  yaw: number
  roll: number
  /** Pixels to a metre one metre away, and where straight ahead is in the picture. */
  focal: number
  cx: number
  cy: number
  w: number
  h: number
  time: number
  key: V3
  keyTint: RGB
  /** The light from above and off the ground, and the one that draws every edge. */
  over: RGB
  under: RGB
  rim: RGB
  /** The sky from its top to the horizon, and the haze everything goes into. */
  sky: readonly [RGB, RGB, RGB]
  fog: RGB
  haze: number
  stars: number
  lights: readonly Light[]
  /** How much of the scene the ground gives back. */
  wet: number
  /** Beats, for whatever pulses. */
  beat: number
}

const VERT = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
uniform mat4 vp;
uniform highp int pass;
uniform vec3 key;
out vec3 P,N,C;
flat out float S;
void main(){
  P=pos; N=norm; C=tint; S=stuff;
  vec3 q=pos;
  if(pass==1) q.y=-q.y;
  if(pass==2){ q.xz-=key.xz/key.y*max(q.y,0.); q.y=.004; }
  gl_Position=vp*vec4(q,1.);
}`

const FRAG = `
in vec3 P,N,C;
flat in float S;
uniform highp int pass;
uniform vec3 eye,key,keyC,over,under,rimC,fogC;
uniform float haze,time,wet,beat;
uniform vec3 boomP[4],boomC[4];
out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main(){
  if(pass==2){ color=vec4(0.,.005,.02,.55); return; }
  if(pass==1&&P.y<0.) discard;
  int id=int(S+.5);
  // In the water it is seen from under it.
  vec3 V=normalize((pass==1?vec3(eye.x,-eye.y,eye.z):eye)-P);
  vec3 lin=pow(C,vec3(2.2));
  vec3 n=normalize(N);
  vec3 g=cross(dFdx(P),dFdy(P));
  g*=sign(dot(g,V));
  float inside=1.;
  if(id!=8&&dot(g,n)<-.15*length(g)){ n=-n; inside=.42; }
  float alpha=1.;
  float rough=.05,power=14.;
  if(id==1){ rough=.16; power=18.; }
  if(id==2){ rough=.34; power=26.; }
  if(id==5){ rough=.95; power=70.; }
  if(id==6){ rough=.3; power=10.; }
  if(id==11){ rough=.16; power=40.; }
  if(id==8){
    // Asphalt, worn, with water standing in it.
    float a=noise(P.xz*3.1)*.5+noise(P.xz*9.)*.3+noise(P.xz*41.)*.2;
    float pool=smoothstep(.46,.6,noise(P.xz*.85+3.7)*.65+noise(P.xz*2.3)*.35);
    lin*=.65+.6*a;
    n=normalize(vec3((noise(P.xz*7.+vec2(time*.4,0.))-.5)*.12*pool,1.,(noise(P.xz*7.+9.)-.5)*.12*pool));
    float edge=pow(1.-clamp(V.y,0.,1.),4.);
    alpha=1.-wet*clamp(mix(.2+.35*edge,.62+.3*edge,pool),0.,.93);
    rough=.5*pool; power=90.;
  }
  if(id==9){
    // Glazed brick.
    vec2 q=vec2(P.x+P.z,P.y)*vec2(2.1,4.6);
    q.x+=.5*mod(floor(q.y),2.);
    vec2 f=abs(fract(q)-.5);
    float line=smoothstep(.44,.48,max(f.x*1.,f.y));
    lin*=(.75+.5*hash(floor(q)))*(1.-.65*line);
    rough=.1*(1.-line); power=30.;
  }
  if(id==12){
    // Bathroom tiles, one straight over the other.
    vec2 q=vec2(P.x+P.z,P.y)*4.6;
    vec2 f=abs(fract(q)-.5);
    float line=smoothstep(.45,.49,max(f.x,f.y));
    lin*=(.9+.16*hash(floor(q)))*(1.-.5*line);
    rough=.16*(1.-line); power=30.;
  }
  float nv=clamp(dot(n,V),0.,1.);
  float kd=clamp(dot(n,key)*.62+.38,0.,1.); kd*=kd*(1.6-.6*kd);
  vec3 lit=keyC*kd+mix(under,over,n.y*.5+.5);
  vec3 H=normalize(key+V);
  float spec=pow(clamp(dot(n,H),0.,1.),power)*rough;
  vec3 shine=keyC*spec*1.6;
  float edge=pow(1.-nv,2.6);
  lit+=rimC*edge*(.35+.65*clamp(n.y+.4,0.,1.))*(id==8?0.:1.);
  for(int i=0;i<4;i++){
    vec3 l=normalize(boomP[i]-P);
    float d=clamp(dot(n,l)*.7+.3,0.,1.);
    lit+=boomC[i]*(.1+.6*d*d+1.5*edge*clamp(dot(n,l)+.55,0.,1.));
    shine+=boomC[i]*pow(clamp(dot(n,normalize(l+V)),0.,1.),power)*rough*1.6;
  }
  if(id!=8&&id!=9&&id!=12&&id!=4) lit*=mix(.62,1.,smoothstep(0.,.32,P.y));
  vec3 c=lin*lit*inside+shine*inside;
  if(id==3){
    // Brass: what it sees more than what it is.
    vec3 R=reflect(-V,n);
    float e=smoothstep(-.25,.1,R.y)*.55+smoothstep(.35,.8,R.y)*.9+.12;
    c=lin*(e*(keyC*.8+over)+lit*.35)+keyC*pow(clamp(dot(R,key),0.,1.),26.)*vec3(1.6,1.3,.8);
    for(int i=0;i<4;i++) c+=lin*boomC[i]*pow(clamp(dot(R,normalize(boomP[i]-P)),0.,1.),6.)*1.8;
    c*=inside;
  }
  if(id==4) c=lin*1.9;
  if(id==7) c=lin*(1.15+1.9*pow(.5+.5*sin(beat*3.14159-P.x*1.1),3.));
  if(id==11) c+=lin*.34*(n.z>.5?1.:.35)*(1.+.3*pow(.5+.5*cos(beat*6.28318),4.));
  if(id==10){
    vec3 R=reflect(-V,n);
    float band=smoothstep(.02,.05,abs(fract(dot(R.xy,vec2(.9,.55))*1.1+.18)-.5)-.36);
    float s=pow(clamp(dot(R,key),0.,1.),22.);
    c=vec3(.75,.9,1.)*(.10+.5*edge)+keyC*(s*2.2+band*.22);
    for(int i=0;i<4;i++) c+=boomC[i]*pow(clamp(dot(R,normalize(boomP[i]-P)),0.,1.),5.)*1.3;
    alpha=clamp(.06+.5*edge+max(c.r,max(c.g,c.b))*.55,0.,.92);
  }
  float far=length(eye-P);
  c=mix(c,fogC,1.-exp(-max(far-5.,0.)*haze));
  c=c*(1.+c*.12)/(1.+c*.62);
  c=pow(c,vec3(1./2.2));
  if(pass==1) c*=.8;
  color=vec4(c,alpha);
}`

const SKY_VERT = `
layout(location=0) in vec2 at;
out vec2 uv;
void main(){ uv=at; gl_Position=vec4(at,.9999,1.); }`
const SKY_FRAG = `
in vec2 uv;
uniform vec3 top,mid,low;
uniform vec2 size,centre;
uniform float focal,stars,time;
uniform vec4 glow[4];
uniform vec3 glowC[4];
out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 px=(uv*.5+.5)*size;
  float e=((px.y-(size.y-centre.y))/focal);
  float k=clamp(e*1.9,0.,1.);
  vec3 c=mix(low,mid,smoothstep(0.,.35,k)); c=mix(c,top,smoothstep(.25,1.,k));
  if(stars>0.){
    vec2 q=px/max(3.,size.y/230.); vec2 i=floor(q);
    float h=hash(i);
    if(h>.993&&e>.12) c+=stars*(.35+.65*hash(i+7.))*(.6+.4*sin(time*2.+h*900.))*smoothstep(.5,.1,length(fract(q)-.5));
  }
  for(int i=0;i<4;i++){
    float d=length(px-glow[i].xy)/glow[i].z;
    c+=glowC[i]*(.34*exp(-d*d*2.2)+.12*exp(-d*.9));
  }
  c+=(hash(px)-.5)*.0012;
  color=vec4(pow(max(c,0.),vec3(1./2.2)),1.);
}`

const SPARK_VERT = `
layout(location=0) in vec3 pos;
layout(location=1) in vec2 st;
layout(location=2) in vec3 tint;
uniform mat4 vp;
uniform highp int pass;
out vec2 uv; out vec3 C;
void main(){ uv=st; C=tint; vec3 q=pos; if(pass==1) q.y=-q.y; gl_Position=vp*vec4(q,1.); }`
const SPARK_FRAG = `
in vec2 uv; in vec3 C;
uniform float dim;
out vec4 color;
void main(){
  if(uv.y>=2.){
    float r=length(vec2(uv.x,uv.y*2.-5.));
    color=vec4(C*exp(-r*r*3.2)*smoothstep(1.,.5,r)*dim,0.);
    return;
  }
  float a=exp(-uv.x*uv.x*3.4)*smoothstep(0.,.35,uv.y)*smoothstep(1.,.8,uv.y);
  float core=exp(-uv.x*uv.x*16.)*smoothstep(.3,.8,uv.y);
  color=vec4((C*a+vec3(max(C.r,max(C.g,C.b)))*core*.6)*dim,0.);
}`

export interface Stage {
  /** `still` never changes and is drawn with everything else; `solid` and `clear` are this frame's. */
  draw(shot: Shot, still: Still | null, solid: Sink, clear: Sink, sparks: Sparks): void
  still(s: Sink): Still
  dispose(): void
}
export interface Still {
  draw(): void
  dispose(): void
}

export function viewProj(s: Shot): Mat4 {
  const p = perspective(1, 1, 0.05, 90)
  p[0] = (2 * s.focal) / s.w
  p[5] = (2 * s.focal) / s.h
  p[8] = -((2 * s.cx) / s.w - 1)
  p[9] = (2 * s.cy) / s.h - 1
  const [sy, cy, sp, cp, sr, cr] = [Math.sin(s.yaw), Math.cos(s.yaw), Math.sin(s.pitch), Math.cos(s.pitch),
    Math.sin(s.roll), Math.cos(s.roll)]
  // The eye's own axes: right, up and back.
  const b: V3 = [-sy * cp, -sp, cy * cp]
  const r0: V3 = [cy, 0, sy]
  const u0: V3 = [-sy * sp, cp, cy * sp]
  const r: V3 = [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr]
  const u: V3 = [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr - r0[2] * sr]
  const d = (a: V3): number => -(a[0] * s.eye[0] + a[1] * s.eye[1] + a[2] * s.eye[2])
  return multiply(p, new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, d(r), d(u),
    d(b), 1]))
}

export function makeStage(canvas: HTMLCanvasElement): Stage | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: true })
  if (!gl) return null
  const solidP = program(gl, VERT, FRAG)
  const skyP = program(gl, SKY_VERT, SKY_FRAG)
  const sparkP = program(gl, SPARK_VERT, SPARK_FRAG)
  const vaoOf = (buf: WebGLBuffer, floats: number, parts: readonly number[]): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    let at = 0
    parts.forEach((n, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, floats * 4, at * 4)
      at += n
    })
    gl.bindVertexArray(null)
    return vao
  }
  const moving = (floats: number, parts: readonly number[]) => {
    const buf = gl.createBuffer()!
    const vao = vaoOf(buf, floats, parts)
    let n = 0
    return {
      load(data: Float32Array, length: number): void {
        n = length / floats
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, length), gl.STREAM_DRAW)
      },
      draw(): void {
        if (n === 0) return
        gl.bindVertexArray(vao)
        gl.drawArrays(gl.TRIANGLES, 0, n)
      },
      dispose(): void {
        gl.deleteBuffer(buf)
        gl.deleteVertexArray(vao)
      },
    }
  }
  const SOLID = [3, 3, 3, 1]
  const solids = moving(FLOATS, SOLID)
  const clears = moving(FLOATS, SOLID)
  const lights = moving(SPARK_FLOATS, [3, 2, 3])
  const skyBuf = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const skyVao = vaoOf(skyBuf, 2, [2])
  // The ground, one great square of it.
  const groundBuf = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, groundBuf)
  const g: number[] = []
  for (const [x, z] of [[-60, 9], [60, 9], [60, -60], [-60, 9], [60, -60], [-60, -60]] as const) g.push(x, 0, z, 0, 1,
    0, 0.3, 0.33, 0.39, STUFF.ground)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW)
  const groundVao = vaoOf(groundBuf, FLOATS, SOLID)

  return {
    still(s) {
      const buf = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, s.data.subarray(0, s.n), gl.STATIC_DRAW)
      const vao = vaoOf(buf, FLOATS, SOLID)
      const n = s.n / FLOATS
      return {
        draw() {
          gl.bindVertexArray(vao)
          gl.drawArrays(gl.TRIANGLES, 0, n)
        },
        dispose() {
          gl.deleteBuffer(buf)
          gl.deleteVertexArray(vao)
        },
      }
    },
    draw(s, still, solid, clear, sparks) {
      if (gl.isContextLost()) return
      solids.load(solid.data, solid.n)
      clears.load(clear.data, clear.n)
      lights.load(sparks.data, sparks.n)
      const vp = viewProj(s)
      const px = canvas.width / s.w
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.depthMask(true)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      const boomP = new Float32Array(12)
      const boomC = new Float32Array(12)
      const glow = new Float32Array(16)
      s.lights.slice(0, 4).forEach((l, i) => {
        boomP.set(l.at, i * 3)
        boomC.set(l.c, i * 3)
        const d = [l.at[0], l.at[1], l.at[2], 1]
        const c = [0, 1, 3].map((r) => vp[r]! * d[0]! + vp[4 + r]! * d[1]! + vp[8 + r]! * d[2]! + vp[12 + r]!)
        glow.set([(c[0]! / c[2]! / 2 + 0.5) * canvas.width, (c[1]! / c[2]! / 2 + 0.5) * canvas.height,
          0.32 * Math.min(canvas.width, canvas.height), 0], i * 4)
      })

      skyP.use()
      gl.uniform3fv(skyP.at('top'), s.sky[0])
      gl.uniform3fv(skyP.at('mid'), s.sky[1])
      gl.uniform3fv(skyP.at('low'), s.sky[2])
      gl.uniform2f(skyP.at('size'), canvas.width, canvas.height)
      gl.uniform2f(skyP.at('centre'), s.cx * px, s.cy * px)
      gl.uniform1f(skyP.at('focal'), s.focal * px)
      gl.uniform1f(skyP.at('stars'), s.stars)
      gl.uniform1f(skyP.at('time'), s.time)
      gl.uniform4fv(skyP.at('glow[0]'), glow)
      gl.uniform3fv(skyP.at('glowC[0]'), boomC)
      gl.depthMask(false)
      gl.bindVertexArray(skyVao)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.depthMask(true)

      const streaks = (pass: number): void => {
        if (sparks.n === 0) return
        sparkP.use()
        gl.uniformMatrix4fv(sparkP.at('vp'), false, vp)
        gl.uniform1i(sparkP.at('pass'), pass)
        gl.uniform1f(sparkP.at('dim'), pass === 1 ? 0.6 : 1)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.depthMask(false)
        lights.draw()
        gl.depthMask(true)
        gl.disable(gl.BLEND)
      }
      const pass = (n: number): void => gl.uniform1i(solidP.at('pass'), n)
      solidP.use()
      gl.uniformMatrix4fv(solidP.at('vp'), false, vp)
      gl.uniform3fv(solidP.at('eye'), s.eye)
      gl.uniform3fv(solidP.at('key'), s.key)
      gl.uniform3fv(solidP.at('keyC'), s.keyTint)
      gl.uniform3fv(solidP.at('over'), s.over)
      gl.uniform3fv(solidP.at('under'), s.under)
      gl.uniform3fv(solidP.at('rimC'), s.rim)
      gl.uniform3fv(solidP.at('fogC'), s.fog)
      gl.uniform1f(solidP.at('haze'), s.haze)
      gl.uniform1f(solidP.at('time'), s.time)
      gl.uniform1f(solidP.at('wet'), s.wet)
      gl.uniform1f(solidP.at('beat'), s.beat)
      gl.uniform3fv(solidP.at('boomP[0]'), boomP)
      gl.uniform3fv(solidP.at('boomC[0]'), boomC)

      // Upside down first, and the wet ground laid over it. With no ground there is nothing to be seen in it.
      if (s.wet > 0) {
        pass(1)
        still?.draw()
        solids.draw()
        streaks(1)
      }
      gl.clear(gl.DEPTH_BUFFER_BIT)
      solidP.use()
      pass(0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      if (s.wet > 0) {
        gl.bindVertexArray(groundVao)
        gl.drawArrays(gl.TRIANGLES, 0, 6)
      }
      // Each place in shadow once.
      pass(2)
      gl.enable(gl.STENCIL_TEST)
      gl.stencilFunc(gl.EQUAL, 0, 255)
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
      gl.depthMask(false)
      if (s.wet > 0) solids.draw()
      gl.disable(gl.STENCIL_TEST)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      pass(0)
      still?.draw()
      solids.draw()
      streaks(0)
      solidP.use()
      pass(0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      clears.draw()
      gl.depthMask(true)
      gl.disable(gl.BLEND)
    },
    dispose() {
      solids.dispose()
      clears.dispose()
      lights.dispose()
      for (const b of [skyBuf, groundBuf]) gl.deleteBuffer(b)
      for (const v of [skyVao, groundVao]) gl.deleteVertexArray(v)
      for (const p of [solidP, skyP, sparkP]) gl.deleteProgram(p.id)
    },
  }
}
