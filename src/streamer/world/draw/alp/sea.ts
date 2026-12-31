// The sea of clouds round the alp. It is no picture on a floor: a landscape of cloud with a height at each point (`HILLS`), and how much cloud the sun has to come through to get to a point of it (`THROUGH`), both made once and laid side by
// side like tiles; it drifts as a whole, so the light in it stays right. In every picture one goes along each line of sight through it, at half the size (`MARCH`), and the sky lays that before its peaks (sky.ts).
import type { V3 } from '../../types'
import { bindTexture, floats, FULL, openTexture, pass, target, whole, type GL } from '../gpu'
import { AIR } from '../light'
import { LIGHT } from '../shade'
import { ALP, SEA } from './block'

const WIDE = 1024, DEEP = 64
/** How far below its own top the four numbers of the light are taken. */
const BELOW = [0, 3, 8, 18] as const

const DICE = `
vec2 toss(vec2 p, float many){ p=mod(p,many); vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
/** Soft hills that begin again after \`many\` of them. */
float soft_(vec2 p, float many){
  vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=toss(i,many)*2.-1., b=toss(i+vec2(1.,0.),many)*2.-1., c=toss(i+vec2(0.,1.),many)*2.-1., d=toss(i+1.,many)*2.-1.;
  return mix(mix(dot(a,f),dot(b,f-vec2(1.,0.)),u.x),mix(dot(c,f-vec2(0.,1.)),dot(d,f-1.),u.x),u.y);
}
/** Domes, one beside the other: 1 on top of each, 0 in the seams. */
float domes(vec2 p, float many){
  vec2 i=floor(p), f=p-i;
  float m=9., n=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), c=o+toss(i+o,many)*.9-f; float d=dot(c,c); if(d<m){ n=m; m=d; } else n=min(n,d); }
  return clamp(1.-m*1.25,0.,1.)*.8+.2*smoothstep(0.,.5,sqrt(n)-sqrt(m));
}
`
const HILLS = `
in vec2 uv;
out vec4 color;
${DICE}
void main(){
  vec2 p=uv+.006*vec2(soft_(uv*11.,11.),soft_(uv.yx*13.,13.))+.0022*vec2(soft_(uv*37.,37.),soft_(uv.yx*41.,41.));
  // Long swells across the wind; on their backs it boils, in the troughs it lies smooth.
  float swell=.5+.62*soft_(vec2(p.x*5.,p.y*8.)+vec2(0.,3.),40.)+.4*soft_(p*13.+.7,13.)+.12*soft_(p*29.,29.);
  swell=smoothstep(.0,1.,swell);
  float boils=smoothstep(.25,.8,swell+.35*soft_(p*9.+5.,9.));
  float a=domes(p*21.,21.), b=domes(p*47.+.31,47.), c=domes(p*103.+.7,103.), d=domes(p*223.+.2,223.);
  float h=swell*.56+boils*(.24*a+.13*b*(.5+.5*a)+.055*c*(.4+.6*b)+.02*d)+(1.-boils)*.03*soft_(p*61.,61.);
  color=vec4(h,boils,0.,1.);
}`
const MARCHES = `
/** How high the cloud stands here: 0 to 1 of the tile, and the great slow heave under it all, metres. */
float heave(vec2 q){ return 9.*sin(q.x*.00131+1.3)*sin(q.y*.00107+.4)+5.*sin(q.x*.0031-q.y*.0024); }
`
const THROUGH = `
in vec2 uv;
out vec4 color;
uniform sampler2D hills;
uniform vec3 sun;
void main(){
  const vec4 BELOW=vec4(${BELOW.map((b) => `${b}.`).join()});
  float h0=textureLod(hills,uv,0.).r*${2 * SEA.swing}.;
  float sums[4];
  for(int k=0;k<4;k++){
    float t=1., sum=0., y=h0-BELOW[k]-.5, by=1.6;
    for(int i=0;i<34;i++){
      vec3 q=vec3(0.,y,0.)+sun*(t+by*.5);
      if(q.y>${2 * SEA.swing + 2}.) break;
      float h=textureLod(hills,uv+q.xz/${SEA.tile}.,log2(max(by*.3,1.))).r*${2 * SEA.swing}.;
      sum+=smoothstep(-1.5,4.,h-q.y)*by;
      t+=by; by*=1.12;
    }
    sums[k]=sum;
  }
  color=vec4(sums[0],sums[1],sums[2],sums[3]);
}`
/** A block of wool that goes on in all directions, for whatever is too small for the hills. */
const WOOL = `
in vec2 uv;
uniform float slice;
out vec4 color;
vec3 toss3(vec3 p, float many){ p=mod(p,many); vec3 a=fract(p*vec3(.1031,.1030,.0973)); a+=dot(a,a.yxz+33.33); return fract((a.xxy+a.yxx)*a.zyx); }
float cells(vec3 p, float many){
  vec3 i=floor(p), f=p-i; float m=9.;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 o=vec3(x,y,z), c=o+toss3(i+o,many)-f; m=min(m,dot(c,c)); }
  return clamp(1.-m*1.3,0.,1.);
}
void main(){
  vec3 p=vec3(uv,slice);
  float a=cells(p*4.,4.), b=cells(p*9.,9.), c=cells(p*19.,19.);
  color=vec4(a*.55+b*.3+c*.15,b*.6+c*.4,0.,1.);
}`

const MARCH = `
${AIR}
in vec2 uv;
uniform mat3 rays;
uniform sampler2D hills, through;
uniform highp sampler3D fleece;
uniform float steps;
out vec4 color;
${LIGHT}
${ALP}
${MARCHES}
float ball(float c, float g){ return (1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5); }
void main(){
  color=vec4(0.,0.,0.,1.);
  vec3 d=rays*vec3(uv*2.-1.,1.);
  d/=length(d);
  const float LOW=ALP_SEA.x-ALP_SEA.y, TOP=ALP_SEA.x+ALP_SEA.y+15., FAR_=16000.;
  float a=eye.y>TOP?(d.y<-1e-4?(TOP-eye.y)/d.y:-1.):0.;
  if(a<0.) return;
  float b=d.y<0.?min((LOW-9.-eye.y)/min(d.y,-1e-5),FAR_):d.y>1e-4?min((TOP-eye.y)/d.y,FAR_):FAR_;
  if(b<=a) return;
  float dither=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  vec2 off=eye.xz+alpDrift.xy;
  vec3 sun=discNight.xyz;
  float c=dot(d,sun);
  // Light goes through a cloud and on in nearly the way it had: a wide lobe and a narrow one, and wider with every time it is thrown.
  float once=.62*ball(c,.72)+.3*ball(c,.2)+.12*ball(c,-.25), often=.75*ball(c,.32)+.3*ball(c,-.12), always=1.;
  vec3 sum=vec3(0.);
  float T=1., t=a, mean=0., got=0.;
  float slope=max(-d.y,0.)+.85;
  for(float i=0.;i<steps;i++){
    vec3 p=vec3(off.x+d.x*t,eye.y+d.y*t,off.y+d.z*t);
    float least=1.1+t*.0085, lod=log2(max(t*sizes.z*1.5/2.34,least*.32));
    vec2 q=p.xz*ALP_SEA.z;
    vec2 hb=textureLod(hills,q,max(lod,0.)).rg;
    float top_=LOW+heave(p.xz)+hb.x*2.*ALP_SEA.y, over=p.y-top_;
    // Where it boils its edge is torn.
    float near_=1.-smoothstep(260.,1100.,t);
    if(near_>0.&&over<7.){
      vec3 w=vec3(p.x,p.y*1.15,p.z);
      float f=textureLod(fleece,w/57.+vec3(0.,-time*.006,0.),max(lod-1.,0.)).r*.65+textureLod(fleece,w/17.+vec3(time*.004,-time*.013,0.),max(lod+.6,0.)).r*.35;
      over+=(.56-f)*(4.+9.*hb.y)*near_;
    }
    if(over>0.){
      t+=max(over/slope*.85,least)*(i==0.?dither:1.);
      if(t>b) break;
      continue;
    }
    float into=-over, by=least*(1.+.6*dither*step(i,1.));
    float dens=.115*smoothstep(0.,5.,into)+.006;
    vec4 s=textureLod(through,q,max(lod,0.));
    // How much of it the sun has come through, down here.
    float away=top_-p.y, thick=away<3.?mix(s.x,s.y,clamp(away/3.,0.,1.)):away<8.?mix(s.y,s.z,(away-3.)/5.):mix(s.z,s.w,min((away-8.)/10.,1.4));
    thick=max(thick,into*.5)*.115;
    vec3 lit=alpCrest.rgb*(once*exp(-thick)+.55*often*exp(-thick*.32)+.3*always*exp(-thick*.1))*.36;
    // And from the sky: all of it on the backs, little in the troughs.
    float wide_=textureLod(hills,q,5.5+max(lod-4.,0.)).r*2.*ALP_SEA.y+LOW+heave(p.xz), open_=clamp(.55+(p.y-wide_)*.045,0.,1.);
    vec3 dim=mix(alpDeep.rgb,alpHollow.rgb,open_*exp(-into*.05));
    float gone=1.-exp(-dens*by);
    sum+=T*gone*(lit+dim);
    mean+=T*gone*t; got+=T*gone;
    T*=1.-gone;
    if(T<.015) break;
    t+=by;
    if(t>b) break;
  }
  if(d.y<0.&&T>.0){
    // Below all of it is more of it.
    sum+=T*mix(alpDeep.rgb,alpHollow.rgb,.35); mean+=T*min(b,FAR_); got+=T; T=0.;
  }
  if(got>0.){
    float r=mean/got;
    // Far off it lies in the light of the air.
    float lost=1.-exp(-max(r-150.,0.)*.00021*(.4+alpPeakSky.w));
    sum=mix(sum,alpSky(vec3(d.x,.012,d.z))*got,lost);
  }
  color=vec4(sum,T);
}`

export function sea(gl: GL) {
  const rich = floats(gl)
  let made: { hills: WebGLTexture; through: WebGLTexture; fleece: WebGLTexture; march: ReturnType<typeof pass>; light: ReturnType<typeof pass>; frame: WebGLFramebuffer | null } | null = null
  let lit = ''
  const picture = rich ? target(gl, 'soft') : null
  const sheet = (inner: number, many: number): WebGLTexture => {
    const tex = gl.createTexture()!, t = gl.TEXTURE_2D
    openTexture(gl, tex)
    gl.texStorage2D(t, many, inner, WIDE, WIDE)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]] as const) gl.texParameteri(t, k, v)
    return tex
  }
  const draws = (w: number, h: number): void => {
    gl.viewport(0, 0, w, h)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    whole(gl)
  }
  return {
    picture: () => picture?.color ?? null,
    *load(): Generator<void> {
      if (made || !rich) return
      const frame = gl.createFramebuffer(), many = Math.log2(WIDE) + 1, hills = sheet(gl.RG16F, many), through = sheet(gl.RGBA16F, many), fleece = gl.createTexture()!
      const first = pass(gl, FULL, HILLS), wool = pass(gl, FULL, WOOL), march = pass(gl, FULL, MARCH, ['AS_ALP 1']), light = pass(gl, FULL, THROUGH)
      openTexture(gl, fleece, gl.TEXTURE_3D)
      gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RG8, DEEP, DEEP, DEEP)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]] as const) gl.texParameteri(gl.TEXTURE_3D, k, v)
      while (![first, wool, march, light].every((p) => p.ready())) yield
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hills, 0)
      draws(WIDE, WIDE)
      first.use()
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      openTexture(gl, hills)
      gl.generateMipmap(gl.TEXTURE_2D)
      yield
      for (let z = 0; z < DEEP; z += 8) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        draws(DEEP, DEEP)
        wool.use()
        for (let i = z; i < z + 8; i++) {
          gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, fleece, 0, i)
          gl.uniform1f(wool.at('slice'), (i + 0.5) / DEEP)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        yield
      }
      openTexture(gl, fleece, gl.TEXTURE_3D)
      gl.generateMipmap(gl.TEXTURE_3D)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      for (const p of [first, wool]) p.dispose()
      made = { hills, through, fleece, march, light, frame }
    },
    /** The clouds as this eye sees them, at half the size. `sun`: where the light comes from that one sees. False where there are none. */
    look(rays: readonly number[], sun: V3, w: number, h: number, steps = 56): boolean {
      if (!made || !picture) return false
      const { hills, through, fleece, march, light, frame } = made, key = sun.map((v) => v.toFixed(2)).join()
      if (key !== lit) {
        lit = key
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, through, 0)
        draws(WIDE, WIDE)
        light.use()
        bindTexture(gl, 1, hills)
        light.int('hills', 1)
        // Never flatter than this: from there on every hill lies in the shadow of the one before it.
        const y = Math.max(sun[1], 0.11), l = Math.hypot(sun[0], y, sun[2])
        gl.uniform3f(light.at('sun'), sun[0] / l, y / l, sun[2] / l)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        openTexture(gl, through)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      picture.begin(w, h)
      draws(w, h)
      march.use()
      bindTexture(gl, 1, hills)
      bindTexture(gl, 2, through)
      bindTexture(gl, 3, fleece, gl.TEXTURE_3D)
      march.int('hills', 1)
      march.int('through', 2)
      march.int('fleece', 3)
      gl.uniform1f(march.at('steps'), steps)
      gl.uniformMatrix3fv(march.at('rays'), false, rays)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
    dispose() {
      picture?.dispose()
      if (!made) return
      for (const t of [made.hills, made.through, made.fleece]) gl.deleteTexture(t)
      gl.deleteFramebuffer(made.frame)
      made.march.dispose()
      made.light.dispose()
      made = null
    },
  }
}
