import { cross, unit, type V3 } from '../../deadwatch/ending/mesh'
import type { Below } from '../hero/mark'
import { NEAR, type View } from './eye'
import { bindTexture, pass, type GL } from './gpu'
import { AIR } from './light'
import { LIGHT } from './shade'

// His shadow where he will come down (hero/mark.ts), laid on the picture after the world is in it: over studs, blades, letters painted on the floor and whatever else lies there, for each point asks how far it is from the
// middle, and not from the ground it lies on.

const VERTEX = `
layout(location=0) in vec3 where;
uniform mat4 vp;
out vec3 W;
out float deep;
void main(){ gl_Position=vp*vec4(where,1.); W=where; deep=gl_Position.w; }`
const FRAGMENT = `
${AIR}
in vec3 W;
in float deep;
uniform highp sampler2D depth;
uniform vec2 size;
uniform vec4 lies;   // its middle, and how large it is for its true size
uniform vec4 up;     // which way the ground looks, and how soft its edge is
uniform vec4 way;    // the way he goes; 0 on his wheel, 1 he alone, 2 a car; how dark it is
uniform vec4 lamp;   // the light round it, and how much of all this there is
out vec4 color;
${LIGHT}
float box(vec2 p, vec2 half_, float r){ vec2 d=abs(p)-half_+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  vec3 d=eye+(W-eye)*(world/deep)-lies.xyz;
  // What stands there higher than his knee is not the ground: his wheel, as he comes down on it.
  float off=dot(d,up.xyz), on_=1.-smoothstep(.3,.5,abs(off));
  if(on_<=0.) discard;
  vec2 q=vec2(dot(d.xz,way.xy),dot(d.xz,vec2(-way.y,way.x)))/lies.w;
  // From above: a wheel on its edge, a helmet, two ears and the tail behind him.
  float head=length(q*vec2(.94,1.))-.56, ears=length(vec2(q.x+.1,abs(q.y)-.74))-.37;
  float tail=max(abs(q.y-.2*sin(q.x*3.6+1.8))-.05,max(q.x+.5,-1.55-q.x));
  float it=way.z>1.5?box(q,vec2(1.85,.95),.4):min(min(head,ears),way.z>.5?tail:min(box(q,vec2(.92,.4),.22),tail));
  float in_=1.-smoothstep(-up.w,up.w,it), r=length(q)/(way.z>1.5?2.9:2.1), halo=max(1.-r*r,0.);
  halo*=halo*(1.-in_);
  // Of a bright floor the lamp makes hardly more: of a dark one all there is.
  color=vec4(lamp.rgb*halo,in_*way.w)*on_*lamp.w;
}`

/** How much larger and softer it is for each metre he is up there, and up to how many; how dark it is when he is all but down, and high up. */
const HIGHER = { grows: 0.085, soft: 0.055, most: 9 }, SOFT = 0.07, DARK = [0.86, 0.5] as const
/** On the alp the sun throws his shadow as well, and the ground is no bright tarmac: both together had been a hole, 1 of 255 in trodden grass (a stranger, 2027-01-01). So much of it there, and so much softer at its edge. */
const ALP = { dark: 0.55, soft: 0.1 } as const
/** The light of the lamp round it by day and by night, and where he learns how far he would jump. */
const DAY: V3 = [0.075, 0.06, 0.04], NIGHT: V3 = [0.2, 0.16, 0.1]
export const GOLD: V3 = [0.62, 0.4, 0.13]

export function below(gl: GL) {
  let made: { p: ReturnType<typeof pass>; vao: WebGLVertexArrayObject; vbo: WebGLBuffer } | null = null
  const make = () => {
    const [p, vao, vbo] = [pass(gl, VERTEX, FRAGMENT), gl.createVertexArray()!, gl.createBuffer()!]
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return { p, vao, vbo }
  }
  const four = new Float32Array(12)
  return {
    /** Blending is on, and nothing asks for the depth but the shader itself (puffs.ts). `light`: another light round it than that of the hour. */
    draw(b: Below, view: View, screen: { w: number; h: number; depth: WebGLTexture | null }, night: number, light?: V3, alp = false): void {
      if (b.much <= 0.01) return
      const { p, vao, vbo } = (made ??= make()), high = Math.min(b.high, HIGHER.most), large = 1 + HIGHER.grows * high, reach = (b.form === 'car' ? 3.1 : 2.3) * large
      const to: V3 = [b.at[0] - view.at[0], b.at[1] - view.at[1], b.at[2] - view.at[2]], far = Math.hypot(...to), z = unit(to), x = unit(cross(z, view.up)), y = cross(x, z), k = far > reach * 1.2 ? 1 / Math.sqrt(1 - (reach / far) ** 2) : 0
      // Too near: then all of the picture is asked, a little before the eye.
      const [o, half] = k ? [b.at, reach * k] : [[view.at[0] + z[0], view.at[1] + z[1], view.at[2] + z[2]] as V3, 4]
      for (const [i, [u, v]] of ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).entries()) for (let a = 0; a < 3; a++) four[i * 3 + a] = o[a]! + x[a]! * u * half + y[a]! * v * half
      p.use()
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      p.int('depth', 2)
      bindTexture(gl, 2, screen.depth)
      gl.uniform2f(p.at('size'), screen.w, screen.h)
      gl.uniform4f(p.at('lies'), ...b.at, large)
      gl.uniform4f(p.at('up'), ...b.n, SOFT + (alp ? ALP.soft : 0) + HIGHER.soft * high)
      gl.uniform4f(p.at('way'), Math.cos(b.yaw), -Math.sin(b.yaw), b.form === 'car' ? 2 : b.form === 'alone' ? 1 : 0, (DARK[0] + (DARK[1] - DARK[0]) * (high / HIGHER.most)) * (alp ? ALP.dark : 1))
      const [r, g, c] = light ?? DAY.map((d, i) => d + (NIGHT[i]! - d) * night) as unknown as V3
      gl.uniform4f(p.at('lamp'), r, g, c, b.much)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, four, gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    },
    /** In a picture for nobody (gpu.ts). */
    tries(view: View, screen: { w: number; h: number; depth: WebGLTexture | null }): void { this.draw({ at: view.at, n: [0, 1, 0], yaw: 0, high: 0, much: 1, form: 'alone' } as Below, view, screen, 0) },
    ready() { made ??= make() },
    dispose() {
      made?.p.dispose()
      if (made) gl.deleteVertexArray(made.vao), gl.deleteBuffer(made.vbo)
      made = null
    },
  }
}
