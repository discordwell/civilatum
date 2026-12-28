// Draws the Heap in daylight: one sun with a soft shadow around the wheel, light off the sky and off the ground, haze,
// and a dark spot straight under the wheel, on whatever is there, so that a jump can be judged. Everything is one
// list of triangles (ending/mesh.ts); a number on each corner says what it is made of.
import { multiply, perspective, program } from '../deadwatch/looks/gl'
import type { Mat4 } from '../deadwatch/looks/gl'
import { FLOATS, clamp, cross, dot, len, mul, sub, unit } from '../deadwatch/ending/mesh'
import type { Sink, V3 } from '../deadwatch/ending/mesh'

/** What a surface is made of. */
export const MADE = { matte: 0, gloss: 1, wax: 2, cheese: 3, fur: 4, metal: 5, water: 6, cloud: 7, glow: 8, dirt: 9,
  road: 10, wood: 11,
  cloth: 12, grass: 13, stud: 14 } as const

export interface Shot {
  eye: V3
  at: V3
  roll: number
  /** Up and down, in radians. */
  fov: number
  time: number
  /** Towards the sun. */
  sun: V3
  /** What the sharp shadows are drawn around, and the spot under the wheel: its place, its size and how dark. */
  focus: V3
  spot: readonly [number, number, number, number]
  dark: number
}

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}`
const AIR = `
uniform vec3 sun;
vec3 airAt(vec3 d){
  float up=clamp(d.y,0.,1.);
  vec3 c=mix(vec3(.58,.79,.95),vec3(.06,.3,.8),pow(up,.5));
  c=mix(c,vec3(1.,.9,.72),.55*pow(clamp(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),sun),0.,1.),7.)*(1.-up*.6));
  return c;
}`

const VERT = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
uniform mat4 vp,sunVp;
out vec3 P,N,C; out vec4 L;
flat out float S;
void main(){
  P=pos; N=norm; C=tint; S=stuff;
  L=sunVp*vec4(pos+norm*.045,1.);
  gl_Position=vp*vec4(pos,1.);
}`
const FRAG = `
precision highp sampler2DShadow;
in vec3 P,N,C; in vec4 L;
flat in float S;
uniform sampler2DShadow shade;
uniform vec3 eye; uniform vec4 spot; uniform float dark,time;
out vec4 color;
${NOISE}${AIR}
float lit(){
  vec3 q=L.xyz*.5+.5;
  vec2 e=abs(L.xy);
  float edge=smoothstep(.86,1.,max(e.x,e.y));
  if(edge>=1.||q.z>1.) return 1.;
  float t=1./2048.,sum=0.;
  for(int i=0;i<4;i++){ vec2 o=(vec2(float(i&1),float(i>>1))-.5)*2.2*t; sum+=texture(shade,vec3(q.xy+o,q.z-.0009)); }
  return mix(sum*.25,1.,edge);
}
void main(){
  int id=int(S+.5);
  vec3 toEye=eye-P; float far=length(toEye); vec3 V=toEye/far;
  vec3 c=pow(max(C,0.),vec3(2.2)), n=normalize(N);
  if(dot(n,V)<-.25&&id!=6) n=-n;
  float gloss=0.,power=20.,wrapL=.18,back=0.;
  if(id==1){ gloss=.42; power=52.; }
  if(id==2){ gloss=.55; power=38.; back=.1; }
  if(id==3){ gloss=.16; power=16.; wrapL=.42; back=.28; }
  if(id==4){ wrapL=.4; }
  if(id==5){ gloss=.8; power=60.; }
  if(id==7){ wrapL=.6; }
  if(id==9){ float g=noise(P.xz*1.7+P.y)*.5+noise(P.xz*7.+P.y*3.)*.3+noise(P.xz*23.)*.2; c*=.74+.52*g; }
  if(id==10){ c*=.86+.2*noise(P.xz*31.)+.12*noise(P.xz*3.); }
  if(id==12){ c*=.95+.1*noise(P.xz*40.+P.y*40.); wrapL=.35; back=.15; }
  if(id==13){ c*=.78+.3*noise(P.xz*.22)+.22*noise(P.xz*2.1); }
  if(id==6){
    vec2 f=P.xz*1.4;
    float a=noise(f+vec2(time*.7,time*.5)),b=noise(f*2.3-vec2(time*.6,-time*.9));
    n=normalize(vec3((a-.5)*.55,1.,(b-.5)*.55));
    c=mix(c,vec3(.75,.93,1.),smoothstep(.6,.72,a*.6+b*.5));
    gloss=.8; power=90.;
  }
  float ndl=dot(n,sun);
  float s=id==7?1.:lit();
  // The odd cloud passes over.
  float cloudy=1.-.16*smoothstep(.5,.75,noise(P.xz*.045+time*.05));
  float key=clamp((ndl+wrapL)/(1.+wrapL),0.,1.)*s*cloudy;
  // Straight under the wheel, on whatever is there.
  float under=0.;
  if(P.y<spot.y+.12&&n.y>.3){ float d=length(P.xz-spot.xz)/spot.w; under=dark*smoothstep(1.,.35,d); }
  vec3 skyL=vec3(.36,.56,.95)*.62,groundL=vec3(.95,.7,.46)*.34;
  vec3 amb=mix(groundL,skyL,n.y*.5+.5)*(1.-.55*under);
  vec3 keyC=vec3(1.,.9,.7)*1.55;
  vec3 col=c*(keyC*key*(1.-.8*under)+amb);
  col+=c*vec3(1.,.72,.4)*back*pow(clamp(dot(-V,sun)*.5+.5,0.,1.),2.);
  float edge=pow(1.-clamp(dot(n,V),0.,1.),id==4?2.2:4.);
  vec3 R=reflect(-V,n);
  if(gloss>0.){
    col+=keyC*s*gloss*pow(clamp(dot(R,sun),0.,1.),power)*(1.-under);
    col+=airAt(vec3(R.x,abs(R.y),R.z))*gloss*(.1+(id==2?.2:.7)*edge);
  }
  if(id==4) col+=(keyC*.16*s+skyL*.25)*edge*(.4+c*2.);
  else col+=skyL*edge*.1;
  if(id==5){ col=mix(col,airAt(vec3(R.x,abs(R.y),R.z))*(.35+c),.5); }
  if(id==8) col=c*1.65;
  if(id==7) col=mix(vec3(.62,.75,.92),vec3(1.12,1.08,1.02),clamp(ndl*.55+.5+n.y*.18,0.,1.));
  vec3 d=-V;
  float hz=1.-exp(-pow(max(far-14.,0.)*(id==7?.002:.0033),1.4));
  col=mix(col,airAt(vec3(d.x,max(d.y,0.)*.35,d.z))*.98,hz);
  col*=.86;
  col=(col*(2.4*col+.05))/(col*(2.35*col+.62)+.13);
  color=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}`

const DEEP_VERT = `
layout(location=0) in vec3 pos;
uniform mat4 vp;
void main(){ gl_Position=vp*vec4(pos,1.); }`
const DEEP_FRAG = 'void main(){}'

const SKY_VERT = `
layout(location=0) in vec2 at;
uniform vec3 right,up,ahead;
out vec3 D;
void main(){ D=ahead+right*at.x+up*at.y; gl_Position=vec4(at,.99999,1.); }`
const SKY_FRAG = `
in vec3 D; out vec4 color;
${NOISE}${AIR}
void main(){
  vec3 d=normalize(D);
  vec3 c=airAt(d);
  float s=clamp(dot(d,sun),0.,1.);
  c+=vec3(1.,.86,.6)*(pow(s,900.)*3.+pow(s,40.)*.22);
  c=(c*(2.4*c+.05))/(c*(2.35*c+.62)+.13);
  color=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`

export interface Still {
  /** The middle of it and how far out it goes. */
  at: V3
  reach: number
  draw(): void
  dispose(): void
}
export interface Stage {
  /** Keeps something that never changes. */
  still(s: Sink): Still
  draw(shot: Shot, still: readonly Still[], moving: Sink): void
  dispose(): void
}

const MAP = 2048
/** Half the width of the ground the sharp shadows cover. */
const REACH = 21

function lookAt(eye: V3, at: V3, roll: number): { view: Mat4; right: V3; up: V3; ahead: V3 } {
  const ahead = unit(sub(at, eye))
  const r0 = unit(cross(ahead, [0, 1, 0]))
  const u0 = cross(r0, ahead)
  const [c, s] = [Math.cos(roll), Math.sin(roll)]
  const right: V3 = [r0[0] * c + u0[0] * s, r0[1] * c + u0[1] * s, r0[2] * c + u0[2] * s]
  const up: V3 = [u0[0] * c - r0[0] * s, u0[1] * c - r0[1] * s, u0[2] * c - r0[2] * s]
  const view = new Float32Array([right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2],
    -ahead[2], 0,
    -dot(right, eye), -dot(up, eye), dot(ahead, eye), 1])
  return { view, right, up, ahead }
}

/** What the sun sees around `focus`, moved in whole dots of the map so that shadows do not crawl. */
function sunView(sun: V3, focus: V3): Mat4 {
  const right = unit(cross([0, 1, 0], sun))
  const up = cross(sun, right)
  const dotSize = (2 * REACH) / MAP
  const x = Math.round(dot(right, focus) / dotSize) * dotSize
  const y = Math.round(dot(up, focus) / dotSize) * dotSize
  const z = dot(sun, focus)
  const [k, deep] = [1 / REACH, 1 / 45]
  return new Float32Array([right[0] * k, up[0] * k, -sun[0] * deep, 0, right[1] * k, up[1] * k, -sun[1] * deep, 0,
    right[2] * k, up[2] * k,
    -sun[2] * deep, 0, -x * k, -y * k, z * deep, 1])
}

/** How far a point is from the line towards the sun. */
const across = (d: V3, sun: V3): number => len(sub(d, mul(sun, dot(d, sun))))

export function makeStage(canvas: HTMLCanvasElement): Stage | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const solid = program(gl, VERT, FRAG)
  const deep = program(gl, DEEP_VERT, DEEP_FRAG)
  const sky = program(gl, SKY_VERT, SKY_FRAG)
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
  const SOLID = [3, 3, 3, 1]
  const moveBuf = gl.createBuffer()!
  const moveVao = vaoOf(moveBuf, FLOATS, SOLID)
  const skyBuf = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const skyVao = vaoOf(skyBuf, 2, [2])

  const map = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, map)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const)
    gl.texParameteri(gl.TEXTURE_2D, k, v)
  const mapInto = gl.createFramebuffer()!
  gl.bindFramebuffer(gl.FRAMEBUFFER, mapInto)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0)
  gl.drawBuffers([gl.NONE])
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  return {
    still(s) {
      const buf = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, s.data.subarray(0, s.n), gl.STATIC_DRAW)
      const vao = vaoOf(buf, FLOATS, SOLID)
      const n = s.n / FLOATS
      const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
      for (let i = 0; i < s.n; i += FLOATS) for (const k of [0, 1, 2]) {
        lo[k] = Math.min(lo[k]!, s.data[i + k]!)
        hi[k] = Math.max(hi[k]!, s.data[i + k]!)
      }
      return {
        at: [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2],
        reach: Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2,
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
    draw(shot, stills, moving) {
      if (gl.isContextLost()) return
      gl.bindBuffer(gl.ARRAY_BUFFER, moveBuf)
      gl.bufferData(gl.ARRAY_BUFFER, moving.data.subarray(0, moving.n), gl.STREAM_DRAW)
      const all = (seen: (s: Still) => boolean): void => {
        for (const s of stills) if (seen(s)) s.draw()
        gl.bindVertexArray(moveVao)
        gl.drawArrays(gl.TRIANGLES, 0, moving.n / FLOATS)
      }
      const sunVp = sunView(shot.sun, shot.focus)
      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(true)
      gl.bindFramebuffer(gl.FRAMEBUFFER, mapInto)
      gl.viewport(0, 0, MAP, MAP)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.5, 2)
      deep.use()
      gl.uniformMatrix4fv(deep.at('vp'), false, sunVp)
      all((s) => across(sub(s.at, shot.focus), shot.sun) < s.reach + REACH * 1.42)
      gl.disable(gl.POLYGON_OFFSET_FILL)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)

      const { width: w, height: h } = canvas
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const { view, right, up, ahead } = lookAt(shot.eye, shot.at, shot.roll)
      const vp = multiply(perspective(shot.fov, w / h, 0.12, 420), view)
      solid.use()
      gl.uniformMatrix4fv(solid.at('vp'), false, vp)
      gl.uniformMatrix4fv(solid.at('sunVp'), false, sunVp)
      gl.uniform3fv(solid.at('eye'), shot.eye)
      gl.uniform3fv(solid.at('sun'), shot.sun)
      gl.uniform4fv(solid.at('spot'), shot.spot)
      gl.uniform1f(solid.at('dark'), shot.dark)
      gl.uniform1f(solid.at('time'), shot.time)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, map)
      gl.uniform1i(solid.at('shade'), 0)
      // Whatever is wholly behind the eye or off to one side is left out.
      const half = Math.atan(Math.tan(shot.fov / 2) * Math.hypot(1, w / h))
      all((s) => {
        const d = sub(s.at, shot.eye)
        const far = len(d)
        return far < s.reach || Math.acos(clamp(dot(d, ahead) / far, -1, 1)) < half +
          Math.asin(Math.min(1, s.reach / far))
      })
      // The sky last, where nothing is in front of it.
      const t = Math.tan(shot.fov / 2)
      gl.depthFunc(gl.LEQUAL)
      sky.use()
      gl.uniform3fv(sky.at('sun'), shot.sun)
      gl.uniform3f(sky.at('right'), right[0] * t * (w / h), right[1] * t * (w / h), right[2] * t * (w / h))
      gl.uniform3f(sky.at('up'), up[0] * t, up[1] * t, up[2] * t)
      gl.uniform3fv(sky.at('ahead'), ahead)
      gl.bindVertexArray(skyVao)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.depthFunc(gl.LESS)
    },
    dispose() {
      gl.deleteTexture(map)
      gl.deleteFramebuffer(mapInto)
      for (const b of [moveBuf, skyBuf]) gl.deleteBuffer(b)
      for (const v of [moveVao, skyVao]) gl.deleteVertexArray(v)
      for (const p of [solid, deep, sky]) gl.deleteProgram(p.id)
    },
  }
}
