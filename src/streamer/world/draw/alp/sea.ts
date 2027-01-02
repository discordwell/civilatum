// The sea of clouds round the alp. It is no picture on a floor: a landscape of cloud with a height at each point (`HILLS`), and how much cloud the sun has to come through to get to a point of it (`THROUGH`), both made once and laid side by
// side like tiles; it drifts as a whole, so the light in it stays right. In every picture one goes along each line of sight through it, at half the size (`MARCH`), and the sky lays that before its peaks (sky.ts).
import type { V3 } from '../../types'
import type { Part } from '../rims'
import { NEAR } from '../eye'
import { bindTexture, compiled, floats, FULL, openTexture, pass, target, whole, type GL } from '../gpu'
import { AIR } from '../light'
import { LIGHT } from '../shade'
import { ALP, SEA } from './block'

const WIDE = 1024, DEEP = 64
/** How far below its own top the four numbers of the light are taken. */
const BELOW = [0, 3, 8, 18] as const

const DICE = `
vec2 toss(vec2 p, vec2 many){ p=mod(p,many); vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
/** Soft hills that begin again after \`many\` of them. */
float soft_(vec2 p, vec2 many){
  vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=toss(i,many)*2.-1., b=toss(i+vec2(1.,0.),many)*2.-1., c=toss(i+vec2(0.,1.),many)*2.-1., d=toss(i+1.,many)*2.-1.;
  return mix(mix(dot(a,f),dot(b,f-vec2(1.,0.)),u.x),mix(dot(c,f-vec2(0.,1.)),dot(d,f-1.),u.x),u.y);
}
float soft_(vec2 p, float many){ return soft_(p,vec2(many)); }
/** Domes, one beside the other: 1 on top of each, 0 in the seams. */
float domes(vec2 p, float many){
  vec2 i=floor(p), f=p-i;
  float m=9., n=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), c=o+toss(i+o,vec2(many))*.9-f; float d=dot(c,c); if(d<m){ n=m; m=d; } else n=min(n,d); }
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
  float swell=.5+.62*soft_(p*vec2(5.,8.)+vec2(0.,3.),vec2(5.,8.))+.4*soft_(p*13.+.7,13.)+.12*soft_(p*29.,29.);
  swell=smoothstep(.0,1.,swell);
  float boils=smoothstep(.12,.7,swell+.4*soft_(p*9.+5.,9.));
  float a=domes(p*21.,21.), b=domes(p*47.+.31,47.), c=domes(p*103.+.7,103.), d=domes(p*223.+.2,223.);
  float h=swell*.46+boils*(.27*a+.17*b*(.45+.55*a)+.085*c*(.35+.65*b)+.03*d*(.4+.6*c))+(1.-boils)*.03*soft_(p*61.,61.);
  color=vec4(h,boils,0.,1.);
}`
const MARCHES = `
/** How high the cloud stands here: 0 to 1 of the tile, and the great slow heave under it all, metres. */
float heave(vec2 q){ return 9.*sin(q.x*.00131+1.3)*sin(q.y*.00107+.4)+5.*sin(q.x*.0031-q.y*.0024); }
/** Miles off it piles up into banks. \`at\`: the point as it lies round the alp. */
float banks(sampler2D hills, vec2 at, float lod){
  float r=length(at), much=smoothstep(1500.,6500.,r);
  if(much<=0.) return 0.;
  vec2 h=textureLod(hills,at/21000.+.37,lod).rg;
  return much*(340.*max(h.x-.16,0.)*(.35+h.x)+34.*(1.+sin(at.x*.00113+1.)*sin(at.y*.00137)));
}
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

export const MARCH = `
${AIR}
in vec2 uv;
uniform mat3 rays;
uniform sampler2D hills, through;
uniform highp sampler3D fleece;
uniform float steps;
uniform highp sampler2D last;  // how far off everything was in the picture before this one
uniform mat3 rays0;            // and how that was seen
uniform vec4 eye0;             // from where; the nearest there is, or 0: that picture says nothing about this one
uniform float slack;           // so many metres the eye has gone since
uniform vec4 glass;            // and in this part of it something lay like glass over what is behind it (rims.ts): one saw the clouds through that
out vec4 color;
${LIGHT}
${ALP}
${MARCHES}
/** The shades of all the other clouds wander over it out there, large ones; near the pasture there is only the one that goes over that too (block.ts, sunny_). */
float wander_(vec2 at){
  float much=alpWander.z*smoothstep(500.,1900.,length(at));
  return much<=0.?1.:1.-.7*much*smoothstep(.36,.5,textureLod(hills,(at*.001-alpWander.xy)/8.5+.21,3.5).r);
}
float ball(float c, float g){ return (1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5); }
/**
 * Whether something covered all of it in the picture before, here and round about: nobody will see the clouds behind it. Looked up where this direction was in that one, and as far round it as whatever stood there can have gone
 * aside since. Nine points a tenth of the picture apart had all hit a trunk, and between two of them, where one sees through the wood, hung a strip as pale as a cloud (2027-01-01).
 */
bool covered(vec3 d){
  if(eye0.w<=0.) return false;
  vec3 b=vec3(dot(d,rays0[0])/dot(rays0[0],rays0[0]),dot(d,rays0[1])/dot(rays0[1],rays0[1]),dot(d,rays0[2]));
  if(b.z<=0.) return false;
  vec2 was=b.xy/b.z*.5+.5, half_=vec2(length(rays0[0]),length(rays0[1]))*2.;
  float z0=1.-textureLod(last,clamp(was,0.,1.),0.).r;
  // (And a little more: a bird, a crown in the wind, he himself go by themselves.)
  vec2 aside=vec2(.012,.012*half_.x/half_.y)+min(slack*z0/eye0.w/half_,.1);
  for(int i=0;i<15;i++){
    vec2 q=was+vec2(float(i%5-2)*.5,i/5-1)*aside;
    // What was beyond the edge of that picture nobody knows: as he turned a pale strip had come in there with the sky.
    if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return false;
    if(all(greaterThan(q,glass.xy))&&all(lessThan(q,glass.zw))) return false;
    float z=1.-textureLod(last,q,0.).r;
    // The sky; or something whose foot stands in the clouds: it takes its colour from them (mist.ts).
    if(z<2e-6||eye0.y+(rays0*vec3(q*2.-1.,1.)).y*eye0.w/z<8.) return false;
  }
  return true;
}
/** How far over the far clouds a point is that lies t away: they are seen no finer than a dot of the picture is there. */
float overAll(vec3 p, float t){
  vec2 q=p.xz+alpDrift.xy;
  float y=p.y-(ALP_SEA.x-ALP_SEA.y)-heave(q);
  if(y>420.) return y-370.;
  y-=banks(hills,p.xz,max(log2(t*sizes.z*9./20.5),1.5));
  // Over the highest hill nobody has to ask how high this one is.
  return y>2.*ALP_SEA.y+5.?y-2.*ALP_SEA.y:y-textureLod(hills,q*ALP_SEA.z,max(log2(t*sizes.z*3./2.34),0.)).r*2.*ALP_SEA.y;
}
void main(){
  color=vec4(0.,0.,0.,1.);
  vec3 d=rays*vec3(uv*2.-1.,1.);
  d/=length(d);
  const float LOW=ALP_SEA.x-ALP_SEA.y, FAR_=26000.;
  float TOP=ALP_SEA.x+ALP_SEA.y+15.+(alpDrift.z>0.?17.:0.);
  float a=eye.y>TOP?(d.y<-1e-4?(TOP-eye.y)/d.y:d.y<.05?1500.:-1.):0.;
  if(a<0.||d.y>.06&&eye.y>TOP) return;
  if(covered(d)){ color=vec4(alpHollow.rgb+alpCrest.rgb*.2,0.); return; }
  float b=min(d.y<0.?min((LOW-9.-eye.y)/min(d.y,-1e-5),FAR_):d.y>1e-4?max((TOP-eye.y)/d.y,0.):FAR_,1500.);
  // Not the same start for all of them, or one saw the steps; and not too different, or one saw that.
  float dither=.55+.45*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  vec2 off=eye.xz+alpDrift.xy;
  vec3 sun=discNight.xyz;
  float c=dot(d,sun);
  // Light goes through a cloud and on in nearly the way it had: a wide lobe and a narrow one, and wider with every time it is thrown.
  float once=.62*ball(c,.72)+.3*ball(c,.2)+.12*ball(c,-.25), often=.75*ball(c,.32)+.3*ball(c,-.12), always=1.;
  vec3 sum=vec3(0.);
  float T=1., t=a, mean=0., got=0.;
  float slope=max(-d.y,0.)+.85;
  // Whoever is in it himself sees white all round: the light there comes from everywhere, a little more from above and from where the sun is.
  float in0=1.-smoothstep(-5.,3.,eye.y-LOW-heave(off)-textureLod(hills,off*ALP_SEA.z,1.5).r*2.*ALP_SEA.y);
  vec3 white=alpHollow.rgb*(1.05+.7*d.y)+alpCrest.rgb*(.24+.2*d.y+.34*pow(.5+.5*c,5.));
  float high_=smoothstep(.2,.55,sun.y)*(1.-discNight.w);
  float billow=.9;
  bool fresh=true; // it has just come into a cloud: how high that lies among the others is asked once
  float wide_=0., fold_=0., turned=1., cool_=1.;
  for(float i=0.;i<steps&&t<b;i++){
    vec3 p=vec3(off.x+d.x*t,eye.y+d.y*t,off.y+d.z*t);
    float least=1.1+t*.0085, lod=log2(max(t*sizes.z*1.5/2.34,least*.32));
    vec2 q=p.xz*ALP_SEA.z;
    vec2 hb=textureLod(hills,q,max(lod,0.)).rg;
    float top_=LOW+heave(p.xz)+hb.x*2.*ALP_SEA.y, over=p.y-top_, thin=1., ragged=0.;
    vec2 here=eye.xz+d.xz*t;
    float r=length(here), most=1e4;
    if(alpDrift.z>0.&&r>150.&&r<400.){
      float along, e=alpEdge(here,along), w=abs(e)<75.?alpWisp(e,along):0.;
      // Where one stands up at the edge it does so steeply, and nobody jumps over it.
      if(abs(e)<48.&&p.y<36.&&alpTongue(along)>.08) most=max(9.,t*.045)*max(76./steps,1.);
      if(w>.01){
        // It climbs the rock, and the higher it gets the less of it there is.
        float up=min(w*1.3,1.)*(70.-hb.x*2.*ALP_SEA.y-heave(p.xz));
        thin=1.-.9*clamp((p.y-top_)/14.,0.,1.);
        top_+=max(up,0.); over=p.y-top_; ragged=w;
      }
    }
    // Where it boils its edge is torn.
    float near_=1.-smoothstep(260.,1100.,t);
    if(near_>0.&&over<6.+12.*ragged&&T>.12){
      vec3 w=vec3(p.x,p.y*1.15,p.z);
      float f=textureLod(fleece,w/57.+vec3(0.,-time*.006,0.),max(lod-1.,0.)).r*.6+(t<420.?textureLod(fleece,w/17.+vec3(time*.004,-time*.013,0.),max(lod+.6,0.)).r*.4:.19);
      if(t<230.) f+=(textureLod(fleece,w/6.1+vec3(time*.01,-time*.02,0.),max(lod+1.6,0.)).r-.48)*.26*(1.-t/230.);
      over+=(.56-f)*(4.+9.*hb.y+34.*ragged)*near_;
    }
    // The longer the steps, the softer the edge: a crest that is now met and now missed had flickered.
    float soft=max(least-2.,0.)*.8;
    if(over>soft){
      fresh=true;
      t+=min(max((over-soft)/slope*.85,least),most)*(i==0.?dither:1.);
      if(t>b) break;
      continue;
    }
    // The deeper in, the longer its steps: nothing is as sharp there.
    float into=soft-over, by=least*(1.+.5*min(into,7.)*.3+.6*dither*step(i,1.));
    float dens=(.12*smoothstep(0.,4.6+2.2*soft,into)+.006)*thin;
    vec4 s=textureLod(through,q,max(lod,0.));
    // How much of it the sun has come through, down here.
    float away=top_-p.y, thick=away<3.?mix(s.x,s.y,clamp(away/3.,0.,1.)):away<8.?mix(s.y,s.z,(away-3.)/5.):mix(s.z,s.w,min((away-8.)/10.,1.4));
    thick=max(thick,into*.5)*.115;
    // And from the sky: all of it on the backs, little in the troughs.
    if(fresh){
      fresh=false;
      cool_=sunny_(vec3(here.x,p.y,here.y))*wander_(here);
      wide_=textureLod(hills,q,5.5+max(lod-4.,0.)).r*2.*ALP_SEA.y+LOW+heave(p.xz); fold_=textureLod(hills,q,3.+max(lod-2.,0.)).r*2.*ALP_SEA.y+LOW+heave(p.xz);
      // A high sun gets through everywhere on top. What gives them a form then is which way a slope looks.
      if(high_>0.){
        float e=7.+t*.012, l=log2(e*.5/2.34+1.);
        vec2 g=(vec2(textureLod(hills,q+vec2(e,0.)*ALP_SEA.z,l).r,textureLod(hills,q+vec2(0.,e)*ALP_SEA.z,l).r)-textureLod(hills,q,l).r)*2.*ALP_SEA.y/e;
        turned=mix(1.,.3+.85*smoothstep(-.1,1.,dot(normalize(vec3(-g.x*1.5,1.,-g.y*1.5)),sun)),high_);
      }
    }
    float open_=clamp(.55+(p.y-wide_)*.042,0.,1.)*clamp(.8+(p.y-fold_)*.075,.3,1.15);
    vec3 lit=alpCrest.rgb*(once*exp(-thick)+.55*often*exp(-thick*.32)+.3*always*exp(-thick*.1))*(.22+.14*min(open_*1.4,1.))*turned*cool_;
    vec3 dim=mix(alpDeep.rgb,alpHollow.rgb,open_*exp(-into*.05));
    float wool=1.;
    if(in0>0.){
      // Billows go by, thicker and thinner, so that the eye has something to hold on to.
      float f=textureLod(fleece,vec3(p.x,p.y*1.6,p.z)/230.+time*vec3(.003,-.004,.002),0.).r*.68+textureLod(fleece,vec3(p.x,p.y*1.4,p.z)/71.+time*vec3(.006,-.009,.003),0.).r*.32;
      f=smoothstep(.3,.68,f);
      wool=.32+1.*f; billow+=(wool-billow)*T*.16;
      dens=mix(dens,.004+.17*f*f,in0);
    }
    float gone=1.-exp(-dens*by);
    sum+=T*gone*mix(lit+dim,white*wool,in0*exp(-max(t-20.,0.)*.012));
    mean+=T*gone*t; got+=T*gone;
    T*=1.-gone;
    if(T<.015) break;
    t+=by;
    if(t>b) break;
  }
  // Far away nobody sees into it: from here on it is a landscape, and one looks for where it is met.
  if(T>.02&&d.y<.075){
    // Everybody from the same distance: what had made the near ones smooth would fray the edges here.
    t=max(min(t,b),60.);
    float before_=t;
    bool met=false;
    for(int i=0;i<72;i++){
      float over=overAll(eye+d*t,t);
      if(over<0.){
        met=true;
        // Between the last two looks, four times nearer.
        if(i>0) for(int k=0;k<4;k++){ float mid=.5*(before_+t); if(overAll(eye+d*mid,mid)<0.) t=mid; else before_=mid; }
        break;
      }
      before_=t;
      t+=max(over*.8,t*mix(.02,.055,smoothstep(2.,45.,over)));
      if(t>FAR_) break;
    }
    if(met){
      vec2 at_=eye.xz+d.xz*t;
      float e=max(t*.014,14.), l1=max(log2(e/2.34),0.), l2=max(log2(e*1.5/20.5),1.5);
      #define TOP_(o) (heave(at_+alpDrift.xy+(o))+textureLod(hills,(at_+alpDrift.xy+(o))*ALP_SEA.z,l1).r*2.*ALP_SEA.y+banks(hills,at_+(o),l2))
      float h0=TOP_(vec2(0.));
      vec3 n=normalize(vec3(h0-TOP_(vec2(e,0.)),e*.55,h0-TOP_(vec2(0.,e))));
      vec4 s=textureLod(through,(at_+alpDrift.xy)*ALP_SEA.z,l1);
      float wrap=smoothstep(-.45,.75,dot(n,sun)), rim=pow(clamp(1.+dot(n,d),0.,1.),3.);
      vec3 lit=alpCrest.rgb*.36*(wrap*(1.15*once*.5+.8*often+.3)*mix(1.,exp(-s.y*.035),.7)+rim*once*.55)*sunny_(vec3(at_.x,0.,at_.y))*wander_(at_);
      vec3 far_=lit+mix(alpDeep.rgb,alpHollow.rgb,.45+.55*n.y);
      sum+=T*far_; mean+=T*t; got+=T; T=0.;
    }else if(d.y>=0.){ /* Over all of it: the sky. */ }
    else{
      // So far off that nobody finds a hill in it: the light of all of them together.
      mean+=T*FAR_; got+=T; sum+=T*(alpCrest.rgb*.3*(.8*often+.3+.35*once)+alpHollow.rgb*.75); T=0.;
    }
  }
  // Nobody looks out of a cloud.
  if(in0>0.){ float shut=T*in0*.98; sum+=shut*white*billow; mean+=shut*60.; got+=shut; T-=shut; }
  if(d.y<0.&&T>.0){
    // Below all of it is more of it.
    sum+=T*mix(mix(alpDeep.rgb,alpHollow.rgb,.35),white,in0); mean+=T*min(b,FAR_); got+=T; T=0.;
  }
  if(got>0.){
    float r=mean/got;
    // Far off it lies in the light of the air.
    float lost=1.-exp(-max(r-200.,0.)*.000085*(.4+alpPeakSky.w));
    float s_=max(c,0.);
    sum=mix(sum,alpSky(vec3(d.x,.012,d.z))*mix(vec3(.7,.79,1.03),vec3(1.),s_*s_*s_*s_)*got,lost);
    sum=mix(sum,alpFoot(d)*got,smoothstep(2600.,15000.,r)*.95);
  }
  color=vec4(sum,T);
}`

/** The picture before this one: how far off everything was in it, how it was seen and from where, and how many metres the eye has gone since. */
export interface Before { depth: WebGLTexture | null; rays: readonly number[]; eye: V3; slack: number; glass: Part | null }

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
  /** How much of that light comes through the clouds to each point of them: as long as it stands there, once. */
  function shine(sun: V3): void {
    const { hills, through, light, frame } = made!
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
  return {
    picture: () => picture?.color ?? null,
    /** A block of wool, for whoever else has clouds to make. */
    fleece: () => made?.fleece ?? null,
    *load(): Generator<unknown, void, void> {
      if (made || !rich) return
      const frame = gl.createFramebuffer(), many = Math.log2(WIDE) + 1, hills = sheet(gl.RG16F, many), through = sheet(gl.RGBA16F, many), fleece = gl.createTexture()!
      const first = pass(gl, FULL, HILLS), wool = pass(gl, FULL, WOOL), march = pass(gl, FULL, MARCH, ['AS_ALP 1']), light = pass(gl, FULL, THROUGH)
      openTexture(gl, fleece, gl.TEXTURE_3D)
      gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RG8, DEEP, DEEP, DEEP)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]] as const) gl.texParameteri(gl.TEXTURE_3D, k, v)
      yield* compiled(gl)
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
      // (Once now, with any light, so that the first picture with a sky has one thing less to make ready.)
      yield
      shine([0, 1, 0])
    },
    /** The clouds as this eye sees them, at half the size. `sun`: where the light comes from that one sees; `before`: the picture before this, if it says anything about this one. False where there are none. */
    look(rays: readonly number[], sun: V3, w: number, h: number, steps = 72, before?: Before): boolean {
      if (!made || !picture) return false
      const { hills, through, fleece, march } = made, key = sun.map((v) => v.toFixed(2)).join()
      if (key !== lit) {
        lit = key
        shine(sun)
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
      march.int('last', 4)
      gl.uniform1f(march.at('steps'), steps)
      if (before) {
        bindTexture(gl, 4, before.depth)
        gl.uniformMatrix3fv(march.at('rays0'), false, before.rays)
        gl.uniform4f(march.at('eye0'), ...before.eye, NEAR)
        gl.uniform1f(march.at('slack'), before.slack)
        gl.uniform4f(march.at('glass'), ...(before.glass ?? [0, 0, 0, 0] as const))
      } else {
        // (Nobody reads it then. But something has to lie there, and in a slot of its own, or whoever looks for two pictures in one finds them: gpu.ts, `shared`.)
        bindTexture(gl, 4, hills)
        gl.uniform4f(march.at('eye0'), 0, 0, 0, 0)
      }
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
