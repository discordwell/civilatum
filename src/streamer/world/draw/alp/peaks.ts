// The mountains all round the alp. They are so far away that nothing of them moves as he rides, so they are worked out once, while the page loads, into a picture that goes all the way round: for each of its points which way
// the slope looks, what it is made of (wood, meadow, rock, snow), how far off it is, and which of four suns gets there. What light that makes is counted anew in every picture (`peaked`), so every hour has its own.
//
// How: first a map of their heights as somebody sees it who turns round in the middle (`POLAR`: each column one direction, each row one distance), then for each point of that the steepest angle up to there (`STEEPEST`), in which
// one finds with ten looks what a line of sight meets (`ROUND`), and from there once more towards each sun (`LIT`). Lengths are kilometres here and heights are over the clouds.
import { SUNS, towards } from '../../alp/hours'
import { bindTexture, compiled, floats, FULL, openTexture, pass, whole, type GL, type Pass } from '../gpu'
import { BLOTS } from '../marks'

/** Points of the picture to half a turn, and from its foot to its top; and of the map of heights, from near to far. */
/** So many copies of the picture, each half as fine as the one before: what is fog asks the last one how far off everything is there. */
const COPIES = 5
const FINE = { wide: 4096, high: 640, deep: 1024 }, COARSE = { wide: 2048, high: 320, deep: 512 }
const NEAR = 0.42, FAR = 72, FOOT = -0.02
const RAD = Math.PI / 180
// The grazing light chosen for the rock faces would leave the whole floor of the valleys in shadow.
const LOW_SUNS = [towards(40, 21), towards(150, 26), towards(188, 14), towards(73, 33)]

/** A ridge from one point to another: where each lies (degrees from the east over the south, kilometres) and how high one sees it (degrees); how steep it falls away from there; and how ragged it is. */
type Ridge = readonly [a: number, ra: number, ea: number, b: number, rb: number, eb: number, steep: number, ragged: number]
const RIDGES: readonly Ridge[] = [
  // The one everybody would draw: four edges that lean together, and a shoulder to each side.
  [80, 10, 18, 80.6, 9.6, 15.2, 2.5, 0.42], [80, 10, 18, 76.2, 10.3, 11, 2.3, 0.45], [80, 10, 18, 84.8, 10.5, 12, 2.3, 0.45], [80.6, 9.6, 15.2, 83, 8, 6.4, 1.9, 0.4], [80, 10, 18, 79, 11.8, 11, 2, 0.3],
  [76.2, 10.3, 11, 71, 11.5, 8.4, 1.6, 0.8], [71, 11.5, 8.4, 66.5, 12.5, 9.8, 1.9, 0.6], [66.5, 12.5, 9.8, 61, 14, 5.4, 1.5, 0.8], [84.8, 10.5, 12, 90, 11.4, 9.2, 1.6, 0.7], [90, 11.4, 9.2, 95, 12, 11.2, 1.8, 0.7], [95, 12, 11.2, 103, 13, 6.2, 1.4, 0.7],
  // Before the sun: low, far, one behind the other, and a gap where it comes up.
  [8, 26, 4.4, 17, 28, 5.6, 1.1, 0.7], [17, 28, 5.6, 27, 30, 3.4, 1, 0.7], [27, 30, 3.4, 36, 33, 1.7, 0.8, 0.6], [44, 33, 1.8, 52, 30, 3.6, 0.9, 0.6], [52, 30, 3.6, 60, 27, 2.4, 0.9, 0.6],
  [20, 17, 2.3, 31, 18, 1.3, 0.7, 0.5], [47, 19, 1.4, 59, 17, 2.5, 0.7, 0.5],
  // Hills with woods on them that stand out of the clouds like islands.
  [2, 4.6, 5.2, 9, 5.4, 3.2, 0.7, 0.4], [9, 5.4, 3.2, 16, 6.4, 1, 0.5, 0.4], [49, 6.6, 1, 60, 6, 3.3, 0.5, 0.6], [60, 6, 3.3, 72, 6.4, 2.3, 0.5, 0.6], [72, 6.4, 2.3, 85, 6.8, 4, 0.55, 0.6], [85, 6.8, 4, 96, 7, 1.6, 0.5, 0.6], [65, 4.4, 0.6, 73, 4.1, 2.1, 0.4, 0.5], [73, 4.1, 2.1, 82, 4.6, 0.5, 0.4, 0.5], [100, 5.4, 1.1, 110, 5, 3.9, 0.55, 0.4], [110, 5, 3.7, 119, 5.8, 1.4, 0.55, 0.4],
  // The great white one in the south-west, with ice down to the clouds.
  [120, 17, 6.4, 131, 16, 10.2, 0.95, 0.16], [131, 16, 10.2, 145, 15.5, 13.1, 0.95, 0.1], [145, 15.5, 13.1, 159, 16, 10.6, 0.95, 0.14], [159, 16, 10.6, 169, 17, 6.6, 1, 0.5], [145, 15.5, 13.1, 141, 12.4, 5.5, 0.9, 0.3], [159, 16, 10.6, 156, 12.6, 4, 0.9, 0.35],
  [169, 17, 6.6, 178, 19, 8.2, 1.2, 0.7], [178, 19, 8.2, 187, 20, 5.8, 1.1, 0.7], [187, 20, 5.8, 196, 20, 9.4, 1.3, 0.6], [196, 20, 9.4, 206, 19, 5.6, 1.2, 0.7], [206, 19, 5.6, 214, 17, 7.4, 1.2, 0.7], [214, 17, 7.4, 224, 15, 5, 1.1, 0.6],
  // The mountain the alp lies on.
  [221, 5.6, 13.5, 232, 5.2, 24, 1.5, 0.6], [232, 5.2, 24, 246, 5.2, 29, 1.7, 0.7], [246, 5.2, 29, 262, 5.4, 38.5, 1.9, 0.6], [262, 5.4, 38.5, 276, 5.5, 32, 1.8, 0.7], [276, 5.5, 32, 291, 5.3, 28.5, 1.7, 0.8], [291, 5.3, 28.5, 306, 5.4, 20, 1.5, 0.7],
  [306, 5.4, 20, 322, 6, 10, 1.2, 0.6], [262, 5.4, 38.5, 259, 3.9, 27, 1.5, 0.5], [291, 5.3, 28.5, 288, 4, 23.5, 1.3, 0.5], [232, 5.2, 24, 236, 4, 20.5, 1.2, 0.5],
  // Needles in the north-east.
  [330, 9.5, 6.5, 338, 9, 12.2, 2.2, 1.3], [338, 9, 12.2, 344, 9.4, 9.4, 2.2, 1.4], [344, 9.4, 9.4, 350, 9.8, 12.6, 2.3, 1.3], [350, 9.8, 12.6, 358, 11, 6.4, 1.8, 1.2],
  // The sides of two valleys overlap. There must be room to see the head of each above the near spur.
  [214, 1.46, 7, 249, 1.08, 16.3, 0.73, 0.35], [249, 1.08, 16.3, 274, 0.82, 7.8, 0.64, 0.24],
  [258, 1.26, 8, 286, 1.47, 18, 0.72, 0.34], [286, 1.47, 18, 310, 1.26, 9, 0.6, 0.4],
  [277, 0.76, 4, 305, 1.04, 15.5, 0.78, 0.36], [305, 1.04, 15.5, 325, 1.2, 4, 0.67, 0.25],
  // From the roof one sees between these two into the cloud at the foot of the white peak.
  [62, 5.5, 2, 70, 4.9, 5.1, 0.64, 0.43], [70, 4.9, 5.1, 84, 4, 1.2, 0.6, 0.38],
  [73, 6.1, 2, 88, 5.8, 5.4, 0.6, 0.5], [88, 5.8, 5.4, 99, 5.4, 1.5, 0.65, 0.3],
]
/** The same as a shader wants it: from where to where, and how high its two ends are, how steep it falls, how ragged it is. */
const lines = RIDGES.flatMap(([a, ra, , b, rb]) => [Math.cos(a * RAD) * ra, Math.sin(a * RAD) * ra, Math.cos(b * RAD) * rb, Math.sin(b * RAD) * rb])
const hows = RIDGES.flatMap(([, ra, ea, , rb, eb, steep, ragged]) => [Math.tan(ea * RAD) * ra, Math.tan(eb * RAD) * rb, steep, ragged])

/** Where a direction lies in the picture, for whoever makes it and for whoever looks at it. */
const LIES = `
const float PI_=3.14159265;
/** The tangent of the height its upper edge has in this direction: in the north the mountain is near. */
float lid_(float round_){ float n=abs(mod(round_-4.68+PI_,2.*PI_)-PI_); return mix(.92,.37,smoothstep(1.02,1.5,n)); }
`
const HEIGHTS = `
const int MANY=${RIDGES.length};
uniform vec4 LINE[MANY], HOW[MANY];
const float NEAR_=${NEAR.toFixed(3)}, LOG_=${Math.log(FAR / NEAR).toFixed(6)};
vec2 toss(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float soft_(vec2 p){
  vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=toss(i)*2.-1., b=toss(i+vec2(1.,0.))*2.-1., c=toss(i+vec2(0.,1.))*2.-1., d=toss(i+1.)*2.-1.;
  return mix(mix(dot(a,f),dot(b,f-vec2(1.,0.)),u.x),mix(dot(c,f-vec2(0.,1.)),dot(d,f-1.),u.x),u.y);
}
float ridged(vec2 p){ float s=0., a=.5, w=1.; for(int i=0;i<4;i++){ float n=1.-abs(soft_(p))*1.7; n*=n; s+=n*a*w; w=clamp(n*1.4,0.,1.); a*=.5; p=p*2.07+17.3; } return s; }
/** Steep at its ridge, flatter and flatter to its foot. */
const float FALLS_=1.9;
float falls_(float top_, float by){ return top_*pow(max(1.-by/(top_*FALLS_),0.),FALLS_); }
/** The great shapes: the highest of all ridges here. */
float massif(vec2 p, out float crest_, out float rag_){
  // No edge of a mountain is straight.
  vec2 q=p+.32*vec2(soft_(p*.55+3.1),soft_(p*.55+9.7))+.1*vec2(soft_(p*1.9+1.7),soft_(p*1.9+5.3));
    float h=-.3; crest_=0.; rag_=.6;
  for(int i=0;i<MANY;i++){
    vec4 s=LINE[i], k=HOW[i];
    vec2 ab=s.zw-s.xy, o=q-s.xy;
    float l=length(ab), t=clamp(dot(o,ab)/(l*l),0.,1.), d=length(o-ab*t);
    float top_=mix(k.x,k.y,t);
    if(d*k.z>top_*FALLS_) continue;
    float along=t*l+float(i)*7.3, mid=t*(1.-t)*4.;
    // Between its two ends a ridge sags and has teeth.
    top_*=1.-.1*mid+(.13*soft_(vec2(along*1.1,float(i)))+.03*soft_(vec2(along*3.3,float(i)+.5)))*k.w*min(mid*3.,1.);
    float m=falls_(top_,d*k.z), e=clamp(.5+.5*(h-m)/.05,0.,1.);
    crest_=mix(m/top_,crest_,e); rag_=mix(k.w,rag_,e);
    h=mix(m,h,e)+.05*e*(1.-e);
  }
  float r=max(length(p),1e-3);
  // The slope behind the pasture, up to the foot of its own walls.
  // (How far round from the north; an arc tangent has a seam there on some machines.)
  float n=acos(clamp(-p.y/r,-1.,1.)), up=.01+.33*(r-.42)+.065*(r-.42)*(r-.42)
    +(.09*soft_(p*1.3)+.04*soft_(p*3.1))*smoothstep(.5,1.4,r);
  up-=.095*smoothstep(.45,1.15,r)*(1.-smoothstep(1.2,2.05,r));
  h=max(h,mix(-.3,up,(1.-smoothstep(.5,1.38,n+.12*soft_(p/r*3.+r*.7)+.1*soft_(p*2.3)))*(1.-smoothstep(3.4,5.,r))));
  // Far behind all of them, the others.
  h=max(h,(ridged(p*.085+4.)*3.3-.75)*smoothstep(30.,46.,r)*(.8+.35*soft_(p*.03)));
  return h;
}
float massif(vec2 p){ float c, r; return massif(p,c,r); }
/** Water runs down and makes furrows, and smaller ones into those: waves whose crests run downhill, each point of a loose grid with its own. The height, and how that grows. */
vec3 rills(vec2 p, vec2 across){
  vec2 i=floor(p), f=p-i;
  vec4 s=vec4(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 o=vec2(x,y), c=o+.2+.6*toss(i+o)-f;
    float w=exp(-dot(c,c)*3.2), a=dot(c,across)*5.4;
    s+=vec4(cos(a),sin(a)*across*5.4,1.)*w;
  }
  return s.xyz/s.w;
}
/** How high it is at a point, in all detail that one sees from here: z of what comes out is how deep in a furrow, -1 to 1. */
float ground_(vec2 p, float px, out float furrow, out vec2 slope){
  float e=.05, crest_, rag_, h=massif(p,crest_,rag_);
  vec2 g=vec2(massif(p+vec2(e,0.))-h,massif(p+vec2(0.,e))-h)/e;
  slope=g;
  furrow=0.;
  // The crest itself they leave whole.
  float amp=.17*(.22+1.2*min(rag_,.65))*smoothstep(.02,1.1,h)*(1.-.84*smoothstep(.74,.97,crest_)), often=1.35, rest=1.;
  for(int i=0;i<7;i++){
    if(1./often<px*2.5) break;
    float l=length(g);
    vec2 across=l>1e-4?vec2(-g.y,g.x)/l:vec2(1.,0.);
    // Each with a grid of its own: where the borders of all of them had met there was a wall.
    vec3 r=rills(p*often+vec2(17.31,9.17)*float(i+1),across);
    float a=amp*smoothstep(.0,.5,l);
    h+=a*r.x; g+=a*often*r.yz;
    // Trees stand on the hillside, not on the individual facets of the stone underneath.
    if(i==2) slope=g;
    furrow+=r.x*rest*smoothstep(.0,.5,l)*.5; rest*=.62;
    amp*=.47; often*=2.03;
  }
  // Rock breaks into steps.
  float steep_=length(g), n=soft_(p*26.)*.5+soft_(p*61.)*.25;
  h+=.012*n*smoothstep(.4,1.4,steep_);
  return h;
}
/** Scree runs furthest into the wood in the cuts the water has made. The old slide below the saddle
 * has grass at the foot and a few trees have got a hold again along its sides. */
float woods(vec2 p, float h, float steep_, float furrow){
  float broken=soft_(p*7.1)+.55*soft_(p*19.)+.3*soft_(p*49.);
  float limit=.69+.25*soft_(p*1.7)+.14*broken+.2*min(furrow,.2);
  float cut=abs(p.x+.21+.16*p.y+.067*soft_(p*3.1)+.022*broken);
  float slide=(1.-smoothstep(.018,.06,cut+.016*broken))*smoothstep(.18,.39,h)*(1.-smoothstep(-1.2,-.8,p.y));
  return (1.-smoothstep(-.09,.1,h-limit))*(1.-smoothstep(.88,1.55,steep_+.28*broken))
    *smoothstep(.0,.05,h+.03*soft_(p*4.))*(1.-slide);
}
/**
 * Right behind the pasture they are larger, and up the mountain they get smaller, in two sizes
 * that run into one another. Too large and they stand in the mist like ghosts.
 * How high, whose (own), and which way that falls.
 */
float spruces(vec2 p, float r, out float own, out vec2 falls){
  float h=0.; own=.5; falls=vec2(0.);
  for(int k=0;k<2;k++){
    float many=k==0?119.:144., here_=k==0?1.-smoothstep(.65,1.4,r):smoothstep(.55,1.1,r);
    if(here_<=0.) continue;
    vec2 q=p*many+float(k)*7.7;
    q+=.24*vec2(soft_(q*1.91),soft_(q*2.47));
    vec2 i=floor(q), f=q-i;
    for(int j=0;j<9;j++){
      vec2 o=vec2(j%3-1,j/3-1), t=toss(i+o), c=o+t-f;
      float tall=(.38+.62*fract(t.x*17.3+t.y*5.1))*here_*3.12/many;
      float l=length(c), m=tall*(1.-l*(1.52+.6*t.x));
      if(m>h){ h=m; own=fract(t.x*31.7+t.y*13.3); falls=-c/max(l,.12); }
    }
  }
  return h;
}
`
const POLAR = `
in vec2 uv;
uniform float half_;
out vec4 color;
${LIES}
${HEIGHTS}
void main(){
  float a=(half_+uv.x)*PI_, r=NEAR_*exp(uv.y*LOG_), px=r*PI_/${FINE.wide}.;
  vec2 p=vec2(cos(a),sin(a))*r;
  vec2 slope;
  float furrow, h=ground_(p,px,furrow,slope);
  if(r<7.&&h<1.1){
    float own;
    vec2 falls;
    h+=spruces(p,r,own,falls)*woods(p,h,length(slope),furrow)*(1.-smoothstep(5.,7.,r));
  }
  color=vec4(h);
}`
/** Of each point the steepest one up to it: every pass looks twice as far back. */
const STEEPEST = `
uniform highp sampler2D from;
uniform int back;     // 0: from heights to tangents
uniform highp sampler2DArray polar;
uniform int half_;
out vec4 color;
const float NEAR_=${NEAR.toFixed(3)}, LOG_=${Math.log(FAR / NEAR).toFixed(6)};
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy);
  if(back==0){ float r=NEAR_*exp((float(at.y)+.5)/float(textureSize(polar,0).y)*LOG_); color=vec4(texelFetch(polar,ivec3(at,half_),0).r/r); return; }
  float a=texelFetch(from,at,0).r;
  color=vec4(at.y>=back?max(a,texelFetch(from,at-ivec2(0,back),0).r):a);
}`
const FINDS = `
uniform highp sampler2DArray polar;
uniform highp sampler2D steepest;
uniform int half_;
/** The first thing a line of sight meets in column x that rises with the tangent t: how far off, less than nothing if it is the sky. */
float meets(int x, float t){
  int deep=textureSize(polar,0).y, lo=0, hi=deep-1;
  if(texelFetch(steepest,ivec2(x,hi),0).r<t) return -1.;
  for(int i=0;i<11;i++){ if(lo>=hi) break; int m=(lo+hi)/2; if(texelFetch(steepest,ivec2(x,m),0).r>=t) hi=m; else lo=m+1; }
  if(hi==0) return NEAR_;
  float r1=NEAR_*exp((float(hi)+.5)/float(deep)*LOG_), r0=NEAR_*exp((float(hi)-.5)/float(deep)*LOG_);
  float h1=texelFetch(polar,ivec3(x,hi,half_),0).r-t*r1, h0=texelFetch(polar,ivec3(x,hi-1,half_),0).r-t*r0;
  return mix(r0,r1,clamp(h0/min(h0-h1,-1e-6),0.,1.));
}
`
const ROUND = `
in vec2 uv;
out vec4 color;
uniform vec2 size;
${LIES}
${HEIGHTS}
${FINDS}
void main(){
  float a=(float(half_)+uv.x)*PI_, t=mix(${FOOT},lid_(a),uv.y), r=meets(int(gl_FragCoord.x),t);
  float over_=0.;
  if(r<0.){
    // The sky right over a crest has what the crest is made of: whatever lies between the two in the picture is then half a crest and no line round it.
    float crest_=texelFetch(steepest,ivec2(int(gl_FragCoord.x),textureSize(polar,0).y-1),0).r-.0004, step_=(lid_(a)-(${FOOT}))/size.y;
    if(t-crest_>step_*4.){ color=vec4(.5,.5,.5,0.); return; }
    over_=1.; t=crest_; r=meets(int(gl_FragCoord.x),t);
    if(r<0.){ color=vec4(.5,.5,.5,0.); return; }
  }
  vec2 d=vec2(cos(a),sin(a)), p=d*r;
  float px=r*PI_/size.x, e=max(px*1.2,.0025), f0, f1, own=.5, h=t*r;
  vec2 slope, spare;
  float h0=ground_(p,px,f0,slope);
  vec2 g=vec2(ground_(p+vec2(e,0.),px,f1,spare)-h0,ground_(p+vec2(0.,e),px,f1,spare)-h0)/e;
  // On the ranges far behind nobody sees a wood: there it had stood before them like a saw.
  float distant=smoothstep(13.,21.,r), steep_=length(g), wood=woods(p,h0,length(slope),f0)*(1.-distant);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  // From wood over meadow and rock to snow it is one scale, so that whatever lies between two of them is a mixture of these.
  float line=1.12+.2*soft_(p*.6)+.12*soft_(p*2.7)+.05*soft_(p*9.);
  float lies=(h-line)*1.1+(n.y-.6)*1.7-f0*.42*(1.-.6*distant)+.35*distant+.2*soft_(p*21.)+.1*soft_(p*55.);
  // On ice and high up it holds on steeper walls; and a wall that is really steep is bare.
  float snow=smoothstep(-.05,.2,lies+smoothstep(2.,3.6,h)*.35)*smoothstep(.17,.33,n.y+.07*soft_(p*13.));
  // Layers, each of another thickness, bent as the rock was.
  float lay=h+.16*soft_(p*1.1)+.05*soft_(p*3.7), bands=soft_(vec2(lay*17.,1.3))+.6*soft_(vec2(lay*53.,4.1+p.x*.3)), rock=.52+.13*bands+.1*soft_(p*30.)-.08*f0;
  float green=(1.-smoothstep(.7,1.15,steep_+.4*soft_(p*8.)))*(1.-smoothstep(-.12,.16,h-line+.12));
  float stuff=mix(rock,.27+.04*soft_(p*14.),green);
  if(wood>.01){
    vec2 falls;
    float c=spruces(p,r,own,falls);
    float fine=1.-smoothstep(.0016,.005,px);
    float tuft=soft_(p*93.);
    float w=smoothstep(.12,.68,wood+(.44*own-.22+.3*tuft)*fine);
    // Larch in drifts near the tree line, beech below. The tips get the sky and the light
    // from the side. Where a whole tree fits in one point only the stand should still show.
    float stand=soft_(p*4.7)+.74*soft_(p*11.5)+.45*soft_(p*29.);
    float leaf=smoothstep(.02,.39,stand+.32*h+.21*f0);
    float tip=clamp((h-h0)*58.+c*28.,0.,1.);
    float k=.046+.073*leaf+.032*f0+fine*(.058*(tip-.47)+.048*(own-.5)+.055*tuft);
    vec2 lean=falls*.4*fine-slope*1.52;
    n=normalize(mix(n,normalize(vec3(lean.x,.92,lean.y)),w));
    stuff=mix(stuff,clamp(k,.005,.18),w);
  }
  stuff=mix(stuff,1.,snow);
  color=vec4(n.xz*.5+.5,stuff,over_>.5?0.:.5+.5*log(r/NEAR_)/LOG_);
}`
const LIT = `
in vec2 uv;
out vec4 color;
uniform highp sampler2D around;
uniform vec3 suns[4], lowSuns[4];
${LIES}
const float NEAR_=${NEAR.toFixed(3)}, LOG_=${Math.log(FAR / NEAR).toFixed(6)};
uniform highp sampler2DArray polar;
uniform int half_;
float heightAt(vec2 p){
  float r=length(p), a=atan(p.y,p.x); if(a<0.) a+=2.*PI_;
  ivec3 s=textureSize(polar,0);
  vec2 q=vec2(a/PI_*float(s.x)-.5,log(max(r,NEAR_)/NEAR_)/LOG_*float(s.y)-.5);
  if(q.y>float(s.y-1)) return -1.;
  ivec2 i=ivec2(floor(q)); vec2 f=q-floor(q);
  float h[4];
  for(int k=0;k<4;k++){ int x=(i.x+(k&1)+2*s.x)%(2*s.x); h[k]=texelFetch(polar,ivec3(x%s.x,clamp(i.y+(k>>1),0,s.y-1),x/s.x),0).r; }
  return mix(mix(h[0],h[1],f.x),mix(h[2],h[3],f.x),f.y);
}
void main(){
  // Of the four points under this one the farthest that is no sky: a shadow needs to be no finer.
  ivec2 at=ivec2(gl_FragCoord.xy)*2;
  vec4 m=vec4(0.);
  for(int i=0;i<4;i++){ vec4 q=texelFetch(around,at+ivec2(i&1,i>>1),0); if(q.a>m.a) m=q; }
  if(m.a<.25){ color=vec4(1.); return; }
  float a=(float(half_)+uv.x)*PI_, r=NEAR_*exp((m.a*2.-1.)*LOG_), t=mix(${FOOT},lid_(a),uv.y);
  vec2 n=m.rg*2.-1.;
  // The number for how far off it is has 128 steps only: it begins a little before and above the slope.
  vec3 p=vec3(cos(a)*r,t*r,sin(a)*r)*.985+vec3(n.x,.6,n.y)*.012*r*.35;
  p.y=max(p.y,heightAt(p.xz)+.006*r*.3);
  float gets[4];
  for(int k=0;k<4;k++){
    vec3 sun=mix(lowSuns[k],suns[k],smoothstep(.22,.43,m.b));
    float lit=1., s=.03+.004*r;
    for(int i=0;i<44;i++){
      vec3 q=p+sun*s;
      if(q.y>5.2) break;
      lit=min(lit,.5+(q.y-heightAt(q.xz))/(s*.02+.012));
      if(lit<=0.) break;
      s*=1.135;
    }
    gets[k]=clamp(lit,0.,1.);
  }
  color=vec4(gets[0],gets[1],gets[2],gets[3]);
}`

/** What the painter's sky says to it: the peaks in the direction \`d\`, over what the sky is there. It wants AIR, LIGHT, ALP and `marks` before it. */
export const PEAKED = `
uniform highp sampler2DArray around, sunlit; // the picture that goes round, and which suns get there
${LIES}
vec3 peaked(vec3 c, vec3 d, float px){
  float flat_=max(length(d.xz),1e-3), t=d.y/flat_, a=atan(d.z,d.x); if(a<0.) a+=2.*PI_;
  float v=(t-(${FOOT}))/(lid_(a)-(${FOOT}));
  if(v<0.||v>.998||t>.95) return c;
  float x=a/PI_, half_=min(floor(x),1.);
  vec3 q=vec3(clamp(x-half_,.5/${FINE.wide}.,1.-.5/${FINE.wide}.),v,half_);
  vec4 m=textureLod(around,q,0.), s=textureLod(sunlit,q,0.);
  float there=smoothstep(.1,.4,m.a);
  if(there<=0.) return c;
  // At the top of the wood the picture is only two or three points across a crown. Break up
  // the boundary in angles, fixed to the mountain. The grain fades away with the width of a pixel.
  float needles=0.;
  if(m.b<.42){
    float edge=(1.-smoothstep(.23,.42,m.b))*(1.-smoothstep(.0006,.0022,px));
    vec3 b=textureLod(marks,vec3(x*89.,t*38.,${BLOTS}.),max(log2(px*18000.),0.)).rgb-.5;
    vec2 shift=vec2(b.g,b.b)*vec2(.00038,.0022)*edge;
    m=textureLod(around,q+vec3(shift,0.),0.);
    needles=(b.b+.3*b.r)*edge;
  }
  float r=${NEAR}*exp(max(max(m.a,there<1.?.8:0.)*2.-1.,0.)*${Math.log(FAR / NEAR).toFixed(6)}), high=t*r;
  vec3 n=vec3(m.r*2.-1.,0.,m.g*2.-1.);
  n.y=sqrt(max(1.-dot(n,n),.02));
  // What it is made of.
  float k=m.b, trees=1.-smoothstep(.18,.34,k);
  vec3 wood=mix(vec3(.009,.021,.018),vec3(.057,.115,.045),smoothstep(.0,.1,k));
  wood=mix(wood,vec3(.145,.195,.061),smoothstep(.08,.18,k))*(1.+.59*needles);
  vec3 meadow=vec3(.15,.165,.073), snow=vec3(.84,.88,.95);
  vec3 rock=mix(vec3(.085,.084,.092),vec3(.27,.25,.24),smoothstep(.36,.68,k));
  vec3 paint=mix(mix(wood,meadow,smoothstep(.18,.26,k)),mix(rock,snow,smoothstep(.7,.92,k)),smoothstep(.28,.4,k));
  float sun_=dot(s,alpSuns), white=smoothstep(.7,.92,k);
  // The shadow of the earth climbs up them, soft at its edge.
  if(alpPeak.w>0.) sun_*=smoothstep(-.35,.55,(high-alpPeak.w*(18.+r))/.9);
  // And the shades of the clouds wander over their slopes.
  if(alpWander.z>0.) sun_*=1.-.72*alpWander.z*smoothstep(.44,.6,textureLod(veil,(d.xz/flat_*r-alpWander.xy)/15.+.4,3.).g)*(1.-smoothstep(24.,40.,r));
  float l=dot(n,mix(alpTo.xyz,key,trees));
  // Snow is not a wall: light goes into it and comes out round the corner.
  float falls=mix(max(l,0.),smoothstep(-.25,1.,l)*.92,white*.6);
  // Light the tops as one canopy as well as the separate tufts. At a low sun only an
  // exposed shoulder catches that second light.
  falls*=1.+trees*falls*falls*smoothstep(.1,.4,key.y);
  vec3 lit=paint*(alpPeak.rgb*sun_*falls+alpPeakSky.rgb*(.62+.38*n.y)+(alpPeak.rgb*.05+alpPeakSky.rgb*.12)*(1.-n.y));
  // Under the moon the individual trees recede into the silhouette of the hill.
  lit=mix(lit,vec3(.065,.077,.099)*alpPeakSky.rgb,trees*discNight.w*.78);
  // Between them and us lies the air: blue in the shade, and towards the sun it is light itself.
  float ahead_=max(dot(d,discNight.xyz),0.);
  vec3 air=alpSky(vec3(d.x,max(d.y,.0)*.6+.012,d.z))*mix(vec3(.62,.74,1.02),vec3(1.),ahead_*ahead_*ahead_*ahead_);
  float thick=alpPeakSky.w*(r*.021*exp(-high*.28)+.0016*r*r*.12);
  thick+=alpPeakSky.w*.3*exp(-high*1.3)*smoothstep(1.6,9.,r);
  vec3 seen=mix(lit,air,1.-exp(-thick));
  // The air between the spurs catches more light down in the valley, especially just after sunrise.
  float valley=(smoothstep(.96,1.52,r)+smoothstep(1.5,2.25,r))*(1.-smoothstep(2.8,5.,r));
  float haze=valley*(.12+.22*alpDeep.w)*exp(-high*1.68);
  seen=mix(seen,mix(air,alpHollow.rgb,.44),trees*(.019+haze));
  // And no slope is darker or bluer than what stands nearer in the same air (misty, mist.ts): a pine at the edge of the pasture had been paler than the wood behind it.
  float near_air=900./shadeTo.w;
  near_air=mix(near_air,min(.4,near_air)*.68,trees);
  seen=mix(seen,alpSky(normalize(vec3(d.x,max(d.y,0.)*.35+.02,d.z))),1.-exp(-near_air*near_air*exp(-max(high,0.)*.9)));
  // For all that is fog, how far off the slope is, is asked of a picture sixteen times as coarse: along a slope one tree is twice as far off as the one beside it, and with each tree's own the fog had their tops for an edge and was combed from top to bottom.
  float round_r=(textureLod(around,q-vec3(.006,0.,0.),4.).a+textureLod(around,q,4.).a*2.+textureLod(around,q+vec3(.006,0.,0.),4.).a)*.25;
  round_r=${NEAR}*exp(max(round_r*2.-1.,0.)*${Math.log(FAR / NEAR).toFixed(6)});
  // (Along their outline it has the sky in it, which is nowhere: that read as near by, and every mountain had a pale line round it.)
  round_r=max(round_r,r*.75);
  // At their feet it comes up out of the clouds and has their colours; on the near slopes it lies as a bank, below.
  float round_high=t*round_r;
  float foot_=(.35+.65*alpPeakSky.w)*(1.3*exp(-round_high*(5.5+1.5*sin(a*11.+2.*sin(a*5.)))/(1.+round_r*.09))+.3*exp(-round_high*2.2))*mix(.35,1.,smoothstep(6.5,9.5,round_r))*smoothstep(1.2,4.,round_r)*mix(.2,1.,smoothstep(4.5,7.,round_r))+1.6*exp(-max(round_high,0.)*24.);
  vec3 mist=alpFoot(d);
  seen=mix(seen,mist,1.-exp(-foot_));
  // And cloud climbs into the valleys, here high up and there not at all: no mountain stands on a line.
  float round_=a/6.283185, lod_=max(log2(px*512.*2.),0.), wide_=textureLod(veil,vec2(round_*3.+.8,.37),2.5).g*.62+textureLod(veil,vec2(round_*8.+.45,.81),2.5).g*.38;
  float puffs=textureLod(veil,vec2(round_*11.+time*.00002,t*2.6+.13),lod_+1.).g*.6+textureLod(veil,vec2(round_*29.,t*7.+.4),lod_+1.).g*.4;
  float level=(-.006+.085*smoothstep(.42,.8,wide_))*smoothstep(3.6,7.5,r)*(1.+.5*smoothstep(8.,14.,r))*(1.-smoothstep(18.,25.,r))+.05*(puffs-.52)*(1.-.7*smoothstep(18.,25.,r)), under=level-t;
  float climbs=smoothstep(-.004,.014,under)*smoothstep(3.6,6.,round_r);
  vec3 puff=alpHollow.rgb*(.8+.3*puffs)+alpCrest.rgb*(.16+.26*(1.-smoothstep(.0,.05,under))*smoothstep(.35,.7,puffs)+.5*ahead_*ahead_*ahead_*ahead_*ahead_*ahead_);
  // The bank: it covers what stands in it, and its upper edge goes up and down in billows that take their time.
  float billow_=textureLod(marks,vec3(round_*17.+time*.00006,t*3.6+.2,${BLOTS}.),2.5).r*.62+textureLod(marks,vec3(round_*43.-time*.0001,t*9.+.6,${BLOTS}.),2.).g*.38;
  float bank_=smoothstep(-.03,.045,.03+.07*smoothstep(.34,.72,wide_)+.15*(billow_-.5)-t)*smoothstep(1.2,2.6,round_r)*(1.-smoothstep(4.5,9.,round_r));
  puff=mix(puff,alpHollow.rgb*(.86+.3*billow_)+alpCrest.rgb*(.12+.24*billow_+.4*ahead_*ahead_*ahead_*ahead_),bank_/(bank_+climbs+.001));
  seen=mix(seen,mix(puff,mist,.35),max(climbs*.93,bank_*.94));
  return mix(c,seen,there);
}
`

export interface Peaks { around: WebGLTexture | null; sunlit: WebGLTexture | null; load(): Generator<unknown, void, void>; dispose(): void }
/** \`small\`: for a phone, a quarter of it. */
export function peaks(gl: GL, small = false): Peaks {
  const { wide, high, deep } = small ? COARSE : FINE
  const layers = (inner: number, w: number, h: number, n: number, filter: number, copies = 1): WebGLTexture => {
    const tex = gl.createTexture()!, t = gl.TEXTURE_2D_ARRAY
    openTexture(gl, tex, t)
    gl.texStorage3D(t, copies, inner, w, h, n)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, copies > 1 ? gl.LINEAR_MIPMAP_NEAREST : filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
    return tex
  }
  const me: Peaks = {
    around: null, sunlit: null,
    *load() {
      if (me.around || !floats(gl)) return
      const frame = gl.createFramebuffer(), polar = layers(gl.R16F, wide, deep, 2, gl.NEAREST)
      const around = layers(gl.RGBA8, wide, high, 2, gl.LINEAR, COPIES), sunlit = layers(gl.RGBA4, wide / 2, high / 2, 2, gl.LINEAR)
      const two = [0, 1].map(() => {
        const tex = gl.createTexture()!, t = gl.TEXTURE_2D
        openTexture(gl, tex)
        gl.texStorage2D(t, 1, gl.R16F, wide, deep)
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
        return tex
      })
      // The second one reads the first through a plain picture of one half.
      const plain = gl.createTexture()!
      openTexture(gl, plain)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, high)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
      const all = { polar: pass(gl, FULL, POLAR), steepest: pass(gl, FULL, STEEPEST), round: pass(gl, FULL, ROUND), lit: pass(gl, FULL, LIT) }
      yield* compiled(gl)
      /** A piece of a picture at a time, so that nobody waits for it. */
      const slices = function* (p: Pass, to: () => void, w: number, h: number, many: number, dress: () => void): Generator<void> {
        for (let i = 0; i < many; i++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
          to()
          gl.viewport(0, 0, w, h)
          gl.disable(gl.DEPTH_TEST)
          gl.disable(gl.BLEND)
          gl.enable(gl.SCISSOR_TEST)
          gl.scissor(Math.floor((i * w) / many), 0, Math.ceil(w / many) + 1, h)
          whole(gl)
          p.use()
          dress()
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          gl.disable(gl.SCISSOR_TEST)
          yield
        }
      }
      const layer = (tex: WebGLTexture, n: number) => () => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, n)
      const flat = (tex: WebGLTexture) => () => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      const polarTo = (p: Pass, half: number): void => {
        bindTexture(gl, 1, polar, gl.TEXTURE_2D_ARRAY)
        p.int('polar', 1)
        p.int('half_', half)
      }
      const ridges = (p: Pass): void => {
        gl.uniform4fv(p.at('LINE'), lines)
        gl.uniform4fv(p.at('HOW'), hows)
      }
      for (const n of [0, 1]) yield* slices(all.polar, layer(polar, n), wide, deep, 12, () => {
        ridges(all.polar)
        gl.uniform1f(all.polar.at('half_'), n)
      })
      for (const n of [0, 1]) {
        let from = 0
        for (let back = 0; back < deep; back = back ? back * 2 : 1) {
          yield* slices(all.steepest, flat(two[1 - from]!), wide, deep, 1, () => {
            polarTo(all.steepest, n)
            bindTexture(gl, 2, two[from]!)
            all.steepest.int('from', 2)
            all.steepest.int('back', back)
          })
          from = 1 - from
        }
        yield* slices(all.round, layer(around, n), wide, high, 16, () => {
          polarTo(all.round, n)
          bindTexture(gl, 2, two[from]!)
          all.round.int('steepest', 2)
          gl.uniform2f(all.round.at('size'), wide, high)
          ridges(all.round)
        })
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        layer(around, n)()
        openTexture(gl, plain)
        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, wide, high)
        yield* slices(all.lit, layer(sunlit, n), wide / 2, high / 2, 8, () => {
          polarTo(all.lit, n)
          bindTexture(gl, 2, plain)
          all.lit.int('around', 2)
          gl.uniform3fv(all.lit.at('suns'), SUNS.flat())
          gl.uniform3fv(all.lit.at('lowSuns'), LOW_SUNS.flat())
        })
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(frame)
      for (const t of [polar, plain, ...two]) gl.deleteTexture(t)
      for (const p of Object.values(all)) p.dispose()
      openTexture(gl, around, gl.TEXTURE_2D_ARRAY)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      Object.assign(me, { around, sunlit })
    },
    dispose() {
      gl.deleteTexture(me.around)
      gl.deleteTexture(me.sunlit)
      me.around = me.sunlit = null
    },
  }
  return me
}
