import type { Camera } from '../camera'
import type { Vec3 } from '../math'
import { mirrorRect, viewProj, type Mat4 } from '../picture'
import { STRIDE, type Scene } from './scene'

// A hand-rolled WebGL2 renderer that draws one thing: instanced boxes. One draw call for the whole world (two with
// the rear camera), a sky gradient behind it, flat lighting, distance fog and darkened box edges for the toy look.

/** Trail West's picture: the nearest of the sixteen colours a computer of 1985 had, with its dots for what is between. */
const RETRO = `
uniform float uRetro;
const vec3 EGA[16] = vec3[16](vec3(0,0,0), vec3(0,0,2), vec3(0,2,0), vec3(0,2,2), vec3(2,0,0), vec3(2,0,2), vec3(2,1,0),
  vec3(2,2,2), vec3(1,1,1), vec3(1,1,3), vec3(1,3,1), vec3(1,3,3), vec3(3,1,1), vec3(3,1,3), vec3(3,3,1), vec3(3,3,3));
vec3 retro(vec3 c) {
  if (uRetro < 0.5) return c;
  ivec2 p = ivec2(gl_FragCoord.xy) & 1;
  // Louder first, or everything in the shade comes out grey.
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.5) * 4.6 + (float(p.x ^ p.y) * 2.0 - 1.0) * 0.3;
  vec3 best = EGA[0];
  for (int i = 1; i < 16; i++) if (distance(EGA[i], c) < distance(best, c)) best = EGA[i];
  return best / 3.0;
}`

const BOX_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iCenter;
layout(location=3) in vec3 iHalf;
layout(location=4) in vec4 iQuat;
layout(location=5) in vec4 iColor;
uniform mat4 uViewProj;
out vec3 vNormal; out vec3 vColor; out float vGlow; out vec3 vWorld; out vec3 vLocal; out vec3 vHalf;
vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
void main() {
  vec3 world = iCenter + qrot(iQuat, aPos * iHalf);
  vNormal = qrot(iQuat, aNormal);
  vColor = iColor.rgb; vGlow = iColor.a; vWorld = world; vLocal = aPos; vHalf = iHalf;
  gl_Position = uViewProj * vec4(world, 1.0);
}`

const BOX_FS = `#version 300 es
precision highp float;
in vec3 vNormal; in vec3 vColor; in float vGlow; in vec3 vWorld; in vec3 vLocal; in vec3 vHalf;
uniform vec3 uEye; uniform vec3 uSun; uniform vec3 uSky; uniform vec3 uFog;
uniform float uFogNear; uniform float uFogFar; uniform float uEdge; uniform float uFlash;
out vec4 outColor;${RETRO}
void main() {
  vec3 n = normalize(vNormal);
  float sun = max(dot(n, uSun), 0.0);
  vec3 ambient = mix(vec3(0.32, 0.3, 0.3), uSky, 0.5 + 0.5 * n.y);
  vec3 c = vColor * (ambient * 0.78 + vec3(1.0, 0.95, 0.85) * sun * 0.55) + vColor * vGlow;
  // Metres to the nearest edge of this face: the median of the three distances (the face's own axis is ~0).
  vec3 d = (1.0 - abs(vLocal)) * vHalf;
  float e = d.x + d.y + d.z - min(d.x, min(d.y, d.z)) - max(d.x, max(d.y, d.z));
  c *= mix(uEdge, 1.0, smoothstep(0.015, 0.07, e));
  float f = smoothstep(uFogNear, uFogFar, distance(vWorld, uEye));
  c = mix(c, uFog, f) + uFlash * 0.18;
  outColor = vec4(retro(c), 1.0);
}`

const SKY_VS = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vNdc;
void main() { vNdc = P[gl_VertexID]; gl_Position = vec4(P[gl_VertexID], 0.999, 1.0); }`

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvViewProj; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform float uFlash;
out vec4 outColor;${RETRO}
void main() {
  vec4 a = uInvViewProj * vec4(vNdc, -1.0, 1.0);
  vec4 b = uInvViewProj * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(b.xyz / b.w - a.xyz / a.w);
  float t = clamp(dir.y * 1.6 + 0.05, 0.0, 1.0);
  vec3 c = mix(uHorizon, uTop, t);
  c += vec3(1.0, 0.85, 0.6) * pow(max(dot(dir, normalize(uSun)), 0.0), 48.0) * 0.5;
  outColor = vec4(retro(c + uFlash * vec3(0.5, 0.45, 0.6)), 1.0);
}`

function cubeVertices(): Float32Array {
  // 6 faces x 2 triangles x 3 vertices, position then normal.
  const faces: [Vec3, Vec3, Vec3][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ]
  const v: number[] = []
  for (const [n, u, w] of faces) {
    const corner = (a: number, b: number): number[] => [
      n[0] + u[0] * a + w[0] * b,
      n[1] + u[1] * a + w[1] * b,
      n[2] + u[2] * a + w[2] * b,
      ...n,
    ]
    v.push(...corner(-1, -1), ...corner(1, -1), ...corner(1, 1), ...corner(-1, -1), ...corner(1, 1), ...corner(-1, 1))
  }
  return new Float32Array(v)
}

function invert(m: Mat4): Mat4 {
  const inv = new Float32Array(16)
  const a = m
  inv[0] = a[5]! * a[10]! * a[15]! - a[5]! * a[11]! * a[14]! - a[9]! * a[6]! * a[15]! + a[9]! * a[7]! * a[14]! + a[13]! * a[6]! * a[11]! - a[13]! * a[7]! * a[10]!
  inv[4] = -a[4]! * a[10]! * a[15]! + a[4]! * a[11]! * a[14]! + a[8]! * a[6]! * a[15]! - a[8]! * a[7]! * a[14]! - a[12]! * a[6]! * a[11]! + a[12]! * a[7]! * a[10]!
  inv[8] = a[4]! * a[9]! * a[15]! - a[4]! * a[11]! * a[13]! - a[8]! * a[5]! * a[15]! + a[8]! * a[7]! * a[13]! + a[12]! * a[5]! * a[11]! - a[12]! * a[7]! * a[9]!
  inv[12] = -a[4]! * a[9]! * a[14]! + a[4]! * a[10]! * a[13]! + a[8]! * a[5]! * a[14]! - a[8]! * a[6]! * a[13]! - a[12]! * a[5]! * a[10]! + a[12]! * a[6]! * a[9]!
  inv[1] = -a[1]! * a[10]! * a[15]! + a[1]! * a[11]! * a[14]! + a[9]! * a[2]! * a[15]! - a[9]! * a[3]! * a[14]! - a[13]! * a[2]! * a[11]! + a[13]! * a[3]! * a[10]!
  inv[5] = a[0]! * a[10]! * a[15]! - a[0]! * a[11]! * a[14]! - a[8]! * a[2]! * a[15]! + a[8]! * a[3]! * a[14]! + a[12]! * a[2]! * a[11]! - a[12]! * a[3]! * a[10]!
  inv[9] = -a[0]! * a[9]! * a[15]! + a[0]! * a[11]! * a[13]! + a[8]! * a[1]! * a[15]! - a[8]! * a[3]! * a[13]! - a[12]! * a[1]! * a[11]! + a[12]! * a[3]! * a[9]!
  inv[13] = a[0]! * a[9]! * a[14]! - a[0]! * a[10]! * a[13]! - a[8]! * a[1]! * a[14]! + a[8]! * a[2]! * a[13]! + a[12]! * a[1]! * a[10]! - a[12]! * a[2]! * a[9]!
  inv[2] = a[1]! * a[6]! * a[15]! - a[1]! * a[7]! * a[14]! - a[5]! * a[2]! * a[15]! + a[5]! * a[3]! * a[14]! + a[13]! * a[2]! * a[7]! - a[13]! * a[3]! * a[6]!
  inv[6] = -a[0]! * a[6]! * a[15]! + a[0]! * a[7]! * a[14]! + a[4]! * a[2]! * a[15]! - a[4]! * a[3]! * a[14]! - a[12]! * a[2]! * a[7]! + a[12]! * a[3]! * a[6]!
  inv[10] = a[0]! * a[5]! * a[15]! - a[0]! * a[7]! * a[13]! - a[4]! * a[1]! * a[15]! + a[4]! * a[3]! * a[13]! + a[12]! * a[1]! * a[7]! - a[12]! * a[3]! * a[5]!
  inv[14] = -a[0]! * a[5]! * a[14]! + a[0]! * a[6]! * a[13]! + a[4]! * a[1]! * a[14]! - a[4]! * a[2]! * a[13]! - a[12]! * a[1]! * a[6]! + a[12]! * a[2]! * a[5]!
  inv[3] = -a[1]! * a[6]! * a[11]! + a[1]! * a[7]! * a[10]! + a[5]! * a[2]! * a[11]! - a[5]! * a[3]! * a[10]! - a[9]! * a[2]! * a[7]! + a[9]! * a[3]! * a[6]!
  inv[7] = a[0]! * a[6]! * a[11]! - a[0]! * a[7]! * a[10]! - a[4]! * a[2]! * a[11]! + a[4]! * a[3]! * a[10]! + a[8]! * a[2]! * a[7]! - a[8]! * a[3]! * a[6]!
  inv[11] = -a[0]! * a[5]! * a[11]! + a[0]! * a[7]! * a[9]! + a[4]! * a[1]! * a[11]! - a[4]! * a[3]! * a[9]! - a[8]! * a[1]! * a[7]! + a[8]! * a[3]! * a[5]!
  inv[15] = a[0]! * a[5]! * a[10]! - a[0]! * a[6]! * a[9]! - a[4]! * a[1]! * a[10]! + a[4]! * a[2]! * a[9]! + a[8]! * a[1]! * a[6]! - a[8]! * a[2]! * a[5]!
  const det = a[0]! * inv[0]! + a[1]! * inv[4]! + a[2]! * inv[8]! + a[3]! * inv[12]!
  for (let i = 0; i < 16; i++) inv[i] = inv[i]! / (det || 1)
  return inv
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader')
    gl.attachShader(p, sh)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link')
  return p
}

export interface Renderer {
  draw(scene: Scene): void
  /** Frees the GL objects. The context stays with its canvas, so a remount on the same canvas can draw again. */
  dispose(): void
}

export interface RendererOptions {
  /** Multisampling. Off is a lever for a machine with no GPU. */
  antialias?: boolean
  /** The rear camera's second pass. Off is the other lever. */
  mirror?: boolean
}

/** A renderer for this canvas, or null when the browser has no WebGL2. */
export function createGlRenderer(canvas: HTMLCanvasElement, opts: RendererOptions = {}): Renderer | null {
  const mirrorOn = opts.mirror !== false
  const gl = canvas.getContext('webgl2', { antialias: opts.antialias !== false, powerPreference: 'high-performance' })
  if (!gl) return null
  const box = compile(gl, BOX_VS, BOX_FS)
  const sky = compile(gl, SKY_VS, SKY_FS)
  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n)
  const U = {
    viewProj: u(box, 'uViewProj'), eye: u(box, 'uEye'), sun: u(box, 'uSun'), sky: u(box, 'uSky'), fog: u(box, 'uFog'),
    fogNear: u(box, 'uFogNear'), fogFar: u(box, 'uFogFar'), edge: u(box, 'uEdge'), flash: u(box, 'uFlash'),
    retro: u(box, 'uRetro'), skyRetro: u(sky, 'uRetro'),
    inv: u(sky, 'uInvViewProj'), top: u(sky, 'uTop'), horizon: u(sky, 'uHorizon'), skySun: u(sky, 'uSun'), skyFlash: u(sky, 'uFlash'),
  }
  const vao = gl.createVertexArray()!
  gl.bindVertexArray(vao)
  const cube = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, cube)
  gl.bufferData(gl.ARRAY_BUFFER, cubeVertices(), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12)
  const inst = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, inst)
  let capacity = 0
  const layout: [number, number, number][] = [[2, 3, 0], [3, 3, 3], [4, 4, 6], [5, 4, 10]]
  for (const [loc, size, off] of layout) {
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, off * 4)
    gl.vertexAttribDivisor(loc, 1)
  }
  const skyVao = gl.createVertexArray()!
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)

  function pass(scene: Scene, cam: Camera, x: number, y: number, w: number, h: number): void {
    gl!.viewport(x, y, w, h)
    gl!.scissor(x, y, w, h)
    const vp = viewProj(cam, w / h)
    const L = scene.look
    gl!.depthMask(false)
    gl!.useProgram(sky)
    gl!.bindVertexArray(skyVao)
    gl!.uniformMatrix4fv(U.inv, false, invert(vp))
    gl!.uniform3fv(U.top, L.skyTop)
    gl!.uniform3fv(U.horizon, L.skyHorizon)
    gl!.uniform3fv(U.skySun, L.sun)
    gl!.uniform1f(U.skyFlash, L.flash)
    gl!.uniform1f(U.skyRetro, L.retro ? 1 : 0)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    gl!.depthMask(true)
    gl!.useProgram(box)
    gl!.bindVertexArray(vao)
    gl!.uniformMatrix4fv(U.viewProj, false, vp)
    gl!.uniform3fv(U.eye, cam.eye)
    const sl = Math.hypot(...L.sun)
    gl!.uniform3f(U.sun, L.sun[0] / sl, L.sun[1] / sl, L.sun[2] / sl)
    gl!.uniform3f(U.sky, (L.skyTop[0] + L.skyHorizon[0]) / 2, (L.skyTop[1] + L.skyHorizon[1]) / 2, (L.skyTop[2] + L.skyHorizon[2]) / 2)
    gl!.uniform3fv(U.fog, L.skyHorizon)
    gl!.uniform1f(U.fogNear, L.fogNear)
    gl!.uniform1f(U.fogFar, L.fogFar)
    gl!.uniform1f(U.edge, L.edge)
    gl!.uniform1f(U.flash, L.flash)
    gl!.uniform1f(U.retro, L.retro ? 1 : 0)
    gl!.drawArraysInstanced(gl!.TRIANGLES, 0, 36, scene.count)
  }

  return {
    dispose(): void {
      gl.deleteBuffer(cube)
      gl.deleteBuffer(inst)
      gl.deleteVertexArray(vao)
      gl.deleteVertexArray(skyVao)
      gl.deleteProgram(box)
      gl.deleteProgram(sky)
    },
    draw(scene: Scene): void {
      const w = canvas.width
      const h = canvas.height
      gl.bindBuffer(gl.ARRAY_BUFFER, inst)
      const floats = scene.count * STRIDE
      if (floats > capacity) {
        capacity = Math.max(floats, capacity * 2)
        gl.bufferData(gl.ARRAY_BUFFER, capacity * 4, gl.DYNAMIC_DRAW)
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.boxes, 0, floats)
      gl.enable(gl.SCISSOR_TEST)
      gl.clearColor(0, 0, 0, 1)
      gl.viewport(0, 0, w, h)
      gl.scissor(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      pass(scene, scene.camera, 0, 0, w, h)
      if (scene.mirror && mirrorOn) {
        // A rear-view mirror framed by a dark bezel. GL counts y from the bottom.
        const m = mirrorRect(w, h)
        const mx = m.x
        const mw = m.w
        const mh = m.h
        const my = h - m.y - m.h
        gl.scissor(mx - 4, my - 4, mw + 8, mh + 8)
        gl.clearColor(0.05, 0.05, 0.06, 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        pass(scene, scene.mirror, mx, my, mw, mh)
      }
      gl.disable(gl.SCISSOR_TEST)
    },
  }
}
