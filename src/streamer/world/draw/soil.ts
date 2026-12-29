// The land: a grid drawn many times over, fine near by and coarse far off, and its paint. What lies on it (grass, road,
// sand) is known at the points of the grid only, so where two meet the edge is worked out for each pixel: a drawn line.
import { hex, type RGB } from '../../deadwatch/ending/mesh'
import { STUFF, type Floor } from '../types'
import { AIR, MOST_PLACES } from './light'
import { HATCH, TILES } from './marks'
import { CARDBOARD, COMMON } from './surface'

/** Floors by their number in Land.floor, in the order of the type. */
export const FLOORS: readonly Floor[] = ['plate', 'grass', 'dirt', 'sand', 'mud', 'road', 'stone', 'wood', 'metal', 'card', 'paper', 'cloth',
  'rubber', 'ice', 'glass', 'wet', 'cloud']
/** What each is drawn with, and its colour when nobody gives it one. */
export const SOIL: Readonly<Record<Floor, readonly [stuff: number, tint: RGB]>> = {
  plate: [STUFF.studs, hex(0xaeb9c6)], grass: [STUFF.grass, hex(0x86cf4b)], dirt: [STUFF.dirt, hex(0xd9a066)], sand: [STUFF.sand, hex(0xf7dc9a)],
  mud: [STUFF.dirt, hex(0x8a5a44)], road: [STUFF.road, hex(0x6f7391)], stone: [STUFF.stone, hex(0xb9b4bd)], wood: [STUFF.wood, hex(0xe0954f)],
  metal: [STUFF.metal, hex(0x9ab0c9)], card: [STUFF.card, hex(0xd0a271)], paper: [STUFF.paper, hex(0xf7f1e3)], cloth: [STUFF.cloth, hex(0xe8697a)],
  rubber: [STUFF.road, hex(0x3f4260)], ice: [STUFF.glass, hex(0xc5ecfa)], glass: [STUFF.glass, hex(0xbfe6ee)],
  wet: [STUFF.sand, hex(0xd9b877)], cloud: [STUFF.matt, hex(0xffffff)],
}

export const LAND_VERTEX = `
${AIR}
layout(location=0) in vec2 at;
layout(location=4) in vec4 node; // its first point, how many points a step is, and how far off it has turned into the next coarser one
uniform mat4 vp;
uniform highp sampler2D heights;
out vec3 P;
float high(vec2 g){
  vec2 i=floor(g), f=g-i;
  ivec2 a=ivec2(i), m=ivec2(int(lay.z)-1), b=min(a+1,m);
  a=min(a,m);
  float p=texelFetch(heights,a,0).r, q=texelFetch(heights,ivec2(b.x,a.y),0).r, r=texelFetch(heights,ivec2(a.x,b.y),0).r, s=texelFetch(heights,b,0).r;
  return mix(mix(p,q,f.x),mix(r,s,f.x),f.y);
}
void main(){
  vec2 g=min(node.xy+at*node.z,vec2(lay.z-1.));
  float far=length(g*lay.y-lay.x-eye.xz);
  g-=fract(at*.5)*2.*node.z*smoothstep(.72,1.,far/node.w);
  g=min(g,vec2(lay.z-1.));
  P=vec3(g.x*lay.y-lay.x,high(g),g.y*lay.y-lay.x);
  gl_Position=vp*vec4(P,1.);
}`

export const LAND_FRAGMENT = `
${AIR}
in vec3 P;
uniform sampler2D bed;    // the slope towards x and z, the height, how hollow it is
uniform sampler2D floors; // which floor, whether another is near, whose place
uniform sampler2D tints;
const float STUFFS[${FLOORS.length}]=float[${FLOORS.length}](${FLOORS.map((f) => `${SOIL[f][0]}.`).join()});
out vec4 color;
${COMMON}
${CARDBOARD}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec2 g=(P.xz+lay.x)/lay.y;
  vec4 b=texture(bed,(g+.5)/lay.z);
  vec3 n=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  vec3 big=blots(P.xz/71.), mid=blots(P.xz/17.);
  float px=sizes.z*far/max(abs(way.y)*.6+.4,.2); // about how wide a pixel is here
  // Nothing grows along a ruler.
  vec2 bent=g+(mid.gb-.5)*.36;
  ivec2 m=ivec2(int(lay.z)-1), o=clamp(ivec2(floor(bent+.5)),ivec2(0),m);
  vec4 f=texelFetch(floors,o,0);
  float id=floor(f.r*255.+.5), other=id, edge=9.;
  vec3 c=texture(tints,(g+.5)/lay.z).rgb;
  if(f.g>.5){
    vec2 u=bent-vec2(o);
    vec2 w[3]=vec2[3](.5*(.5-u)*(.5-u),.75-u*u,.5*(.5+u)*(.5+u));
    float a1=-1.,a2=-1.,w1=0.,w2=0.;
    vec3 c1=vec3(0.),c2=vec3(0.);
    for(int j=0;j<3;j++) for(int i=0;i<3;i++){
      ivec2 q=clamp(o+ivec2(i-1,j-1),ivec2(0),m);
      float k=floor(texelFetch(floors,q,0).r*255.+.5), v=w[i].x*w[j].y;
      vec3 t=texelFetch(tints,q,0).rgb;
      if(k==a1||a1<0.){a1=k;w1+=v;c1+=t*v;}
      else if(k==a2||a2<0.){a2=k;w2+=v;c2+=t*v;}
    }
    // Grass hangs over the edge of whatever it borders on.
    float blades=a1==1.||a2==1.?(blots(P.xz/2.3).b-.5)*.34:0.;
    float gap=w1-w2+(a1==1.?blades:-blades);
    bool one=gap>0.;
    id=one?a1:a2;
    other=one?a2:a1;
    c=one?c1/max(w1,.001):c2/max(w2,.001);
    edge=a2<0.?9.:abs(gap)*lay.y/1.5;
  }
  bool wild=id<4.5&&id>.5;
  vec4 D=vec4(0.,0.,0.,1.);
  int whose=int(f.b*255.+.5);
  if(whose<${MOST_PLACES}) D=spots[whose];
  float ahead=finished(P,D);
#if AS_GREY
  ahead=-99.;
#endif
  bool raw=ahead<0.;
  float K=STUFFS[int(min(id,${FLOORS.length - 1}.))];
  float gloss=0.;
  if(raw){
    c=plan(P,vec3(0.,1.,0.),dot(c,GREY3)-.6);
  }else{
#if AS_CARD
    // The floor of a hobby room; what is a road or a field is a sheet of cardboard on it.
    if(id==1.) {
      vec3 felt=texture(marks,vec3((P.xz+P.zx*vec2(.3,-.3))/9.,${HATCH}.)).rgb;
      vec3 floor_=vec3(.735,.735,.74)*(.96+.08*mid.g);
      floor_=mix(floor_,floor_*.88,gridline(P.xz/4.,.006));
      float pen=smoothstep(.2,.6,felt.r)*smoothstep(.42,.6,big.r+.25*(mid.r-.5));
      c=mix(floor_,floor_*mix(vec3(1.),c*1.25,.8),pen);
    } else c=cardboard(c,P.xz*.7,0.);
#elif AS_OLD
    if(id==1.) c*=big.r>.5?1.06:.9;
#else
    int i=int(K)-20;
    vec4 T=TILE[i];
    vec3 t=texture(marks,vec3(P.xz/T.y,T.x)).rgb;
    // The same strokes once more and larger, so that further off one still sees a brush.
    vec3 u=texture(marks,vec3(P.zx/(T.y*3.7)+.31,T.x)).rgb;
    if(id==0.||id==7.) u*=0.;
    t=max(t*(1.-smoothstep(30.,80.,far)),u*.75*smoothstep(9.,40.,far));
    float tone=smoothstep(.47,.535,big.r+.16*(mid.r-.5));
#if AS_TOY
    // Mown in stripes.
    if(id==1.) { tone=smoothstep(-.06,.06,sin((P.x+P.z*.35)*.55)); t*=.25; }
    else t*=.4;
#endif
    if(wild) c*=mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone);
    else c*=mix(.955,1.03,tone);
    c*=1.-T.z*t.r*vec3(.42,.46,.36);
    c=mix(c,vec3(1.,.97,.78),T.w*t.g*.42);
    c=mix(c,c*vec3(.38,.3,.4),LINES[i]*t.b);
#endif
    // Too steep for anything to hold on: the bare rock, in layers.
    if(wild){
      float steep=smoothstep(.79,.7,n.y+.12*(mid.b-.5));
      if(steep>0.){
        vec3 s=texture(marks,vec3((P.x-P.z)/7.,P.y/5.,${TILES[STUFF.stone]![0]}.)).rgb;
        float bed_=blots(vec2(P.y*.071,(P.x+P.z)*.004)).b;
        vec3 rock=mix(vec3(.8,.62,.5),vec3(.93,.79,.62),smoothstep(.46,.54,bed_));
        rock=mix(rock,c,.18)*(1.-.24*s.r)+vec3(.1,.09,.07)*s.g;
        c=mix(c,rock,steep);
      }
    }
    if(id==13.||id==14.) gloss=1.;
    // A pen went round it.
    float wide=max(.075+.05*(mid.r-.5),px*.55);
    float line=(1.-smoothstep(wide,wide+max(px,.035),edge))*(1.-smoothstep(45.,150.,far));
    c=mix(c,c*vec3(.44,.33,.44),line*.8);
    // And what is lower lies in the shade of what it cuts through.
    if(id!=1.&&other==1.) c*=1.-.16*(1.-smoothstep(.1,.75,edge));
  }
  c*=1.-.2*clamp(b.a*.6,-.35,1.);
#if AS_STORM
  gloss=max(gloss,id==5.?.8:.35);
#endif
  float sun=sunbeam(P,n);
  vec3 lit=painted(c,n,sun);
  float d=length(P.xz-foot.xz)/lay.w, down=foot.y-P.y;
  float under=smoothstep(-.5,.04,down)*(1.-smoothstep(.45,1.4,down))*foot.w;
  lit*=1.-(.26*exp(-1.6*d*d)+.34*exp(-9.*d*d))*under;
  if(gloss>0.){
    // Wet: it holds the sky, broken up.
    float slip=pow(max(1.-max(-way.y,0.),0.),3.);
    float pool=smoothstep(.44,.6,mid.r*.6+big.g*.4);
    lit=mix(lit,mix(low,top,.25)*.95,gloss*slip*(.25+.6*pool));
  }
  if(ahead>0. && ahead<2.6) lit=mix(lit,mix(vec3(1.,.93,.55),vec3(1.),smoothstep(.0,.5,ahead)),(1.-smoothstep(.2,2.6,ahead))*.85);
  if(ahead>-1.3 && ahead<0.) lit*=.8;
  lit=hazy(lit,far,way,P.y);
  color=vec4(lit,.5*(raw?.62:.8));
}`
