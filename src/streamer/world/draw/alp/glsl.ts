// What every shader of the alp's meadow shares: what grows at a point, how it is moved there, how much sun comes down to it through the grass.
import { FAR, MOST, NEAR } from '../../alp/flora/sown'
import { BLOTS } from '../marks'

/** At most so many bells are heard running through the grass at once. */
export const RUNGS = 4
/** Metres a second at which a bell runs through it. */
export const RUNS = 34
/** And at which a small gust does: over two wheels in eight tenths of a second. */
const RIPPLES = 7
/** Tufts of turf stand up to so many metres from the eye (meadow.ts). As far as they do the ground under them stays dark (sward.ts): painted as bright as they are it is a carpet. */
export const TUFTS = 215

/** Asks for AIR and COMMON before it. */
export const SOWN = `
uniform highp sampler2D flora; // alp/flora/sown.ts: two maps of the land, one under the other
/** How high the grass is there in metres, how dense, how damp; and metres beside the nearest path. */
vec4 sown(vec2 p){
  vec4 q=textureLod(flora,((p+lay.x)/lay.y+.5)/lay.z*vec2(1.,.5),0.);
  return vec4(q.x*${MOST}.,q.y,q.z,q.w*${NEAR + FAR}.-${NEAR}.);
}
/** Where the snow has gone only now, and round whatever a marmot has dug (places/rocks): wet, and next to no grass. 0 to 1, of what \`sown\` says. */
float thawed(vec4 g){ return smoothstep(.84,.95,g.z)*(1.-smoothstep(.3,.46,g.x)); }
/**
 * Short turf is no lawn: it stands in tufts a foot or a hand wide, and between them it is low and the earth looks through. 0 between two of them, 1 in the middle of one. The blades (blades.ts) and the ground they stand on (sward.ts) ask the same, so nobody sees where the ones end and the other begins.
 */
float tufty(vec2 p){
  // (Not everywhere alike: two thirds of a pasture are closed, and only here and there the earth looks through in a few spots together, from a third of a wheel to three wheels wide. Spread evenly, and all of one size, they were a carpet with moth holes (an art director, 2027-01-02).)
  vec3 a=textureLod(marks,vec3(mat2(.8,.6,-.6,.8)*p/15.,${BLOTS}.),0.).rgb, b=textureLod(marks,vec3(mat2(.45,-.89,.89,.45)*p/10.7+.3,${BLOTS}.),0.).rgb;
  float closed_=smoothstep(.4,.62,textureLod(marks,vec3(mat2(.6,-.8,.8,.6)*p/67.+.6,${BLOTS}.),0.).r*.5+a.r*.5), thick_=a.g*.5+b.b*.28+b.r*.22;
  return smoothstep(mix(.33,.06,closed_),mix(.74,.68,closed_),thick_);
}
/** How high it stands there in all, of its own height. */
float rises(float tuft){ return .45+.95*tuft; }
/** What of the sun comes past the tufts round about to a point \`up\` metres over the ground, in turf so many metres high. */
float between_(vec2 p, float up, float high){
  vec2 to=key.xz/max(key.y,.2);
  float a=rises(tufty(p+to*.3))*high-up-.3, b=rises(tufty(p+to*.75))*high-up-.75;
  return 1.-.78*smoothstep(-.1,.3,max(a,b));
}
/**
 * Along a path the turf ends in tufts, and each of them grows out of one root (two art directors, 2027-01-02: "cut blades on sand, without a root and without a shade"): a handful of blades that go up and out from there, and a dark foot. Every ring of blades asks for the root of the square it stands in, and so does the
 * ground, which paints that foot and the shade beside it (\`rooted\`): so it is the same tuft from near by and from across the path. x, y: where the root is; z: how large its tuft is, 0 where there is turf and no such tuft, below 0 where there is none; w: how many of the blades there stay turf, 0 to 1; \`grows\`: what \`sown\` says there.
 */
const float ROOTS=.64;
vec4 rootAt(vec2 cell, out vec4 grows){
  vec4 h=fract(vec4(cell.xyx,cell.x+cell.y)*vec4(.1031,.1030,.0973,.1099)); h+=dot(h,h.wzxy+33.33); h=fract((h.xxyz+h.yzzw)*h.zywx);
  vec2 at=(cell+.5+(h.xy-.5)*.9)*ROOTS;
  grows=sown(at);
  if(grows.w>4.2||grows.x>3.4||thawed(grows)>.3) return vec4(at,0.,1.);
  vec3 small=textureLod(marks,vec3(at/9.,${BLOTS}.),0.).rgb;
  float hem=grows.w+2.1*smoothstep(.42,.7,small.r*.6+textureLod(marks,vec3(at/17.,${BLOTS}.),0.).g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2;
  // (Right beside a path there is no other grass than this, however far its hem has run out there: turf that ended on it showed a row of bare feet.)
  if(hem>1.5+.6*h.w&&grows.w>.9+.5*h.y) return vec4(at,0.,1.);
  // (Fewer and smaller the farther out on the path: in its middle none.)
  // (And out there a few together, trodden low: one by one at even steps they had been planted.)
  float much=smoothstep(-.9,1.1,hem)*smoothstep(.02,.3,grows.y), out_=1.-smoothstep(.1,.9,hem);
  much*=mix(1.,1.25*smoothstep(.55,.68,small.b),out_);
  return vec4(at,h.z<much*much*1.35?mix(.4,1.,min(much,1.))*(.5+.9*h.w*h.w+.2*h.x):-1.,.85*smoothstep(.15,1.3,hem)*smoothstep(.2,1.3,grows.w));
}
float tallAt(vec2 p){ return textureLod(flora,((p+lay.x)/lay.y+.5)/lay.z*vec2(1.,.5),0.).x*${MOST}.; }
/** What colour the field there has from afar (alp/flora/fields.ts), and how full of it it is. */
vec4 fielded(vec2 p){ vec4 q=textureLod(flora,((p+lay.x)/lay.y+.5)/lay.z*vec2(1.,.5)+vec2(0.,.5),0.); return vec4(q.rgb/max(q.a,.01),q.a); }
/**
 * How much of the sun comes through the high grass to a point \`up\` metres over the ground at p. It stands low, so its way through a stand is long: looked at in four pieces, each twice as long as the one before.
 */
float through_(vec2 p, float up, vec2 slope){
  vec2 to=key.xz/max(key.y,.12);
  // The ground rises towards the sun, or falls: so much per metre up.
  float falls=1.+dot(slope,to), deep=0., h=.25, step_=.5;
  for(int i=0;i<4;i++){
    vec2 q=p+to*h;
    vec4 g=sown(q);
    deep+=step_*g.y*smoothstep(-.35,.9,g.x*.86-(up+h*max(falls,.2)))*smoothstep(.8,2.,g.x);
    h+=step_*1.5;
    step_*=2.;
  }
  return exp(-deep*.17/max(key.y,.3));
}
/** The wind goes over the land in waves: how much of one is here now, 0 to 1. Where it lays the grass over one sees its pale side: that is the sheen that runs over a meadow. */
float gusts(vec2 p){
  float a=textureLod(marks,vec3(p/83.-time*vec2(.031,.019)*keyWind.w,${BLOTS}.),0.).r, b=textureLod(marks,vec3(p/27.-time*vec2(.067,.041)*keyWind.w,${BLOTS}.),0.).g;
  return smoothstep(.4,.82,a*.64+b*.42);
}
/** Between the blades it comes down in flecks, twice as long as they are wide, the way it shines. (Six times as long they were the grain of a plank on every way: a stranger, 2027-01-02.) */
float flecks(vec2 p, float lit){
  vec2 s=normalize(key.xz+1e-4), q=vec2(dot(p,vec2(-s.y,s.x)),dot(p,s));
  float a=textureLod(marks,vec3(q*vec2(.31,.14),${BLOTS}.),0.).b, b=textureLod(marks,vec3(q*vec2(.093,.05)+.37,${BLOTS}.),0.).g;
  return clamp(lit+(a*.62+b*.38-.5)*2.6*smoothstep(0.,.35,lit)*(1.-smoothstep(.62,1.,lit)),0.,1.);
}
/** What the tufts along a path leave of the sun (x) and of the sky (y) on the earth between them: a dark foot where their blades come out of it, and the shade they throw, in streaks. */
vec2 rooted(vec2 p){
  vec2 to=normalize(key.xz+1e-4), q=p+to*.16, first=floor(q/ROOTS-.5);
  float long_=clamp(.42/max(key.y,.2),.5,1.15), foot_=0., shade_=0.;
  for(int i=0;i<4;i++){
    vec4 grows;
    vec4 root=rootAt(first+vec2(i&1,i>>1),grows);
    if(root.z<=0.) continue;
    vec2 d=p-root.xy;
    float l=length(d)/root.z, ahead_=-dot(d,to)/root.z, side_=dot(d,vec2(-to.y,to.x))/root.z, t=ahead_/long_, blades_=.5+.5*sin(side_/max(ahead_+.12,.05)*13.+root.x*37.);
    foot_=max(foot_,1.-smoothstep(.04,.29,l));
    shade_=max(shade_,smoothstep(-.1,.06,ahead_)*(1.-smoothstep(.35,1.,t))*(1.-smoothstep(.45,1.,abs(side_)/(.1+.42*max(ahead_,0.))))*mix(1.,blades_,smoothstep(.1,.5,t)));
  }
  return vec2(1.-max(.78*foot_,.62*shade_),1.-.42*foot_*foot_-.06*shade_);
}
`

/**
 * Light lies on the meadow in patches and not on every blade (an art director, 2027-01-01: "it has picked out nearly every blade at the same strength", "a thousand tiny bids for attention"): clumps of 1.2 to 2.5 wheels, each with a bright side and a broad dark one, and one in five in which the sun shines through the
 * tips. And behind him it is quiet. Whoever grows asks it, and the ground it stands on. Asks for AIR and COMMON before it.
 */
export const PATCHES = `
/** How much of its light the grass keeps when the sun has gone: less of it by so much at dusk; and by the moon a tuft, the one in five that still has silver on its tips, the ground under them, and a flower. So the meadow is dark, and not grey, and he is what one sees (two art directors, 2027-01-02: the tips of a bush had been as bright as his cheek). */
const float GRASS_DUSK=.45;
const vec4 GRASS_MOON=vec4(.31,.8,.38,.7);
/** x: how much of its light the sun leaves there, 0 to 1; y: whether that is one of the clumps it shines through. \`gust\`: how much wind there is now, for what it lays over lies in another light; \`d\`: metres from the lens, for from the hill they would be army cloth. */
vec2 patched(vec2 p, float gust, float d){
  // (So it is as it was everywhere, from afar. By the moon it lies in patches too, or every blade had the same pale edge and the bank outshone him: two art directors, 2027-01-02.)
  const vec2 FAR_=vec2(1.,.5);
  float gone_=smoothstep(42.,110.,d);
  if(gone_>=1.) return FAR_;
  vec2 to=key.xz/max(length(key.xz),.05), q=p-vec2(.84,.54)*1.5*gust;
  // As if each were a cushion: lit where it falls towards the sun, and on its crown.
  vec3 a=textureLod(marks,vec3((q+to*1.2)/43.,${BLOTS}.),0.).rgb, b=textureLod(marks,vec3((q-to*1.2)/43.,${BLOTS}.),0.).rgb;
  // Before the lens more of them lie in the dark, and ten to thirty metres on more in the light: so it is a verge of honey behind a broad cool foreground, from wherever one looks.
  float much=smoothstep(-.07,.11,b.g-a.g+.2*(a.g+b.g-1.)-.05+.11*smoothstep(7.,17.,d)), one_=smoothstep(.44,.54,textureLod(marks,vec3(mat2(.8,-.6,.6,.8)*q/47.+.3,${BLOTS}.),0.).g);
  // (Right before the lens none burns: what is bright in a picture is he.)
  float near_=smoothstep(4.,15.,d);
  return mix(vec2(much*mix(.72,1.,near_),one_*much*near_),FAR_,gone_);
}
/**
 * How quiet it is there, 0 to 1: behind him and a wheel and a half ahead of his nose, as the lens sees it, all of it is of one middle tone, whatever way he rides. It belongs to the line from the lens through him and goes along with it, so wide and so soft that nobody sees it come. What stands far behind him has its light again.
 * \`beside\`: metres beside that line, to its right, at his distance.
 */
float quiet(vec3 P, out float beside){
  beside=99.;
  if(heart.w<.5) return 0.;
  vec3 u=heart.xyz-eye, v=P-eye;
  float t=dot(v,u)/max(dot(u,u),.01);
  if(t<.3) return 0.;
  vec3 off=v/t-u;
  vec2 right=vec2(-u.z,u.x)/max(length(u.xz),.05);
  beside=dot(off.xz,right);
  float nose=dot(vec2(cos(tide.z),-sin(tide.z)),right);
  // (Wider and deeper where one looks into the sun: he has his shade side to us there, and all that stands behind him burns.)
  float sunny_=max(dot(u,key)/max(length(u),.01),0.);
  sunny_*=sunny_*sunny_;
  vec2 e=vec2((beside-1.1*nose)/(5.2+1.1*abs(nose)),(off.y-.3)/4.5)/(1.+.55*sunny_);
  // (Two thirds of it: since he rides on red wax he stands out of the green by his colour, and all of it took the sun out of a meadow that is there to be looked at.)
  return .65*(1.-smoothstep(.45,1.,length(e)))*smoothstep(.3,.9,t)*(1.-.6*(1.-sunny_)*smoothstep(2.2,4.6,t));
}
/** And so much its stems lean away from his outline, which way: eighteen degrees at it, and none two wheels beside it. */
vec2 parted(vec3 P, float beside){
  vec3 u=heart.xyz-eye;
  float t=dot(P-eye,u)/max(dot(u,u),.01);
  return vec2(-u.z,u.x)/max(length(u.xz),.05)*clamp(beside/.7,-1.,1.)*(1.-smoothstep(1.,4.6,abs(beside)))*smoothstep(.98,1.1,t)*(1.-smoothstep(2.4,3.8,t));
}
/** How much of the sun is left on something green there. */
float patchy(vec2 lies){ return mix(mix(.2,.8,lies.x),1.2,lies.y); }
`

/** What grows near by throws a shadow of its own: a picture of it from the sun (meadow.ts, `shade`), that moves as it moves. */
export const SHADES = `
uniform highp sampler2DShadow stems;
uniform mat4 stemsFrom;
uniform float stemsOn;
/** 1 in the sun, 0 in the shadow of a blade or a flower; \`else_\` where that picture does not reach. */
float stemmy(vec3 p, float else_){
  if(stemsOn<.5) return else_;
  vec3 q=(stemsFrom*vec4(p,1.)).xyz;
  float edge=max(max(abs(q.x),abs(q.y)),abs(q.z));
  if(edge>=1.) return else_;
  q=q*.5+.5;
  q.z-=.0016;
#ifdef FRAGMENT
  float s=1./float(textureSize(stems,0).x), lit=.5*tap(stems,q,s)+.5*tap(stems,q,s*3.);
#else
  float lit=texture(stems,q);
#endif
  return mix(lit,else_,smoothstep(.72,.98,edge));
}`

/** What moves it: the wind that goes over the land in waves, he who has just been there, and a bell. */
export const MOVED = `
uniform highp sampler2D stir;       // stir.ts: which way it is pushed, and how flat it lies
uniform vec3 stirAt;          // one over its side in metres, half a point of it, and 1 if there is any
uniform vec4 rungs[${RUNGS}];       // where a bell has rung, seconds ago, how loud (0: none)
vec4 stirred(vec2 p){
  vec2 u=(p-foot.xz)*stirAt.x;
  if(stirAt.z<.5||max(abs(u.x),abs(u.y))>.48) return vec4(0.);
  return textureLod(stir,p*stirAt.x+stirAt.y,0.)*(1.-smoothstep(.4,.48,max(abs(u.x),abs(u.y))));
}
/**
 * How far the wind lays it over there, and which way. Long and slow, and over that small gusts, each a patch a wheel or two across that runs over the meadow at ${RIPPLES} metres a second: whatever stands together goes down together and comes up again, as water does. \`own\` makes one a little later and a little less limp
 * than its neighbour, and never more: when each flower shook for itself a field was a crowd (an art director, 2027-01-01).
 */
vec2 blown(vec2 p, float own, float late){
  const vec2 W=vec2(.84,.54);
  float gust=gusts(p), t=time-own*.09-late;
  vec2 q=p-W*${RIPPLES}.*t;
  float patch_=smoothstep(.3,.82,textureLod(marks,vec3(q/36.,${BLOTS}.),0.).g), swings=sin(dot(p,W)*1.1-t*5.2);
  return (W*(.05+.5*gust+(patch_-.3)*(.17+.28*gust)*(.85+.3*own))+(W*.6+vec2(-W.y,W.x)*.8)*swings*patch_*(.018+.035*gust))*keyWind.w+windHere(p)*.09;
}
vec2 blown(vec2 p, float own){ return blown(p,own,0.); }
vec2 rung_(vec2 p){
  vec2 sum=vec2(0.);
  for(int i=0;i<${RUNGS};i++){
    vec4 r=rungs[i];
    if(r.w<=0.) break;
    vec2 d=p-r.xy;
    float far=length(d), k=(r.z*${RUNS}.-far)/5.;
    if(k<-1.||k>4.) continue;
    sum+=d/max(far,1.)*r.w*sin(k*3.1416)*exp(-max(k,0.)*.9)*smoothstep(-1.,0.,k)*exp(-far*.006);
  }
  return sum;
}
/**
 * One must never lose sight of him: on the line from the eye to him it lies down, to both sides. xy: away from that line; z: how much.
 */
vec3 sight(vec2 p){
  if(heart.w<.5) return vec3(0.);
  vec2 a=eye.xz, d=heart.xz-a;
  float l=max(dot(d,d),.01), t=dot(p-a,d)/l;
  vec2 q=p-a-d*clamp(t,0.,1.);
  float far=length(q), wide=mix(1.1,2.1,clamp(t,0.,1.));
  float k=(1.-smoothstep(wide*.5,wide*1.7,far))*(1.-smoothstep(.93,1.12,t))*(1.-smoothstep(26.,40.,sqrt(l)));
  return vec3(q/max(far,.15)*k,k);
}
/**
 * And beyond him, as the lens sees it: a head that stands there stuck out of his helmet, and its petals from behind his ear (two of 44 pictures, 2027-01-01). How much what is at P has to lie down so that only grass is behind his own.
 * What stands much farther behind him is a field and no head, and he stands out before it.
 */
float behind(vec3 P){
  if(heart.w<.5) return 0.;
  vec3 u=heart.xyz-eye, v=P-eye;
  float t=dot(v,u)/max(dot(u,u),.01);
  // Where it would be if it were as near as he is: so far beside him, and so high over his middle.
  vec3 off=v/max(t,.05)-u;
  return (1.-smoothstep(1.3,2.2,length(off.xz)))*smoothstep(-1.2,-.2,off.y)*smoothstep(1.02,1.14,t)*(1.-smoothstep(1.7,2.6,t));
}
/**
 * And whatever still hangs over that line from the side, point by point (from Codex's meadow, 2026-12-31): between the eye and him nothing is higher than the line from the eye to the foot of his wheel. \`y\`: the ground there.
 */
vec3 cleared(vec3 P, float y){
  if(heart.w<.5) return P;
  vec2 a=eye.xz, d=foot.xz-a;
  float l=max(dot(d,d),.01), v=dot(P.xz-a,d)/l, u=clamp(v,0.,1.);
  float wide=mix(.75,1.75,u), k=(1.-smoothstep(wide,wide*1.75,length(P.xz-a-d*v)))*(1.-smoothstep(1.02,1.3,v))*step(-.1,v)*(1.-smoothstep(26.,40.,sqrt(l)));
  P.y=mix(P.y,min(P.y,max(y+.06,mix(eye.y,foot.y,u)-.25)),k);
  return P;
}`
