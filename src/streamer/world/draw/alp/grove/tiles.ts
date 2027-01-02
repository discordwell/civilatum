// Six tiles that the wood is covered with, drawn once by the graphics card while the page loads: the scales of a spruce, the plates they sit on, the needles of an anthill and of a bough, moss, wood that somebody has cut along its grain, and the needles on the floor. Of each
// point: which way it looks (xy), how high it lies, and a number that is the same for all of one scale, one needle, one star of moss.
import { compiled, FULL, inTurn, openTexture, pass, whole, type GL } from '../../gpu'

export const TILE = { bark: 0, needles: 1, moss: 2, grain: 3, litter: 4, plates: 5 } as const
/** Metres on a side of each. */
export const METRES = { bark: 32 / 20, needles: 3.2, moss: 2, grain: 4, litter: 1.6, plates: 16 } as const
/** In the tile of the plates: so many metres to its crack is as far as is written down there. */
export const TO_CRACK = 0.24
const SIDE = 512

const DRAWS = `
in vec2 uv;
uniform int which;
out vec4 color;
vec4 toss(vec2 p, vec2 many){ p=mod(p,many); vec4 a=fract(vec4(p.xyx,p.x+p.y*7.)*vec4(.1031,.1030,.0973,.1099)); a+=dot(a,a.wzxy+33.33); return fract((a.xxyz+a.yzzw)*a.zywx); }
float soft_(vec2 p, vec2 many){
  vec2 i=floor(p), f=p-i, u=f*f*(3.-2.*f);
  return mix(mix(toss(i,many).x,toss(i+vec2(1.,0.),many).x,u.x),mix(toss(i+vec2(0.,1.),many).x,toss(i+1.,many).x,u.x),u.y);
}
float rough_(vec2 p, vec2 many){ return soft_(p,many)*.5+soft_(p*2.,many*2.)*.27+soft_(p*4.,many*4.)*.15+soft_(p*8.,many*8.)*.08; }
/** One layer of scales: how high, and whose. They sit loosely, one side of each stands off. */
vec2 scales(vec2 p, vec2 many, float seed, float gap){
  vec2 q=p*many+(vec2(rough_(p*many*.5+seed,many*.5*vec2(1.)),rough_(p*many*.5+seed+3.7,many*.5*vec2(1.)))-.5)*.9, i=floor(q), f=q-i;
  float a=9., b=9.; vec4 own=vec4(0.); vec2 to=vec2(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y);
    vec4 r=toss(i+g+seed*17.,many);
    vec2 d=g+.5+(r.xy-.5)*.78-f;
    float l=length(d*vec2(1.,.82));
    if(l<a){ b=a; a=l; own=r; to=d; }else if(l<b) b=l;
  }
  float in_=smoothstep(gap*.4,gap*1.6,b-a), lift=.5+.5*dot(-to,normalize(vec2(own.z-.5,-.85)));
  return vec2(in_*(.35+.42*own.w+.3*lift*lift)-(1.-in_)*.06,own.z);
}
vec2 barkAt(vec2 p){
  vec2 a=scales(p,vec2(9.,6.),1.,.09), b=scales(p,vec2(14.,9.),2.,.06), c=scales(p,vec2(6.,4.),3.,.07);
  // Here the old ones hold, there they have come off and the younger ones show.
  float where_=rough_(p*vec2(5.,4.),vec2(5.,4.));
  // (The younger ones lie close: with dark between them they had been the shells of so many tortoises.)
  vec2 h=vec2(b.x*.42+.2,b.y);
  if(where_>.42&&a.x*.62+.2>h.x) h=vec2(a.x*.62+.2,a.y);
  if(where_>.56&&c.x*.66+.3>h.x) h=vec2(c.x*.66+.3,c.y);
  h.x+=(rough_(p*vec2(30.,24.),vec2(30.,24.))-.5)*.16;
  return h;
}
/**
 * The plates an old trunk has grown out of: \`x\` how high, \`y\` whose, \`z\` how far to its crack. Each is two to three times as long as wide, as high as his wheel or half as high, none as the next; the cracks along the trunk are deep and wander, those across it thin, and now and then one just ends: then two plates are one. Half a trunk's round fits on the tile, so nobody sees the same one twice.
 */
vec3 platesAt(vec2 p){
  const vec2 MANY=vec2(23.,9.), SIZE=vec2(${METRES.plates}.)/MANY;
  // Nothing runs straight up it.
  p+=vec2(rough_(p*vec2(5.,7.),vec2(5.,7.))-.5,rough_(p*vec2(6.,4.)+3.1,vec2(6.,4.))-.5)*vec2(.085,.06)+vec2(rough_(p*vec2(28.,18.)+1.7,vec2(28.,18.))-.5,rough_(p*vec2(28.,18.)+5.3,vec2(28.,18.))-.5)*vec2(.018,.022);
  vec2 q=p*MANY, i=floor(q), f=q-i, mine=vec2(0.), at=vec2(0.);
  float d=99.;
  vec4 own=vec4(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y);
    vec4 r=toss(i+g+53.,MANY);
    vec2 o=(g+.5+(r.xy-.5)*vec2(.62,.95)-f)*SIZE;
    float l=dot(o*vec2(1.,.42),o*vec2(1.,.42));
    if(l<d){ d=l; mine=o; at=g; own=r; }
  }
  float edge=9.;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){
    vec2 g=at+vec2(x,y);
    vec4 r=toss(i+g+53.,MANY);
    vec2 o=(g+.5+(r.xy-.5)*vec2(.62,.95)-f)*SIZE, to=(o-mine)*vec2(1.,.42);
    float l=length(to);
    if(l<1e-3) continue;
    float e=dot(.5*(mine+o)*vec2(1.,.42),to/l), across=abs(to.y)/l;
    // A crack is as wide as the two of it say; one that runs across is half as wide, and two in five of those are shut.
    float pair=fract((own.z+r.z)*7.31+(own.w+r.w)*3.17);
    edge=min(edge,e*(1.+1.8*smoothstep(.3,.75,across))+(.8*pair*pair-.1)*.16+step(.6,pair)*smoothstep(.4,.75,across)*.5);
  }
  float in_=clamp(edge/${TO_CRACK.toFixed(2)},0.,1.);
  // It is round at its edges, leans a little to one side, and lies in layers.
  vec2 c=mine/SIZE;
  float lean=dot(c,own.zw-.5)*.26, layers=rough_(p*vec2(64.,22.),vec2(64.,22.));
  return vec3((1.-(1.-in_)*(1.-in_))*(.7+.14*own.w+lean)+.14*(layers-.5),own.z,in_);
}
void main(){
  vec2 p=uv;
  float e=1./${SIDE}.;
  if(which==0){
    vec2 h=barkAt(p);
    vec2 d=vec2(barkAt(p+vec2(e,0.)).x-h.x,barkAt(p+vec2(0.,e)).x-h.x)*3.4;
    color=vec4(.5-.5*d/sqrt(1.+dot(d,d)),clamp(h.x,0.,1.),h.y);
  }else if(which==1){
    // Needles, layer over layer; each is a rod.
    vec4 best=vec4(.5,.5,0.,.5);
    for(int l=0;l<7;l++){
      vec2 many=vec2(l<3?13.:11.), q=p*many+vec2(float(l)*.37,float(l)*.61), i=floor(q);
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 g=vec2(x,y);
        vec4 r=toss(i+g+float(l)*31.,many), s=toss(i+g+float(l)*31.+7.,many);
        if(s.z<.14) continue;
        float a=r.z*6.2832, bend=(r.w-.5)*.5, long_=.52+.3*s.x;
        vec2 to=vec2(cos(a),sin(a)), o=q-i-g-.5-(r.xy-.5);
        float t=dot(o,to), side=dot(o,vec2(-to.y,to.x))-bend*t*t;
        float wide=.044*(1.-.75*smoothstep(long_*.55,long_,abs(t)));
        float u=side/wide;
        if(abs(u)<1.&&abs(t)<long_){
          float round_=sqrt(1.-u*u);
          best=vec4(.5+.5*u*vec2(-to.y,to.x)*.92,(float(l)+.35+.6*round_)/7.6,s.y);
        }
      }
    }
    color=best;
  }else if(which==2){
    // Stems of moss from above, as close as a pelt: each a handful of narrow leaves round a tip that stands highest, no two as long, and between them one looks down into the dark. (Seven broad points each had been a wallpaper of stars: 2027-01-01.)
    vec4 best=vec4(.5,.5,0.,.5);
    for(int l=0;l<5;l++){
      vec2 many=vec2(15.+float(l)*3.), q=p*many+vec2(float(l)*.43,float(l)*.29), i=floor(q);
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 g=vec2(x,y);
        vec4 r=toss(i+g+float(l)*23.,many);
        vec2 o=q-i-g-.5-(r.xy-.5)*.95;
        float rays=8.+floor(r.w*4.), d=length(o), a=atan(o.y,o.x)/6.2832*rays+r.z*9., k=mod(floor(a),rays), long_=(.58+.3*r.w)*(.66+.34*fract(sin(k*12.9898+r.z*78.2)*437.5)), t=d/long_;
        if(t>1.) continue;
        float across=(fract(a)-.5)/rays*6.2832*d, wide=.07*sqrt(1.-t)+.012, u=across/wide;
        if(abs(u)>1.&&d>.1) continue;
        u=clamp(u,-1.,1.);
        float h=(float(l)*.72+1.75*(.3+.7*(1.-t))*(1.-.6*u*u)+.45*r.w)/5.;
        if(h>best.z){
          vec2 out_=o/max(d,.04);
          best=vec4(.5+.5*(out_*.5*smoothstep(.03,.2,d)+vec2(-out_.y,out_.x)*u*.6),min(h,1.),r.z);
        }
      }
    }
    color=best;
  }else if(which==4){
    // What a tree has let fall on the ground (an art director, 2027-01-02: "needles like noodles, each as thick as his fingers, one arc, one colour"): a quarter of a metre long and as thin as a whisker, straight, blunt at the foot where two of them hang together, and sharp at the tip.
    // Nine layers; each of the upper ones has fewer than the one below, so whoever takes away the lower ones (ground.ts) has single whole needles left and no scraps.
    const float LEFT[9]=float[9](.95,.95,.95,.95,.9,.78,.6,.42,.26);
    vec4 best=vec4(.5,.5,0.,.5);
    for(int l=0;l<9;l++){
      vec2 many=vec2(l<5?8.:7.), q=p*many+vec2(float(l)*.37,float(l)*.61), i=floor(q);
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 g=vec2(x,y);
        vec4 r=toss(i+g+float(l)*31.,many), s=toss(i+g+float(l)*31.+7.,many);
        if(s.z>LEFT[l]) continue;
        // (One in three is broken, and all that is left of some is a crumb: of whole ones alone it was chopped straw.)
        bool bit_=fract(s.y*7.7+s.w*3.1)<(l>5?.55:.3);
        float long_=(.82+.8*s.x)*(bit_?.2+.35*s.w:1.)*many.x/8., a=r.z*6.2832, open_=.04+.12*r.w*r.w;
        for(int k=0;k<2;k++){
          if(k==1&&(bit_||s.w<.36)) break;
          float b=a+(k==0?-open_:open_), own=long_*(k==0?1.:.84+.2*s.w);
          vec2 to=vec2(cos(b),sin(b)), o=q-i-g-.5-(r.xy-.5)+.5*long_*vec2(cos(a),sin(a));
          float t=dot(o,to), side=dot(o,vec2(-to.y,to.x))-(s.x-.5)*.14*t*(own-t);
          if(t<0.||t>own) continue;
          float u=side/(.032*many.x/8.*(1.-.72*smoothstep(.62*own,own,t)));
          if(abs(u)<1.) best=vec4(.5+.5*u*vec2(-to.y,to.x)*.92,(float(l)+.3+.6*sqrt(1.-u*u)-.25*float(k))/9.,fract(s.y+.17*float(k)));
        }
      }
    }
    color=best;
  }else if(which==5){
    vec3 h=platesAt(p);
    // (Out of its cracks a plate stands a hand's breadth: 0.11 m.)
    vec2 d=vec2(platesAt(p+vec2(e,0.)).x-h.x,platesAt(p+vec2(0.,e)).x-h.x)*${((0.11 * SIDE) / METRES.plates).toFixed(3)};
    color=vec4(.5-.5*d/sqrt(1.+dot(d,d)),h.z,h.y);
  }else{
    // Long fibres, a little wavy, and here and there one stands out.
    vec2 q=vec2(p.x+.012*sin(p.y*6.2832*2.)+.02*(rough_(p*vec2(6.,3.),vec2(6.,3.))-.5),p.y);
    float a=soft_(q*vec2(60.,3.),vec2(60.,3.))*.5+soft_(q*vec2(150.,7.),vec2(150.,7.))*.35+soft_(q*vec2(12.,2.),vec2(12.,2.))*.35;
    vec2 q2=q+vec2(e,0.);
    float b=soft_(q2*vec2(60.,3.),vec2(60.,3.))*.5+soft_(q2*vec2(150.,7.),vec2(150.,7.))*.35+soft_(q2*vec2(12.,2.),vec2(12.,2.))*.35;
    float d=(b-a)*2.2;
    color=vec4(.5-.5*d/sqrt(1.+d*d),.5,clamp(a,0.,1.),soft_(q*vec2(9.,1.),vec2(9.,1.)));
  }
}`

export function tiles(gl: GL): { picture(): WebGLTexture | null; load(): Generator<unknown, void, void>; dispose(): void } {
  let made: WebGLTexture | null = null
  const many = Object.keys(TILE).length, t = gl.TEXTURE_2D_ARRAY
  return {
    picture: () => made,
    *load() {
      if (made) return
      const tex = gl.createTexture()!, frame = gl.createFramebuffer(), p = pass(gl, FULL, DRAWS)
      openTexture(gl, tex, t)
      gl.texStorage3D(t, Math.log2(SIDE) + 1, gl.RGBA8, SIDE, SIDE, many)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]] as const) gl.texParameteri(t, k, v)
      // Bark is looked at along itself.
      const odd = gl.getExtension('EXT_texture_filter_anisotropic')
      if (odd) gl.texParameterf(t, odd.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      yield* compiled(gl)
      yield* inTurn(gl)
      for (let i = 0; i < many; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
        gl.viewport(0, 0, SIDE, SIDE)
        gl.disable(gl.DEPTH_TEST)
        gl.disable(gl.BLEND)
        whole(gl)
        p.use()
        p.int('which', i)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        yield
      }
      openTexture(gl, tex, t)
      gl.generateMipmap(t)
      gl.deleteFramebuffer(frame)
      p.dispose()
      made = tex
    },
    dispose() { gl.deleteTexture(made); made = null },
  }
}
