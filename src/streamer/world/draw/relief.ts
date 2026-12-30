// What things are made of, close to: for each material a tile with the slope of its height in red and green, how light it is in blue and how much it shines in alpha. The graphics
// card paints them once, while the page loads, so each may be as rich as one likes; its smaller copies level out by themselves, and nothing glitters far away.
import { FULL, pass, type GL } from './gpu'

/** Each tile: metres it covers, and the steepest slope it can keep (1 is 45 degrees; the less, the finer the steps). In the order of the stack. */
export const RELIEFS = {
  wear: [9, 0.12], plastic: [4, 0.1], card: [4, 0.12], flute: [1, 1], folder: [6, 0.12], crumple: [4, 0.8], wood: [4, 0.25], end: [1, 0.4], tape: [3.2, 0.2],
  sand: [6, 0.4], road: [4, 0.5], metal: [4, 0.12], cloth: [1, 0.6], stone: [5, 0.8], paper: [5, 0.15],
} as const satisfies Record<string, readonly [metres: number, steep: number]>
export type Relief = keyof typeof RELIEFS
const NAMES = Object.keys(RELIEFS) as Relief[]
export const layerOf = (name: Relief): number => NAMES.indexOf(name)

/** `p` runs from 0 to 1 over the tile and `size` is how many metres that is; everything here comes out on the other side where it went in. `n` is a whole number of cells to a side. */
const TOOLS = `
uvec3 mixed(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
/** Three numbers from 0 to 1 for a cell. */
vec3 rnd(ivec2 c, ivec2 n, int seed){ c=((c%n)+n)%n; return vec3(mixed(uvec3(uint(c.x),uint(c.y),uint(seed)))>>8u)/16777215.; }
/** Smooth hills, 0 to 1, with n.x by n.y cells: longer in one direction than in the other if one likes. */
float hills(vec2 p, ivec2 n, int seed){
  vec2 q=p*vec2(n), f=fract(q);
  ivec2 c=ivec2(floor(q));
  f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(rnd(c,n,seed).x,rnd(c+ivec2(1,0),n,seed).x,f.x),mix(rnd(c+ivec2(0,1),n,seed).x,rnd(c+ivec2(1,1),n,seed).x,f.x),f.y);
}
/** The same five times over, each twice as fine and half as high. */
float rough(vec2 p, ivec2 n, int seed){
  float sum=0., k=.516;
  for(int i=0;i<5;i++){ sum+=k*hills(p,n,seed+i*17); k*=.5; n*=2; }
  return sum;
}
/** Cells: x how far to the middle of the nearest, y how far to the border with its neighbour, z and w two numbers of that cell; in cells. */
vec4 cells(vec2 p, ivec2 n, int seed){
  vec2 q=p*vec2(n);
  ivec2 c=ivec2(floor(q));
  vec2 f=fract(q), best=vec2(0.);
  float d=9., edge=9.;
  vec3 who=vec3(0.);
  for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){
    vec3 r=rnd(c+ivec2(i,j),n,seed);
    vec2 o=vec2(i,j)+r.xy-f;
    float l=dot(o,o);
    if(l<d){ d=l; best=o; who=r; }
  }
  for(int j=-2;j<3;j++) for(int i=-2;i<3;i++){
    vec2 o=vec2(i,j)+rnd(c+ivec2(i,j),n,seed).xy-f, w=o-best;
    if(dot(w,w)>1e-4) edge=min(edge,dot(.5*(best+o),w/length(w)));
  }
  return vec4(sqrt(d),edge,fract(who.z*7.3),who.z);
}
/** The nearest of \`count\` straight strokes strewn over the tile: x metres from it, y how far along it (0 to 1), z a number of its own. \`way\` is where they point, \`wild\` how much they differ. */
vec3 strokes(vec2 p, float size, int count, float from, float to, float way, float wild, int seed){
  vec3 best=vec3(99.,0.,0.);
  for(int i=0;i<count;i++){
    vec3 r=rnd(ivec2(i,3),ivec2(4096),seed), s=rnd(ivec2(i,7),ivec2(4096),seed);
    float a=way+(s.x-.5)*wild, l=mix(from,to,s.y);
    vec2 d=vec2(cos(a),sin(a)), o=(fract(p-r.xy+.5)-.5)*size;
    float t=clamp(dot(o,d)/l+.5,0.,1.);
    float far=length(o-d*(t-.5)*l);
    if(far<best.x) best=vec3(far,t,r.z);
  }
  return best;
}
`

/** Each gives its height in metres, how light it is (.5 leaves the paint as it is) and how much it shines (.5 as the material says). */
const PAINTED: Partial<Record<Relief, string>> = {
}

const FRAGMENT = `
in vec2 uv;
uniform int layer;
out vec4 color;
const vec2 KIND[${NAMES.length}]=vec2[${NAMES.length}](${NAMES.map((n) => `vec2(${RELIEFS[n].map((v) => v.toFixed(3)).join()})`).join()});
${TOOLS}
${NAMES.map((n) => `vec3 ${n}_(vec2 p, float size){ ${PAINTED[n] ?? 'return vec3(0.,.5,.5);'} }`).join('\n')}
vec3 stuff(vec2 p){
  float size=KIND[layer].x;
${NAMES.map((n, i) => `  if(layer==${i}) return ${n}_(p,size);`).join('\n')}
  return vec3(0.,.5,.5);
}
uniform float dot_; // one point of the tile
void main(){
  vec3 me=stuff(uv);
  float k=1./(2.*dot_*KIND[layer].x*KIND[layer].y);
  vec2 slope=vec2(stuff(uv+vec2(dot_,0.)).x-stuff(uv-vec2(dot_,0.)).x,stuff(uv+vec2(0.,dot_)).x-stuff(uv-vec2(0.,dot_)).x)*k;
  color=clamp(vec4(slope*.5+.5,me.yz),0.,1.);
}`

/** Paints one tile after the other into the stack. */
export function reliefs(gl: GL, side = 1024) {
  const t = gl.TEXTURE_2D_ARRAY
  const program = pass(gl, FULL, FRAGMENT, ['RELIEF'])
  return function* (): Generator<void, WebGLTexture, void> {
    const tex = gl.createTexture()!, frame = gl.createFramebuffer()!
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(t, tex)
    gl.texStorage3D(t, Math.log2(side) + 1, gl.RGBA8, side, side, NAMES.length)
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
    if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    yield
    for (let i = 0; i < NAMES.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
      gl.viewport(0, 0, side, side)
      for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
      gl.bindVertexArray(null)
      program.use()
      gl.uniform1i(program.at('layer'), i)
      gl.uniform1f(program.at('dot_'), 1 / side)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      yield
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(frame)
    program.dispose()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(t, tex)
    gl.generateMipmap(t)
    return tex
  }()
}
