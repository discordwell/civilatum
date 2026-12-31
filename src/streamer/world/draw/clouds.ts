// The clouds, before they hang in the sky: cotton wool, pulled into lumps and glued on by a child. The graphics card makes each once, while the page loads, a tile for each of them, so it may
// have as many fibres as it likes; in the sky (sky.ts) it is one look into a tile. A tile knows how a cloud looks in light from the right (red), from the left (green) and from above (blue), and
// in alpha how deep a point lies in the wool: half is its edge.
import { FULL, pass, whole, type GL } from './gpu'
import { rolling } from './marks'
import { TOOLS } from './relief'

type Lump = readonly [x: number, y: number, r: number, before?: number]
/** A cloud is two wide, from -1 to 1, and rests on 0; no lump is over 0.8. A lump that is smaller than nothing is a bite out of it, and under 0.1 only a hole in it. */
const CLOUDS: readonly (readonly Lump[])[] = [
  [[-0.7, 0.13, 0.15], [-0.44, 0.24, 0.24], [-0.08, 0.35, 0.33], [0.28, 0.24, 0.26], [0.56, 0.19, 0.2], [0.78, 0.1, 0.11]],
  [[-0.76, 0.14, 0.13], [-0.5, 0.31, 0.29], [-0.14, 0.2, 0.22], [0.14, 0.25, 0.22], [0.42, 0.17, 0.18], [0.67, 0.11, 0.12]],
  [[-0.38, 0.17, 0.2], [-0.06, 0.24, 0.25], [0.3, 0.18, 0.2], [-0.2, 0.46, 0.2], [0.12, 0.5, 0.23], [0.02, 0.68, 0.13]],
  [[-0.62, 0.13, 0.14], [-0.38, 0.2, 0.2], [-0.08, 0.25, 0.24], [0.22, 0.2, 0.21], [0.47, 0.15, 0.16], [0.68, 0.1, 0.1]],
  [[-0.72, 0.14, 0.16], [-0.42, 0.32, 0.27], [-0.05, 0.17, 0.2], [0.3, 0.37, 0.3], [0.66, 0.18, 0.19], [0.1, 0.12, 0.16, 0.12]],
  [[-0.76, 0.1, 0.11], [-0.54, 0.17, 0.18], [-0.24, 0.24, 0.24], [0.08, 0.19, 0.2], [0.36, 0.3, 0.27], [0.67, 0.17, 0.17]],
  [[-0.46, 0.22, 0.23], [-0.12, 0.16, 0.19, 0.08], [-0.16, 0.44, 0.22], [0.2, 0.28, 0.27], [0.52, 0.15, 0.17]],
  [[-0.34, 0.16, 0.17], [0, 0.25, 0.25], [0.33, 0.14, 0.15]],
  [[-0.66, 0.16, 0.17], [-0.36, 0.2, 0.2], [-0.08, 0.36, 0.24], [0.2, 0.52, 0.22], [0.2, 0.2, 0.22], [0.5, 0.24, 0.21], [0.76, 0.12, 0.12]],
  [[-0.66, 0.2, 0.21], [-0.38, 0.17, 0.19], [-0.12, 0.17, 0.18], [0.14, 0.18, 0.19], [0.42, 0.28, 0.27], [0.72, 0.14, 0.15]],
  [[-0.42, 0.24, 0.25], [-0.04, 0.4, 0.29], [0.34, 0.3, 0.26], [-0.14, 0.13, 0.17, 0.14], [0.16, 0.15, 0.18, 0.12], [0.62, 0.13, 0.13], [-0.7, 0.11, 0.11]],
  [[-0.5, 0.12, 0.13], [-0.24, 0.26, 0.22], [0.08, 0.14, 0.17], [0.3, 0.12, 0.13], [0.72, 0.17, 0.12]],
  [[-0.6, 0.18, 0.19], [-0.26, 0.3, 0.26], [0.12, 0.26, 0.25], [0.44, 0.38, 0.22], [0.5, 0.14, 0.17], [0.76, 0.24, 0.13]],
  // And three that look like something: a duck, a cheese, a hand. Nobody says so.
  [[-0.1, 0.27, 0.27], [-0.36, 0.27, 0.21], [0.18, 0.27, 0.24], [-0.56, 0.38, 0.13], [-0.68, 0.47, 0.075], [0.34, 0.44, 0.15], [0.38, 0.6, 0.19, 0.05], [0.56, 0.57, 0.085], [0.65, 0.55, 0.07], [-0.2, 0.33, 0.17, 0.14]],
  [[0, 0.38, 0.33], [-0.16, 0.24, 0.21], [0.13, 0.22, 0.2], [-0.17, 0.52, 0.21], [0.22, 0.6, -0.21], [-0.15, 0.5, -0.065], [-0.21, 0.27, -0.05], [0.07, 0.24, -0.075], [-0.02, 0.38, -0.04], [0.23, 0.32, -0.04]],
  [[-0.07, 0.2, 0.2, 0.03], [0.12, 0.2, 0.19, 0.02], [-0.18, 0.38, 0.1], [-0.21, 0.48, 0.095], [-0.24, 0.58, 0.085], [-0.03, 0.42, 0.105], [-0.03, 0.54, 0.1], [-0.03, 0.65, 0.088],
    [0.12, 0.4, 0.1], [0.16, 0.51, 0.093], [0.2, 0.61, 0.082], [0.26, 0.33, 0.088], [0.33, 0.42, 0.08], [0.39, 0.49, 0.07], [-0.29, 0.22, 0.105], [-0.4, 0.3, 0.09]],
  // The last one has no end: a bank of them that hangs down out of a storm, upside down, and comes in on the left where it went out on the right.
  [[-0.92, 0.3, 0.2], [-0.68, 0.2, 0.24], [-0.4, 0.34, 0.19], [-0.2, 0.18, 0.2], [0.06, 0.4, 0.26], [0.32, 0.24, 0.18], [0.5, 0.44, 0.17], [0.7, 0.26, 0.22], [1.08, 0.3, 0.2], [-0.52, 0.02, 0.2], [0.2, 0.04, 0.24], [0.9, 0.04, 0.2],
    [-1.1, 0.04, 0.2], [-0.02, 0, 0.2], [0.55, 0.05, 0.2]],
]
export const MANY = CLOUDS.length, BANK = MANY - 1
/** The first so many are only clouds, and on each of their large lumps sit some small ones: a row of balls that are all alike is no cloud. */
const PLAIN = 13
function* fluffed(cloud: readonly Lump[], seed: number): Generator<Lump> {
  yield* cloud
  const dice = rolling(seed)
  for (const [x, y, r, before = 0] of cloud) {
    const many = r > 0.23 ? 4 : r > 0.15 ? 3 : 0
    // All round its upper side and out before it, each half as large or more, so that none looks like an ear.
    for (let i = 0; i < many; i++) {
      const a = -0.55 + ((i + 0.2 + 0.6 * dice()) / many) * 4.25, size = r * (0.46 + 0.2 * dice()), out = r * (0.5 + 0.18 * dice())
      yield [x + Math.cos(a) * out, y + Math.sin(a) * out, size, before + r * (0.25 + 0.3 * dice())]
    }
  }
}
const MOST = 36, WIDE = 512, HIGH = 256, HAIRS = 12
/** Under its foot so much of a tile is left for what hangs down; and how far from its edge alpha still tells the distance. */
export const FOOT = 0.14, REACH = 0.08

const FRAGMENT = `
in vec2 uv;
uniform vec4 lumps[${MOST}]; // where, how large (0: no more of them, less: gone), how far before the others
uniform int seed;
uniform float round_; // 1: it goes on for ever
out vec4 color;
${TOOLS}
/** Which way the fibres run: round and round, as the wool came off the roll. */
vec2 runs(vec2 p, float s){ float a=3.1*sin(p.x*5.1+s+1.7*sin(p.y*4.3+s*1.3))+2.6*sin(p.y*6.7-s*.7+1.4*sin(p.x*7.9-s))+1.3*sin(p.x*19.+p.y*15.+s*2.); return vec2(cos(a),sin(a)); }
/** Fibres: noise drawn out along the way they run. */
float fibres(vec2 p, float s, float long_){
  float sum=0.;
  for(int side=0;side<2;side++){
    vec2 q=p;
    for(int i=0;i<8;i++){ q+=runs(q,s)*(side==0?long_:-long_); sum+=rnd(ivec2(floor(q*230.)),ivec2(4096),int(s)).x*(1.-float(i)/9.); }
  }
  return clamp((sum/8.89-.5)*2.5+.5,0.,1.);
}
void main(){
  vec2 at=vec2(uv.x*2.-1.,uv.y-${FOOT}), big=vec2(uv.x,uv.y*.5);
  // Pulled by hand: nothing round is quite round.
  vec2 q=at+(vec2(hills(big,ivec2(7),seed),hills(big,ivec2(7),seed+1))-.5)*.05+(vec2(hills(big,ivec2(19),seed+2),hills(big,ivec2(19),seed+3))-.5)*.022;
  float f1=fibres(at+3.,float(seed)+5.,.007), f2=fibres(at.yx+3.,float(seed)+9.,.005);
  float d=9., sum=1e-5, k_=34.;
  vec3 n=vec3(0.), n0=vec3(0.,0.,1.);
  float z=0.;
  for(int i=0;i<${MOST};i++){
    vec4 l=lumps[i];
    if(l.z==0.) break;
    if(l.z<0.) continue;
    vec2 v=(q-l.xy)/l.z;
    float a=length(v), e=(a-1.)*l.z;
    if(e<d){ d=e; n0=vec3(v/max(a,1.),0.); z=max(z,l.w); }
    float h=sqrt(max(1.-a*a,0.)), w=exp((h*l.z+l.w)*k_)*(1.-smoothstep(.9,1.02,a));
    n+=vec3(v,h)*w;
    sum+=w;
  }
  float hole=0.;
  int many=0;
  for(int i=0;i<${MOST};i++){
    vec4 l=lumps[i];
    if(l.z>0.) many++;
    if(l.z>=0.) continue;
    vec2 v=q-l.xy;
    float far=length(v)+l.z;
    if(l.z<-.1){
      if(-far>d) n0=vec3(-v/max(length(v),.01),0.);
      d=max(d,-far);
      n+=vec3(-v/max(length(v),.01),.4)*sum*(1.-smoothstep(0.,.09,far));
    }else{
      hole=max(hole,1.-smoothstep(-.02,.02,far));
      n+=vec3(-v/-l.z*1.6,.3)*sum*(1.-smoothstep(-.01,.02,far));
    }
  }
  n0.z=sqrt(max(1.-dot(n0.xy,n0.xy),0.02));
  float in_=smoothstep(0.,.3,sum-1e-5);
  n=normalize(mix(n0,n/sum,in_)+vec3(0.,0.,1e-4));
  z=mix(z,log(sum)/k_,in_);
  vec3 P=vec3(q,z);
  n=normalize(n+vec3((f1-.5)*.35,(f2-.5)*.35,0.));
  vec3 lit=vec3(0.);
  for(int j=0;j<3;j++){
    vec3 way=j==0?vec3(.843,.32,.43):j==1?vec3(-.843,.32,.43):vec3(0.,.92,.39);
    float s=smoothstep(-.5,1.05,dot(n,way));
    for(int i=0;i<${MOST};i++){
      vec4 l=lumps[i];
      if(l.z<=0.) break;
      vec3 c=vec3(l.xy,l.w)-P;
      float t=dot(c,way), off=length(c-way*t);
      s*=1.-.55*(1.-smoothstep(l.z*.45,l.z*1.1,off))*smoothstep(l.z*.2,l.z*1.1,t);
    }
    lit[j]=s;
  }
  // Where lumps meet it is deep.
  float deep=1.;
  for(int i=0;i<${MOST};i++){
    vec4 l=lumps[i];
    if(l.z<=0.) break;
    vec3 c=vec3(l.xy,l.w)-P;
    float r=max(length(c),l.z);
    deep*=1.-.5*max(dot(n,c/r),0.)*(l.z*l.z)/(r*r);
  }
  lit*=deep*(1.-.45*hole);
  lit*=.86+.28*(f1*.6+f2*.4);
  if(round_>.5) d=min(d,q.y-.12);
  // Its edge is frayed, and single fibres have come loose.
  float edge=d+(f1-.5)*.024+(f2-.5)*.014;
  float a=-edge;
  for(int i=0;i<${HAIRS};i++){
    vec3 r=rnd(ivec2(i,1),ivec2(4096),seed), s=rnd(ivec2(i,2),ivec2(4096),seed);
    vec4 l=lumps[int(r.x*float(many))];
    float turn=r.y*6.2832, R=mix(.03,.11,r.z*r.z), side=s.x<.5?1.:-1.;
    vec2 out_=vec2(cos(turn),sin(turn)), from=l.xy+out_*l.z*.93, tilt=normalize(out_+vec2(-out_.y,out_.x)*side*mix(.4,2.,s.y));
    vec2 c=from+vec2(-tilt.y,tilt.x)*side*R, v=q-c, w=from-c;
    float g=atan(w.x*v.y-w.y*v.x,dot(w,v))*side, far=mix(.6,1.7,s.z);
    if(g<0.) g+=6.2832;
    float u=g/far;
    if(u<1.) a=max(a,mix(.004,.0005,u)-abs(length(v)-R));
  }
  color=vec4(lit,clamp(.5+.5*a/${REACH},0.,1.));
}`

/** Makes one after the other. */
export function* clouds(gl: GL): Generator<void, WebGLTexture, void> {
  const t = gl.TEXTURE_2D_ARRAY, tex = gl.createTexture()!, frame = gl.createFramebuffer()!, program = pass(gl, FULL, FRAGMENT, ['CLOUDS'])
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(t, tex)
  gl.texStorage3D(t, Math.log2(WIDE) + 1, gl.RGBA8, WIDE, HIGH, MANY)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  yield
  for (const [i, cloud] of CLOUDS.entries()) {
    const all = i < PLAIN ? [...fluffed(cloud, 91 + i * 7)] : cloud
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
    gl.viewport(0, 0, WIDE, HIGH)
    for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
    whole(gl)
    program.use()
    gl.uniform4fv(program.at('lumps[0]'), Float32Array.from({ length: MOST * 4 }, (_, k) => all[k >> 2]?.[k & 3] ?? 0))
    gl.uniform1i(program.at('seed'), 20 + i * 31)
    gl.uniform1f(program.at('round_'), +(i === BANK))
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
}
