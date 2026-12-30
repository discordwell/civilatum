
// A soft background, as a lens has it that is wide open: the picture is drawn twice, with him and without. What is only in the first is he, and stays sharp; the
// ground at his feet too; the farther something is from that, the wider each of its points becomes.

const VERTEX = `#version 300 es
out vec2 uv;
void main(){ uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.); gl_Position=vec4(uv*2.-1.,0.,1.); }`
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D full, bare;
uniform vec2 size;
/** How wide a point becomes at most, in parts of the picture's height; where his feet are, and how high the ground's far end is above them. */
uniform float soft, feet, deep;
float him(vec2 p){ vec3 d=abs(texture(full,p).rgb-texture(bare,p).rgb); return max(d.r,max(d.g,d.b)); }
void main(){
  vec2 one=1./size;
  // A hole in him, where he has the colour of what is behind him, is closed from all sides.
  float m=0.;
  for(int i=0;i<8;i++){ float a=float(i)*.7854; vec2 o=vec2(cos(a),sin(a))*one; m+=smoothstep(.03,.09,him(uv+o*2.5))+smoothstep(.03,.09,him(uv+o*6.)); }
  m=max(smoothstep(.03,.09,him(uv)),smoothstep(8.,12.,m));
  float y=uv.y-feet;
  float wide=soft*(y>0.?smoothstep(.02,deep,y):.8*smoothstep(.06,.34,-y));
  vec3 sum=vec3(0.); float all=0.;
  float lod=max(0.,log2(wide*size.y/6.));
  for(int i=0;i<44;i++){
    float r=sqrt((float(i)+.5)/44.), a=float(i)*2.39996;
    vec2 p=uv+vec2(cos(a)*size.y/size.x,sin(a))*r*wide;
    vec3 c=textureLod(bare,p,lod).rgb;
    // What shines, shines through: the bright points become discs.
    float k=1.+3.*smoothstep(.75,1.,dot(c,vec3(.3,.55,.15)));
    sum+=c*k; all+=k;
  }
  // His shadow lies on the ground he stands on, and that is sharp.
  vec3 ground=mix(texture(full,uv).rgb,sum/all,smoothstep(0.,.004,wide));
  color=vec4(mix(ground,texture(full,uv).rgb,m),1.);
}`

export interface Soft {
  canvas: HTMLCanvasElement
  /** `draw` puts the picture on `from`, with him or without. `feet` and `deep` in parts of the height, from below. */
  take(from: HTMLCanvasElement, draw: (him: boolean) => void, soft: number, feet: number, deep: number): void
  dispose(): void
}
export function softener(): Soft | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const at = (name: string) => gl.getUniformLocation(program, name)
  const [full, bare] = [gl.createTexture(), gl.createTexture()]
  const vao = gl.createVertexArray()
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const send = (unit: number, t: WebGLTexture | null, from: HTMLCanvasElement, small: boolean): void => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from)
    if (small) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  }
  return {
    canvas,
    take(from, draw, soft, feet, deep) {
      if (canvas.width !== from.width || canvas.height !== from.height) Object.assign(canvas, { width: from.width, height: from.height })
      draw(true)
      send(0, full, from, false)
      draw(false)
      send(1, bare, from, true)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform1i(at('full'), 0)
      gl.uniform1i(at('bare'), 1)
      gl.uniform2f(at('size'), canvas.width, canvas.height)
      gl.uniform1f(at('soft'), soft)
      gl.uniform1f(at('feet'), feet)
      gl.uniform1f(at('deep'), Math.max(0.05, deep))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
