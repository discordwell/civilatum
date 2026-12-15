import type { Vec3 } from '../math'
import type { Camera } from '../camera'
import { STRIDE, type Scene } from './scene'

/** The cam corner the facecam may cover, top right (look.md); BuildView.css has it as --cam-w and --cam-h. */
export const CAM_CORNER = { w: 228, h: 200 }

// A hand-rolled WebGL2 renderer that draws one thing: instanced boxes. One draw call for the whole world (two with
// the rear camera), a sky gradient behind it, flat lighting, distance fog and darkened box edges for the toy look.
// At night the sun and the ambient light fade and the car's headlights become a cone of light.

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
uniform float uNight; uniform float uHeadOn; uniform vec3 uHeadPos; uniform vec3 uHeadDir;
out vec4 outColor;
void main() {
  vec3 n = normalize(vNormal);
  float day = 1.0 - uNight;
  float sun = max(dot(n, uSun), 0.0) * day;
  vec3 ambient = mix(vec3(0.32, 0.3, 0.3), uSky, 0.5 + 0.5 * n.y) * (1.0 - 0.86 * uNight);
  vec3 c = vColor * (ambient * 0.78 + vec3(1.0, 0.95, 0.85) * sun * 0.55) + vColor * vGlow;
  if (uHeadOn > 0.0) {
    vec3 L = vWorld - uHeadPos;
    float d = length(L);
    float cone = smoothstep(0.86, 0.97, dot(L / max(d, 0.001), uHeadDir));
    c += vColor * vec3(1.0, 0.95, 0.8) * cone * 1.7 / (1.0 + d * d * 0.0025) * uHeadOn;
  }
  // Metres to the nearest edge of this face: the median of the three distances (the face's own axis is ~0).
  vec3 d = (1.0 - abs(vLocal)) * vHalf;
  float e = d.x + d.y + d.z - min(d.x, min(d.y, d.z)) - max(d.x, max(d.y, d.z));
  c *= mix(uEdge, 1.0, smoothstep(0.015, 0.07, e));
  float f = smoothstep(uFogNear, uFogFar, distance(vWorld, uEye));
  c = mix(c, uFog, f) + uFlash * 0.18;
  outColor = vec4(c, 1.0);
}`

const SKY_VS = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vNdc;
void main() { vNdc = P[gl_VertexID]; gl_Position = vec4(P[gl_VertexID], 0.999, 1.0); }`

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvViewProj; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform float uFlash;
out vec4 outColor;
void main() {
  vec4 a = uInvViewProj * vec4(vNdc, -1.0, 1.0);
  vec4 b = uInvViewProj * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(b.xyz / b.w - a.xyz / a.w);
  float t = clamp(dir.y * 1.6 + 0.05, 0.0, 1.0);
  vec3 c = mix(uHorizon, uTop, t);
  c += vec3(1.0, 0.85, 0.6) * pow(max(dot(dir, normalize(uSun)), 0.0), 48.0) * 0.5;
  outColor = vec4(c + uFlash * vec3(0.5, 0.45, 0.6), 1.0);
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

type Mat4 = Float32Array

function perspective(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}
function lookAt(eye: Vec3, target: Vec3): Mat4 {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2]
  let l = Math.hypot(zx, zy, zz) || 1
  zx /= l; zy /= l; zz /= l
  let xx = zz, xy = 0, xz = -zx // up (0,1,0) x z
  l = Math.hypot(xx, xy, xz) || 1
  xx /= l; xy /= l; xz /= l
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx
  const m = new Float32Array(16)
  m[0] = xx; m[1] = yx; m[2] = zx
  m[4] = xy; m[5] = yy; m[6] = zy
  m[8] = xz; m[9] = yz; m[10] = zz
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2])
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2])
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2])
  m[15] = 1
  return m
}
function mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0
      for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!
      o[c * 4 + r] = s
    }
  return o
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

export function viewProj(cam: Camera, aspect: number): Mat4 {
  return mul(perspective(cam.fov, aspect, 0.1, 700), lookAt(cam.eye, cam.target))
}

/** Project a world point to canvas pixels, or null when it is behind the camera. */
export function project(cam: Camera, w: number, h: number, p: Vec3): [number, number] | null {
  const m = viewProj(cam, w / h)
  const x = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!
  const y = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!
  const ww = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!
  if (ww <= 0.1) return null
  return [((x / ww + 1) / 2) * w, ((1 - y / ww) / 2) * h]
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
    night: u(box, 'uNight'), headOn: u(box, 'uHeadOn'), headPos: u(box, 'uHeadPos'), headDir: u(box, 'uHeadDir'),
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
    gl!.uniform1f(U.night, L.night)
    gl!.uniform1f(U.headOn, L.headlights ? 1 : 0)
    if (L.headlights) {
      gl!.uniform3fv(U.headPos, L.headlights.pos)
      gl!.uniform3fv(U.headDir, L.headlights.dir)
    }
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
        // A rear-view mirror, top centre, framed by a dark bezel, and kept left of the cam corner (228 px wide) that
        // the facecam may cover: on a small window it moves left, but not over the distance readout top left (15u
        // wide, u the HUD's type size, BuildView.css --u), and narrows instead. BuildView.css .bv-rearcam centres its
        // label under it by the same sums.
        const u = Math.min(18, Math.max(10, 0.03 * h))
        const fit = w - CAM_CORNER.w - 8
        const mx = Math.round(Math.max(Math.min((w - w * 0.28) / 2, fit - w * 0.28), w * 0.02 + 15 * u))
        const mw = Math.round(Math.min(w * 0.28, fit - mx))
        const mh = Math.round(h * 0.13)
        const my = h - mh - Math.round(h * 0.03)
        gl.scissor(mx - 4, my - 4, mw + 8, mh + 8)
        gl.clearColor(0.05, 0.05, 0.06, 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        pass(scene, scene.mirror, mx, my, mw, mh)
      }
      gl.disable(gl.SCISSOR_TEST)
    },
  }
}
