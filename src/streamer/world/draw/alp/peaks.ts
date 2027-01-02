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
]
/** The same four suns (SUNS) for the slopes near by, each about where one sees it at its hours. What lights the peaks far off comes more from the side: in the evening it stands behind this mountain, whose wood had gone out an hour before the sun did, and in the morning half of it lay in the shade. */
const NEARER = [towards(30, 18), SUNS[1]!, towards(184, 9), SUNS[3]!]
/** Groups of trees to a kilometre, and how much higher the middle of one stands than its edge, in kilometres. */
const GROUPS = { often: 13, high: 0.032 } as const
/** Where avalanches have gone down through the wood: which way (radians from the east over the south, the north is -1.57), half how broad, and how far down (kilometres over the clouds). */
const LANES = [[-1.9, 0.02, 0.3], [-1.12, 0.026, 0.2]] as const
/** And where somebody has cleared it for hay: in which direction (degrees from the east over the south) and how far off, half how broad and half how deep, kilometres. Two, high up and small: a large one in the middle of the slope had been a yellow patch somebody had stuck on it (a stranger, 2027-01-02). */
const CLEARINGS = [[257, 1.9, 0.055, 0.05], [269, 1.35, 0.07, 0.07]] as const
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
const int MANY=${RIDGES.length}, LANES=${LANES.length}, CLEARED=${CLEARINGS.length};
const vec4 LANE[LANES]=vec4[LANES](${LANES.map((l) => `vec4(${l.join()},0.)`).join()});
const vec4 CLEARING[CLEARED]=vec4[CLEARED](${CLEARINGS.map(([a, r, w, d]) => `vec4(${[Math.cos(a * RAD) * r, Math.sin(a * RAD) * r, 1 / w, 1 / d].map((v) => v.toFixed(4)).join()})`).join()});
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
/** What water has left of that slope: spurs that come down towards us, each a little aslant, with a hollow between two of them, and smaller ones on their sides. */
float spurs(vec2 p, float r){
  vec2 w=p+.3*vec2(soft_(p*.9+2.3),soft_(p*.9+8.1));
  float round_=w.x/max(length(w),.2);
  float a=1.-2.3*abs(soft_(vec2(round_*3.1+r*.55,r*.42+3.7))), b=1.-2.3*abs(soft_(vec2(round_*8.3-r*1.1,r*1.1+1.9)));
  return (.36*(a-mix(.5,.84,smoothstep(1.3,2.3,r)))*smoothstep(.6,2.,r)+.085*(b-.55)*smoothstep(.55,1.3,r))*(1.-smoothstep(1.9,3.7,r));
}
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
  float n=acos(clamp(-p.y/r,-1.,1.)), up=.01+.33*(r-.42)+.065*(r-.42)*(r-.42)+(.09*soft_(p*1.3)+.04*soft_(p*3.1))*smoothstep(.5,1.4,r)+spurs(p,r);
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
float ground_(vec2 p, float px, out float furrow){
  float e=.05, crest_, rag_, h=massif(p,crest_,rag_);
  vec2 g=vec2(massif(p+vec2(e,0.))-h,massif(p+vec2(0.,e))-h)/e;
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
    furrow+=r.x*rest*smoothstep(.0,.5,l)*.5; rest*=.62;
    amp*=.47; often*=2.03;
  }
  // Rock breaks into steps.
  float steep_=length(g), n=soft_(p*26.)*.5+soft_(p*61.)*.25;
  h+=.012*n*smoothstep(.4,1.4,steep_);
  return h;
}
/** How much of a clearing it is. */
float cleared(vec2 p){
  float most=0.;
  for(int i=0;i<CLEARED;i++){
    vec4 c=CLEARING[i]; vec2 o=p-c.xy, d=normalize(c.xy);
    most=max(most,1.-smoothstep(.72,1.,length(vec2(dot(o,vec2(-d.y,d.x))*c.z,dot(o,d)*c.w))+.5*soft_(p*9.)+.24*soft_(p*27.)));
  }
  return most;
}
/** How much wood there is, 0 to 1. It climbs on the ribs and leaves the furrows to the scree; towards its upper edge it gets thin. On the great mountains behind the clouds it ends in one line that goes up and down by itself: there the mountain is as blue as the sky, and each
 * hollow with trees in it over that line had been a black scrap that hung in the air (two art directors, 2027-01-02). And down two of the slopes an avalanche has gone (\`lane\`: how much of it that has taken). */
float woods(vec2 p, float h, float steep_, float furrow, out float lane){
  float r=length(p), afar_=smoothstep(7.5,10.5,r), line=.9+mix(.26*soft_(p*1.7)+.13*soft_(p*6.)+.2*furrow,.3*soft_(p*.4),afar_), a=atan(p.y,p.x)+.05*soft_(p*2.6)+.012*soft_(p*11.);
  lane=0.;
  if(afar_>0.){ float m=massif(p); h=mix(h,m,afar_); steep_=mix(steep_,length(vec2(massif(p+vec2(.12,0.))-m,massif(p+vec2(0.,.12))-m))/.12,afar_); }
  for(int i=0;i<LANES;i++){
    vec4 l=LANE[i];
    // Broad where it has broken off, narrow on its way down, and its last snow has run out in a tongue.
    float low=smoothstep(l.z-.05,l.z+.06,h);
    lane=max(lane,(1.-smoothstep(.6,1.,abs(a-l.x)/(l.y*mix(.4,1.4,smoothstep(l.z,.95,h)))+.5*soft_(p*9.)+.3*soft_(p*23.)))*low*step(r,5.)*(1.-smoothstep(-.02,.12,h-line)));
  }
  return (1.-smoothstep(-.1,.14,h-line))*(1.-smoothstep(1.3,1.9,steep_))*smoothstep(.0,.05,h+.03*soft_(p*4.))*(1.-lane*(.93-.25*smoothstep(-.1,.4,soft_(p*17.))))*(1.-cleared(p));
}
/** Trees stand in groups of five to thirty, and it is the group one sees from across a valley: a heap with a top, one flank in the sun and the other in the shade, and a dark gap to the next one. How high its tops stand over those in the gaps (kilometres), and how open it is there, 0 to 1.
 * (Each tree by itself as light as the sun made it, and the black between them, had been paint that runs down the slope: two art directors, 2027-01-02.) */
vec2 groups(vec2 p){
  vec2 q=p*${GROUPS.often.toFixed(1)}, i=floor(q), f=q-i;
  float top_=0., next_=0.;
  for(int k=0;k<9;k++){
    vec2 o=vec2(k%3-1,k/3-1), t=toss(i+o), u=toss(i+o+71.);
    float h=(.5+.5*u.x)*(1.-length(o+t-f)/(.72+.5*u.y));
    if(h>top_){ next_=top_; top_=h; } else next_=max(next_,h);
  }
  return vec2(top_*${GROUPS.high.toFixed(3)},smoothstep(0.,.3,top_-next_*.75)*smoothstep(0.,.35,top_));
}
/** How high the wood stands over the ground, for whoever looks at its edge before the sky: spruces, each a cone, and smaller up the mountain in two sizes that run into one another. */
float spruces(vec2 p, float r){
  float h=0.;
  for(int k=0;k<2;k++){
    float many=k==0?96.:140., here_=k==0?1.-smoothstep(.7,1.5,r):smoothstep(.6,1.2,r);
    if(here_<=0.) continue;
    vec2 q=p*many+float(k)*7.7, i=floor(q), f=q-i;
    for(int j=0;j<9;j++){
      vec2 o=vec2(j%3-1,j/3-1), t=toss(i+o);
      h=max(h,(.45+.55*fract(t.x*17.3+t.y*5.1))*here_*3.3/many*(1.-length(o+t-f)*1.55));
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
  float furrow, h=ground_(p,px,furrow);
  if(r<7.){
    float e=.03, lane, g=length(vec2(massif(p+vec2(e,0.))-massif(p),massif(p+vec2(0.,e))-massif(p)))/e;
    h+=(spruces(p,r)+groups(p).x)*woods(p,h,g,furrow,lane)*(1.-smoothstep(5.,7.,r));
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
layout(location=0) out vec4 color;
layout(location=1) out vec4 grown; // how much wood there is; which (0: beech, a half: spruce, 1: larch); how deep in a hollow; and how open it is within its group
uniform vec2 size;
${LIES}
${HEIGHTS}
${FINDS}
void main(){
  float a=(float(half_)+uv.x)*PI_, t=mix(${FOOT},lid_(a),uv.y), r=meets(int(gl_FragCoord.x),t);
  float over_=0.;
  grown=vec4(0.,.5,0.,1.);
  if(r<0.){
    // The sky right over a crest has what the crest is made of: whatever lies between the two in the picture is then half a crest and no line round it.
    float crest_=texelFetch(steepest,ivec2(int(gl_FragCoord.x),textureSize(polar,0).y-1),0).r-.0004, step_=(lid_(a)-(${FOOT}))/size.y;
    if(t-crest_>step_*4.){ color=vec4(.5,.5,.5,0.); return; }
    over_=1.; t=crest_; r=meets(int(gl_FragCoord.x),t);
    if(r<0.){ color=vec4(.5,.5,.5,0.); return; }
  }
  vec2 d=vec2(cos(a),sin(a)), p=d*r;
  float px=r*PI_/size.x, e=max(px*1.2,.0025), f0, f1, lane;
  float h=ground_(p,px,f0);
  vec2 g=vec2(ground_(p+vec2(e,0.),px,f1)-h,ground_(p+vec2(0.,e),px,f1)-h)/e;
  // On the ranges far behind nobody sees a wood: there it had stood before them like a saw.
  float distant=smoothstep(13.,21.,r), steep_=length(g), wood=woods(p,h,steep_,f0,lane)*(1.-distant);
  vec3 n=normalize(vec3(-g.x,1.,-g.y)), to=-normalize(vec3(d.x,t,d.y));
  // The last trees one sees on a crest stand a little behind it, where the ground looks away: with its light they were a dark line round every ridge.
  n=normalize(n+(to+vec3(0.,.6,0.))*max(.25-dot(n,to),0.)*(1.-smoothstep(5.,7.,r)));
  // From meadow over rock to snow it is one scale, so that whatever lies between two of them is a mixture of these.
  float line=1.12+.2*soft_(p*.6)+.12*soft_(p*2.7)+.05*soft_(p*9.);
  float lies=(h-line)*1.1+(n.y-.6)*1.7-f0*.42*(1.-.6*distant)+.35*distant+.2*soft_(p*21.)+.1*soft_(p*55.);
  // On ice and high up it holds on steeper walls; and a wall that is really steep is bare.
  float holds=smoothstep(.17,.33,n.y+.07*soft_(p*13.));
  // (Close over the woods of the great mountains it lies whole: a dark hole in it was one scrap more in the air, like the woods'.)
  if(r>7.5){ float m=massif(p)-line, whole_=smoothstep(7.5,10.5,r)*(1.-smoothstep(.5,1.3,m)); lies=mix(lies,m*2.+.1,whole_); holds=mix(holds,1.,whole_); }
  float snow=smoothstep(-.05,.2,lies+smoothstep(2.,3.6,h)*.35)*holds;
  // Layers, each of another thickness, bent as the rock was.
  float lay=h+.16*soft_(p*1.1)+.05*soft_(p*3.7), bands=soft_(vec2(lay*17.,1.3))+.6*soft_(vec2(lay*53.,4.1+p.x*.3)), rock=.52+.13*bands+.1*soft_(p*30.)-.08*f0;
  float green=(1.-smoothstep(.7,1.15,steep_+.4*soft_(p*8.)))*(1.-smoothstep(-.12,.16,h-line+.12));
  // Where the wood ends the scree begins, and runs down into it along the furrows; between the two a pasture.
  float scree=smoothstep(.02,.3,-f0+.5*soft_(p*3.3)+.25*soft_(p*9.))*smoothstep(-.34,-.06,h-line)*(1.-smoothstep(.95,1.3,steep_));
  green=max(green*(1.-.85*scree),lane*(.75+.5*soft_(p*19.)));
  float strewn=lane*smoothstep(-.05,.3,soft_(vec2(a*260.,log(r)*9.))+.6*soft_(vec2(a*700.,log(r)*31.)));
  float stuff=mix(mix(rock,.56+.1*soft_(p*31.)+.12*soft_(p*83.)+.1*soft_(p*9.),scree*.75),.27+.04*soft_(p*14.),green);
  // In stands: beech at the foot, larches where it gets high, and spruce everywhere else.
  float stand_=soft_(p*2.3+5.)+.5*soft_(p*6.1+2.), kind=.5-.5*smoothstep(-.03,.15,stand_+.02-h*.5+.2*soft_(p*19.))+.5*smoothstep(-.03,.15,soft_(p*2.9+11.)+.5*soft_(p*7.3)+(h-.6)*.9+.2*soft_(p*23.));
  // In a wood it is its groups that look this way and that.
  float near_=1.-smoothstep(5.,8.,r);
  vec2 group_=groups(p), gg=wood*near_*(vec2(groups(p+vec2(e,0.)).x,groups(p+vec2(0.,e)).x)-group_.x)/e;
  n=normalize(n-vec3(gg.x,0.,gg.y)*max(n.y,.3));
  // How deep it lies under what stands round about it.
  float deep=0., wide=.07+.07*r;
  for(int i=0;i<4;i++) deep+=massif(p+wide*vec2(float(i%2*2-1),float(i/2*2-1)))*.25;
  grown=vec4(wood,kind,clamp(.35+(deep-massif(p))/wide*2.-f0*.12,0.,1.),mix(.7,group_.y,near_))+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/15.*vec4(step(.01,wood)*step(wood,.99),1.,1.,1.);
  stuff=mix(stuff,.5+.12*soft_(p*70.),strewn*.8);
  // Mown grass is the palest thing there is between trees, up to their feet: the scale has it at its lower end.
  stuff=mix(stuff,.17+.04*soft_(p*31.),step(.02,cleared(p)));
  // Under a closed wood nobody sees the ground. It is as pale as the scree there: between grass and that lies the darkest stone, and that was a line round every wood.
  stuff=mix(stuff,.56,smoothstep(.6,.95,wood));
  stuff=mix(stuff,1.,snow);
  color=vec4(n.xz*.5+.5,stuff,over_>.5?0.:.5+.5*log(r/NEAR_)/LOG_);
}`
/** Crowns beside one another in the tile, and rows of them one over the other; points of it. The first layer are spruces and larches, the second is beech. */
const CROWNS = { across: 64, rows: 64, rise: 0.75, wide: 1024, high: 768 } as const
/**
 * A wood as one sees it from the other side of a valley: crowns before crowns, each hiding the foot of the one behind it. Lengths are breadths of a crown. What comes out: which way it bends aside; how much of the sky it sees,
 * all of it at its tip and next to none in the gaps; and whose it is (own), by which a wood gets thin (`peaked`). It goes on at all four sides.
 */
const CROWN = `
in vec2 uv;
uniform int leaves;
out vec4 color;
const ivec2 MANY_=ivec2(${CROWNS.across},${CROWNS.rows});
vec4 tosses(ivec2 i){ i=(i%MANY_+MANY_)%MANY_; vec4 p=fract(vec4(i.xyxy)*vec4(.1031,.1030,.0973,.1099)+float(leaves)*.37); p+=dot(p,p.wzxy+33.33); return fract((p.xxyz+p.yzzw)*p.zywx); }
float knobs(vec2 p){
  float s=0., w=.6;
  for(int k=0;k<2;k++){ vec2 i=floor(p), f=p-i, u=f*f*(3.-2.*f); ivec2 c=ivec2(i); s+=w*mix(mix(tosses(c).x,tosses(c+ivec2(1,0)).x,u.x),mix(tosses(c+ivec2(0,1)).x,tosses(c+1).x,u.x),u.y); p=p*2.1+11.; w*=.66; }
  return s;
}
void main(){
  vec2 p=uv*vec2(MANY_)*vec2(1.,${CROWNS.rise});
  ivec2 c=ivec2(floor(p/vec2(1.,${CROWNS.rise})));
  float first=1e3;
  color=vec4(.5,.0,.5,1.);
  for(int j=-4;j<=1;j++) for(int i=-1;i<=1;i++){
    vec4 t=tosses(c+ivec2(i,j));
    // Some stand out over the others, and those are the last to go where the wood gets thin.
    float tall=(leaves==0?2.1:1.6)+.9*t.z+(t.w<.14?.6:0.), y=(float(c.y+j)+t.y)*${CROWNS.rise};
    float down_=y+tall-p.y, x=p.x-(float(c.x+i)+.5+.8*(t.x-.5));
    if(down_<0.||y>p.y+.2) continue;
    float half_, open_, edge_;
    if(leaves==0){
      // Boughs in storeys, each hanging over the one under it.
      float storey=fract(down_*2.1+t.z*7.);
      half_=(.05+.27*down_)*(.84+.22*storey)*(.85+.3*t.y);
      half_=min(half_,.62);
      open_=exp(-down_*.62)*(.86+.2*storey);
    }else{
      float top_=min(down_/.6,1.), knob=knobs(vec2(x*4.3+t.x*50.,down_*4.3+t.z*50.));
      half_=(.28+.4*t.x*t.x)*sqrt(max(1.-(1.-top_)*(1.-top_),0.))*(.72+.55*knob);
      open_=exp(-down_*1.05)*smoothstep(.12,.75,knob)*1.5;
    }
    half_=max(half_,.01);
    edge_=abs(x)/half_;
    float before=y-(t.w<.14?.4:0.);
    if(edge_<1.&&before<first){ first=before; color=vec4(clamp(x/half_,-1.,1.)*.5+.5,clamp(open_*(1.-.5*edge_*edge_),0.,1.),t.w,1.); }
  }
}`
const LIT = `
in vec2 uv;
out vec4 color;
uniform vec3 suns[4], near_[4];
uniform float high_;
${LIES}
const float NEAR_=${NEAR.toFixed(3)}, LOG_=${Math.log(FAR / NEAR).toFixed(6)};
${FINDS}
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
  // Of the four points of the picture under this one the nearest that is no sky: a shadow needs to be no finer.
  float a=(float(half_)+uv.x)*PI_, r=1e3, t=0.;
  for(int i=0;i<4;i++){
    ivec2 at=ivec2(gl_FragCoord.xy)*2+ivec2(i&1,i>>1);
    float u=mix(${FOOT},lid_(a),(float(at.y)+.5)/high_), q=meets(at.x,u);
    if(q>0.&&q<r){ r=q; t=u; }
  }
  if(r>900.){ color=vec4(1.); return; }
  // (Asked anew, and not read from the picture: there it has 128 steps, and the shade lay on the slopes in stripes.) It begins a little over the slope, and in a wood as high as a tree.
  float wood_=1.-smoothstep(4.,7.,r);
  vec3 p=vec3(cos(a)*r,t*r,sin(a)*r)*.997;
  p.y=max(p.y,heightAt(p.xz))+.004*r+.025*wood_;
  float gets[4];
  for(int k=0;k<4;k++){
    vec3 to=r<7.5?near_[k]:suns[k];
    float lit=1., s=.03+.004*r;
    for(int i=0;i<44;i++){
      vec3 q=p+to*s;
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
uniform sampler2DArray grown, crowns;        // what wood there is, and a tile of it
${LIES}
/** The crowns in this direction if that wood goes \`often\` times round the horizon: a whole number, or there is a seam in the east. Nothing of it moves, for nothing there does: it lies on the sky. (It is read nearly once coarser than it could be: the lens out there takes that away in any case, and as the eye turns it is calm. The plainest picture has no such lens, and fewer points: read as coarse as that its wood was a sponge, two art directors, 2027-01-02.) */
#define SOFT_ (again.z>.5?.9:.2)
vec4 crowned(float round_, float t, float often, float kind, float px){
  vec2 p=vec2(round_,t*${((CROWNS.across / (CROWNS.rows * CROWNS.rise)) / (2 * Math.PI)).toFixed(6)})*often;
  return textureLod(crowns,vec3(p+often*vec2(.371,.617),kind),max(log2(px*often*float(textureSize(crowns,0).x)*${(1 / (2 * Math.PI)).toFixed(6)})+SOFT_,0.));
}
vec3 peaked(vec3 c, vec3 d, float px){
  float flat_=max(length(d.xz),1e-3), t=d.y/flat_, a=atan(d.z,d.x); if(a<0.) a+=2.*PI_;
  float v=(t-(${FOOT}))/(lid_(a)-(${FOOT}));
  if(v<0.||v>.998||t>.95) return c;
  float x=a/PI_, half_=min(floor(x),1.);
  vec3 q=vec3(clamp(x-half_,.5/${FINE.wide}.,1.-.5/${FINE.wide}.),v,half_);
  vec4 m=textureLod(around,q,0.), s=textureLod(sunlit,q,0.);
  float there=smoothstep(.1,.4,m.a);
  if(there<=0.) return c;
  float r=${NEAR}*exp(max(max(m.a,there<1.?.8:0.)*2.-1.,0.)*${Math.log(FAR / NEAR).toFixed(6)}), high=t*r;
  vec3 n=vec3(m.r*2.-1.,0.,m.g*2.-1.);
  n.y=sqrt(max(1.-dot(n,n),.02));
  // What it is made of.
  float k=m.b;
  vec3 meadow=mix(vec3(.155,.19,.075),vec3(.1,.13,.045),smoothstep(.2,.25,k)), rock=mix(vec3(.085,.084,.092),vec3(.27,.25,.24),smoothstep(.36,.68,k)), snow=vec3(.84,.88,.95);
  vec3 paint=mix(meadow,mix(rock,snow,smoothstep(.7,.92,k)),smoothstep(.28,.4,k));
  float sun_=dot(s,alpSuns), white=smoothstep(.7,.92,k);
  // The shadow of the earth climbs up them, soft at its edge.
  if(alpPeak.w>0.) sun_*=smoothstep(-.35,.55,(high-alpPeak.w*(18.+r))/.9);
  // And the shades of the clouds wander over their slopes: less deep on those near by, where one of them covers all there is at once.
  if(alpWander.z>0.) sun_*=1.-mix(.5,.72,smoothstep(4.,8.,r))*alpWander.z*smoothstep(.44,.6,textureLod(veil,(d.xz/flat_*r-alpWander.xy)/15.+.4,3.).g)*(1.-smoothstep(24.,40.,r));
  float l=dot(n,alpTo.xyz);
  // Snow is not a wall: light goes into it and comes out round the corner.
  float falls=mix(max(l,0.),smoothstep(-.25,1.,l)*.92,white*.6);
  vec3 lit=paint*(alpPeak.rgb*sun_*falls+alpPeakSky.rgb*(.62+.38*n.y)+(alpPeak.rgb*.05+alpPeakSky.rgb*.12)*(1.-n.y));
  // Scree and the foot of the walls near by are stones, large and small: one grey there was paper.
  if(r<4.){ vec2 at_=vec2(a/6.283185*173.,t*33.); lit*=mix(1.,(.76+.48*textureLod(marks,vec3(at_,${BLOTS}.),max(log2(px*28.*512.),0.)).g)*(.84+.32*textureLod(marks,vec3(at_.yx*vec2(.31,.27)+.3,${BLOTS}.),max(log2(px*9.*512.),0.)).b),1.-smoothstep(2.9,4.,r)); }
  // The wood: a crown is as broad as it is at that distance, and from one size of them to the next it goes over crown by crown.
  vec4 w=textureLod(grown,q,0.);
  if(w.r>.01){
    float size_=log2(clamp(r,.9,60.)*11.), goes_=fract(size_), often=exp2(floor(size_)), kind=w.g<.25?1.:0.;
    // (Half of the way there is only one of them, and that costs one look.)
    vec4 crown=crowned(a/6.283185,t,goes_<.72?often:often*2.,kind,px);
    if(goes_>.28&&goes_<.72){ vec4 b_=crowned(a/6.283185,t,often*2.,kind,px); crown=mix(crown,b_,smoothstep(-.12,.12,b_.g-crown.g+(goes_-.5)*5.1)); }
    float fine_=px*(again.z>.5?1.:.62)*often*${(CROWNS.across / (2 * Math.PI)).toFixed(3)};
    // Towards its edge only some of them stand.
    float there_=clamp((w.r*1.12-.03-crown.b)/mix(.07,1.,smoothstep(.15,.9,fine_))+.5*smoothstep(.0,.2,w.r),0.,1.);
    vec3 leaf_=w.g<.5?mix(vec3(.06,.108,.05),vec3(.05,.083,.043),smoothstep(.1,.42,w.g)):mix(vec3(.05,.083,.043),vec3(.108,.134,.06),.45*smoothstep(.58,.9,w.g));
    // One in twenty is a larch.
    if(kind<.5) leaf_=mix(leaf_,vec3(.1,.122,.05),.7*smoothstep(.925,.965,crown.b));
    // And no stand is as old, as dense or as damp as the one beside it.
    float age_=textureLod(marks,vec3(a/6.283185*31.+.4,t*6.1,${BLOTS}.),max(log2(px*5.*512.)-.5,0.)).r;
    leaf_*=(.9+.2*crown.b)*(.8+.4*age_);
    float above_=smoothstep(.06,.3,discNight.y);
    // A sun that has just come up is so yellow that every green in it is a lemon: it finds browner trees.
    leaf_=mix(leaf_,bright(leaf_)*vec3(1.1,1.,.74),.12*(1.-above_)*(1.-discNight.w));
    // At night nobody sees what is green, and a wood is the darkest thing there is.
    leaf_=mix(leaf_,bright(leaf_)*vec3(.26,.3,.35),discNight.w*.9);
    // And the lower it stands the less one tells it from the next: there all the air of the valley lies before it. (And a low sun makes more of each than a high one: as much as by day it had been streaks again.)
    float tells_=mix(.34,1.,smoothstep(.02,.42,high)), tree_=mix(.8,mix(mix(.52,.4,above_),mix(1.13,1.24,above_),crown.g),tells_)*mix(.28,1.03,w.a);
    // A crown stands upright however the ground lies: what of it looks to the sun is lit, also on a slope the sun only just gets to. (From between where the shadows on it come from and where one sees the sun.)
    vec3 to_=normalize(alpTo.xyz+discNight.xyz);
    float up_=dot(n,to_)*.8+to_.y*.2, aside_=dot(vec2(-d.z,d.x),to_.xz)/flat_*1.25;
    #define LIT_(s) max((up_+(s)*mix(.4,.66,above_)*tells_*aside_)/sqrt(1.+.5*(s)*(s))+.1,0.)
    // Where it is smaller than a point its two sides are not one that looks nowhere, but half of each: else the whole slope went dark as soon as nobody could tell its trees apart.
    float lc=mix(LIT_(crown.r*2.-1.),.5*(LIT_(.6)+LIT_(-.6)),smoothstep(.1,.45,fine_));
    vec3 wood=leaf_*(alpPeak.rgb*sun_*lc*tree_*2.6+alpPeakSky.rgb*(.46+1.1*tree_)*(1.-.5*w.b));
    lit=mix(lit*(1.-.5*w.r),wood,there_);
  }
  // Between them and us lies the air: blue in the shade, and towards the sun it is light itself.
  float ahead_=max(dot(d,discNight.xyz),0.);
  vec3 air=alpSky(vec3(d.x,max(d.y,.0)*.6+.012,d.z))*mix(vec3(.62,.74,1.02),vec3(1.),ahead_*ahead_*ahead_*ahead_);
  float thick=alpPeakSky.w*(r*.021*exp(-high*.28)+.0016*r*r*.12);
  thick+=alpPeakSky.w*.3*exp(-high*1.3)*smoothstep(1.6,9.,r);
  vec3 seen=mix(lit,air,1.-exp(-thick));
  // And no slope is darker or bluer than what stands nearer in the same air (misty, mist.ts): a pine at the edge of the pasture had been paler than the wood behind it.
  float near_air=900./shadeTo.w;
  seen=mix(seen,alpSky(normalize(vec3(d.x,max(d.y,0.)*.35+.02,d.z))),1.-exp(-near_air*near_air*mix(.3,1.,smoothstep(.8,3.4,r))*exp(-max(high,0.)*.9)));
  // In the evening snow that the sun no longer gets to is as bright as the sky behind it, and of the same colour: of a whole mountain only its edge was left (an art director, 2027-01-01). There it is a fifth darker than the sky, and blue.
  float late_=smoothstep(.1,.5,-discNight.x)*(1.-smoothstep(.16,.3,discNight.y))*(1.-discNight.w)*(1.-smoothstep(.04,.3,sun_*falls));
  if(late_>0.) seen*=mix(vec3(1.),vec3(.92,.96,1.06)*min(1.,.78*bright(c)/max(bright(seen),1e-3)),late_);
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
  float bank_=smoothstep(-.03,.045,.03+.07*smoothstep(.34,.72,wide_)+.15*(billow_-.5)+.07*(w.b-.45)-t)*smoothstep(1.2,2.6,round_r)*(1.-smoothstep(4.5,9.,round_r));
  puff=mix(puff,alpHollow.rgb*(.86+.3*billow_)+alpCrest.rgb*(.12+.24*billow_+.4*ahead_*ahead_*ahead_*ahead_),bank_/(bank_+climbs+.001));
  // In the morning it lies in the hollows between two ridges too, and has the sun there only where the slope has it: in the shade it was brown smoke.
  if(alpDeep.w>.01&&r<7.){
    // No two hollows have as much of it, nor as high up, and its edge is torn: filled to one line they were balls of cotton wool in a row.
    float sheet_=textureLod(veil,vec2(round_*13.+time*.00003,t*3.1+.3),2.).g*.6+textureLod(veil,vec2(round_*31.-time*.00005,t*9.+.7),1.5).g*.4, has_=textureLod(veil,vec2(round_*7.+.27,t*1.3+.55),3.).g;
    float lies_=min(alpDeep.w*1.25,.66)*smoothstep(.12,.85,w.b+1.3*(sheet_-.5))*mix(.45,1.,smoothstep(.34,.56,has_))*(1.-smoothstep(.16,.62,high+.5*(has_-.5)+.2*(sheet_-.5)))*smoothstep(.55,1.1,r)*(1.-smoothstep(4.5,7.,r));
    seen=mix(seen,alpHollow.rgb*(.8+.3*billow_)+alpCrest.rgb*(.05+.3*sun_),lies_);
  }
  seen=mix(seen,mix(puff,mist,.35),max(climbs*.93,bank_*.94));
  // What one sees of it between the trunks of the wood stands in the same mist as they and the wall behind them do, by the moon: there they were blue, and over them hung a piece of sharp dark forest with a straight edge below (an art director, 2027-01-02).
  if(moonlight>0.) seen=mix(seen,woodmist(seen,400.,d,eye.y),moonlight);
  return mix(c,seen,there);
}
`

export interface Peaks { around: WebGLTexture | null; sunlit: WebGLTexture | null; grown: WebGLTexture | null; crowns: WebGLTexture | null; load(): Generator<unknown, void, void>; dispose(): void }
/** \`small\`: for a phone, a quarter of it. */
export function peaks(gl: GL, small = false): Peaks {
  const { wide, high, deep } = small ? COARSE : FINE, [cw, ch] = [CROWNS.wide, CROWNS.high].map((v) => (small ? v / 2 : v)) as [number, number]
  const layers = (inner: number, w: number, h: number, n: number, filter: number, copies = 1): WebGLTexture => {
    const tex = gl.createTexture()!, t = gl.TEXTURE_2D_ARRAY
    openTexture(gl, tex, t)
    gl.texStorage3D(t, copies, inner, w, h, n)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, copies > 1 ? gl.LINEAR_MIPMAP_NEAREST : filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
    return tex
  }
  const me: Peaks = {
    around: null, sunlit: null, grown: null, crowns: null,
    *load() {
      if (me.around || !floats(gl)) return
      const frame = gl.createFramebuffer(), polar = layers(gl.R16F, wide, deep, 2, gl.NEAREST)
      const around = layers(gl.RGBA8, wide, high, 2, gl.LINEAR, COPIES), sunlit = layers(gl.RGBA4, wide / 2, high / 2, 2, gl.LINEAR), grown = layers(gl.RGBA4, wide, high, 2, gl.LINEAR)
      const crowns = layers(gl.RGBA8, cw, ch, 2, gl.LINEAR, Math.floor(Math.log2(cw)) + 1)
      const two = [0, 1].map(() => {
        const tex = gl.createTexture()!, t = gl.TEXTURE_2D
        openTexture(gl, tex)
        gl.texStorage2D(t, 1, gl.R16F, wide, deep)
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
        return tex
      })
      const all = { polar: pass(gl, FULL, POLAR), steepest: pass(gl, FULL, STEEPEST), round: pass(gl, FULL, ROUND), lit: pass(gl, FULL, LIT), crown: pass(gl, FULL, CROWN) }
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
      for (const n of [0, 1]) yield* slices(all.polar, layer(polar, n), wide, deep, 16, () => {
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
        yield* slices(all.round, () => {
          layer(around, n)()
          gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, grown, 0, n)
          gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
        }, wide, high, 28, () => {
          polarTo(all.round, n)
          bindTexture(gl, 2, two[from]!)
          all.round.int('steepest', 2)
          gl.uniform2f(all.round.at('size'), wide, high)
          ridges(all.round)
        })
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, null, 0, 0)
        gl.drawBuffers([gl.COLOR_ATTACHMENT0])
        yield* slices(all.lit, layer(sunlit, n), wide / 2, high / 2, 8, () => {
          polarTo(all.lit, n)
          bindTexture(gl, 2, two[from]!)
          all.lit.int('steepest', 2)
          gl.uniform1f(all.lit.at('high_'), high)
          gl.uniform3fv(all.lit.at('near_'), NEARER.flat())
          gl.uniform3fv(all.lit.at('suns'), SUNS.flat())
        })
      }
      for (const n of [0, 1]) yield* slices(all.crown, layer(crowns, n), cw, ch, 2, () => all.crown.int('leaves', n))
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(frame)
      for (const t of [polar, ...two]) gl.deleteTexture(t)
      for (const p of Object.values(all)) p.dispose()
      openTexture(gl, around, gl.TEXTURE_2D_ARRAY)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      openTexture(gl, crowns, gl.TEXTURE_2D_ARRAY)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      Object.assign(me, { around, sunlit, grown, crowns })
    },
    dispose() {
      for (const t of [me.around, me.sunlit, me.grown, me.crowns]) gl.deleteTexture(t)
      me.around = me.sunlit = me.grown = me.crowns = null
    },
  }
  return me
}
