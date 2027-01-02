// The flowers of the alp, the grasses in ear, clover leaves and moss: each a small net (alp/flora/plants.ts) that stands wherever the picture of what grows says so, bends in the wind along its stalk, and looks to the sun.
import { AIR } from '../light'
import { COMMON } from '../shade'
import { BLOTS } from '../marks'
import { HANGS } from '../../alp/flora/leafage'
import { TRUMPET } from '../../alp/flora/plants'
import { LEAFLIGHT, PLACED } from './blades'

/** A stalk that is held at its foot, `t` of the way up: where it is from there, which way it goes (T), and which way its plant is turned. Asks for PLACED before it. */
export const STEMMED = `
vec3 stemmed(vec2 at, vec4 r, vec4 k, float tall, float limp, float t, vec4 st, vec3 seen, out vec2 way, out vec3 T){
  float turn=r.w*6.2832, own=k.x, flat_=clamp(st.z,0.,1.)*.9;
  way=vec2(cos(turn),sin(turn));
  vec2 lean=way*(.05+.16*k.z*k.z)+((blown(at,own)+rung_(at))*.62+st.xy*1.2+seen.xy*.6)*limp;
  lean/=max(1.,length(lean)*.8);
  float t2=t*t, l2=dot(lean,lean);
  T=vec3(lean.x*2.*t,max((1.-1.14*l2*t2)*(1.-flat_),.05),lean.y*2.*t);
  T/=length(T);
  return vec3(lean.x*t2,(t-.38*l2*t2*t)*(1.-flat_),lean.y*t2)*tall;
}
/** How much of itself a plant stands up, whose head would be there: less where that would hang over the line to him, or look out from behind his own. The stalk asks it and whatever sits on it (fluff.ts): when each had its own rule, the ball of a clock hung in the sky and its stalk lay in the grass. */
float bows(vec2 at, float y, vec3 head){
  if(heart.w<.5||length(at-eye.xz)>=30.) return 1.;
  vec3 foot_=vec3(at.x,y,at.y);
  return mix(1.,.3,max(max(sight(at+head.xz).z,sight(at+head.xz*.4).z),max(behind(foot_+head),behind(foot_+head*.7))));
}`

/** For whoever has a surface in its surface: veins, furrows, creases. Only in a fragment. */
export const PRESSED = `
/** What is pressed up by \`h\` metres at each point, as the light sees it: from how that goes from one point of the picture to the next. */
vec3 pressed(vec3 n, vec3 P, float h){
  vec3 dx=dFdx(P), dy=dFdy(P), a=cross(dy,n), b=cross(n,dx);
  float det=dot(dx,a);
  n=abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b);
  return n/max(length(n),1e-9);
}`

/** How old a daisy is, 0 to 1, by the dice of its plant, and whether it has had its time: the vertex asks it for its petals, the fragment for its heart. */
const AGED = `
float aged(float own){ return fract(own*13.71); }
float spent(float own){ return smoothstep(.9,.93,aged(own)); }`

const f = (v: number): string => v.toFixed(4)
/**
 * How far a gentian has got, by the dice of its plant: of seven two are buds, three are open, one nods away and one is over (an art director, 2027-01-02: "two buds, three open flowers, one nodding away and one spent"). x: how far it is shut, y: how far its head hangs, z: whether it has had its time.
 */
const AGES = `
vec3 ages(vec4 k){
  float a=fract(k.x*7.71+k.w*3.13);
  return a<.29?vec3(a<.16?1.:.82,0.,0.):a<.72?vec3(.12*k.y,0.,0.):a<.86?vec3(.1,1.,0.):vec3(.9,1.15,1.);
}
/** A trumpet that is shut: \`o\` a point of the open one, \`n\` which way it faces there, \`at\` across and along. Its five lobes go on up and are wound round each other into a point; of one that is over they are crumpled. */
void shuts(inout vec3 o,inout vec3 n,vec2 at,float much,float over,float own){
  float tube=min(at.y/${f(TRUMPET.mouth)},1.), free=max(at.y-${f(TRUMPET.mouth)},0.)/${f(1 - TRUMPET.mouth)}, r=length(o.xz), winds=free*(1.9-.7*over), a=atan(o.z,o.x)+winds*much;
  float mouth=${f((TRUMPET.long - 0.1) * TRUMPET.size)}, to=(free>0.?${f(0.19 * TRUMPET.size)}*pow(1.-free,.75):r)*mix(1.,.74,smoothstep(.15,.6,tube))*(1.+(.1+.16*over)*cos((at.x*5.+1.)*3.1416+free*2.)*smoothstep(.3,1.,tube));
  to*=1.+over*.3*sin(a*2.+own*40.)*free;
  vec3 way=vec3(cos(a),0.,sin(a)), shut=way*to+vec3(0.,mix(o.y,mouth+.2*free*(1.-.45*over),step(1e-4,free)),0.);
  o=mix(o,shut,much);
  // (Its inside is its front: one sees its back.)
  n=mix(n,-normalize(way+vec3(0.,.12+.6*free,0.)),much);
}`

export const BLOOM_VERTEX = `
layout(location=0) in vec4 pos;   // from the axis of its stalk, and how far up that is; 2: on the head
layout(location=1) in vec4 norm;  // which way it faces, what it is made of, and behind the point how high a branch lifts it (leafage.ts, CORNER)
layout(location=2) in vec4 tint;  // its colour, how much light goes through
layout(location=3) in vec2 lies;  // across and along; of the petals of a daisy and of a buttercup the how manieth it is, twice, before that
layout(location=4) in vec4 plant; // where it stands, and two dice of its own (alp/flora/stands.ts)
layout(location=5) in float opened; // 1, but while it comes up at somebody's door (alp/homes.ts)
uniform vec4 whose;   // how it stands: 0 a flower, a quarter: one of every age, 1 grass in ear, 2 something in the turf; how limp it is; from how far out its head folds up, and how far one does that is all but shut, in radians
uniform vec3 stands;  // how high, from and to; how much larger it is far off
uniform vec3 looks;   // up, to the sun, any way
${PLACED}
${STEMMED}
${AGED}
${AGES}
out vec4 P_m, N_t, C_a, Q_s;
out vec2 lies_;
flat out float own_;
void none(){ gl_Position=vec4(2.,2.,2.,1.); P_m=N_t=C_a=Q_s=vec4(0.); lies_=vec2(0.); own_=0.; }
void main(){
  vec2 at=plant.xy;
  vec4 r=roll(plant.zw*811.), k=roll(plant.wz*577.+3.), g=sown(at);
  float d=length(at-eye.xz), size=handed(d,r.z), px=DRAWN*d;
  if(size<.02||opened<.02) { none(); return; }
  float y=ground(at);
  vec2 b2=textureLod(bed,((at+lay.x)/lay.y+.5)/lay.z,0.).xy;
  if(dot(b2,b2)>.5||(whose.x<1.5&&d<.9)) { none(); return; }
  vec3 seen=sight(at);
  float stands_=size;
  float tall=mix(stands.x,stands.y,k.w), least_=whose.x>1.5?1.:tall;
  // In high grass they stand as high as that, or nobody would see them.
  if(whose.x<.5&&g.x>2.) tall=max(tall,min(g.x*mix(.9,1.12,k.w),tall*2.));
  if(whose.x>.5&&whose.x<1.5) tall*=clamp(g.x/7.2,.55,1.3);
  float full=tall;
  if(room(at,y)<min(least_,3.)) { none(); return; }
  // (An ear goes altogether, here and before the lens: what was left of it lay on the floor under him as small leaves.)
  bool ear_=whose.x>.5&&whose.x<1.5;
  size*=ear_?1.-smoothstep(.1,.7,seen.z):mix(1.,whose.x>1.5?.8:.24,seen.z);
  // None of them stands right before the lens, for from a metre a daisy is as large as he is; and the nearer one is to it the lower it is, so that in the picture none reaches over the middle of his wheel: what is large and soft there stands in a lower corner. An ear is no beauty from so near, and goes.
  size*=whose.x<.5?mix(.12,1.,smoothstep(2.2,9.,d)):ear_?smoothstep(3.,5.5+.5*tall,d):smoothstep(.9,2.8,d);
  // A flower that has become as small as a fifth of itself goes too: what was left of a poppy lay in the turf before the lens as a red scrap.
  if(whose.x<.5) size*=smoothstep(.15,.36,size);
  if(whose.x<1.5&&size<.04) { none(); return; }
  if(whose.x<.5&&heart.w>.5) tall=mix(min(tall,max(1.5,eye.y-y+(mix(foot.y,heart.y,.35)-eye.y)*d/max(length(heart.xz-eye.xz),1.))),tall,smoothstep(5.,13.,d));
  tall*=(whose.x>1.5?1.:size)*opened;
  // But it floats on the turf there, and does not go down into it: blades had come through its petals.
  if(whose.x<.5) tall=max(tall,min(full,min(g.x,1.2)*1.02+.22)*smoothstep(1.2,3.,d)*(1.-seen.z)*stands_*opened);
  // What branches off is as much shorter as its stalk is: a poppy's bud had stood before her heart.
  float part=floor(norm.w), hangs=fract(norm.w)*${2 * HANGS}., lifted=hangs*(whose.x>1.5?0.:1.-tall/max(full,.01));
  float t=min(pos.w,1.), limp=whose.y*(whose.x>.5?1.25:1.);
  vec2 way;
  float bowed=1.;
  vec3 T, stem=stemmed(at,r,k,tall,limp,t,stirred(at),seen,way,T);
  if(whose.x<1.5){
    vec2 w_;
    vec3 T_, head=stemmed(at,r,k,tall,limp,1.,stirred(at),seen,w_,T_);
    bowed=bows(at,y,head);
    // (An ear that would have to duck goes whole: pressed down into the turf its grains had lain there as yellow diamonds.)
    if(ear_&&bowed<.6) { none(); return; }
    stem*=bowed;
  }
  // One that nods has bent over along the upper half of its stalk, and its head goes on from there.
  vec3 age_=whose.x>.1&&whose.x<.5?ages(k):vec3(0.);
  // (At night they shut.)
  age_.x=max(age_.x,.8*moonlight);
  vec2 nods=vec2(cos(k.z*6.2832),sin(k.z*6.2832));
  if(age_.y>0.){
    float b_=max(t-.4,0.)/.6;
    stem+=vec3(nods.x,-.45*b_,nods.y)*b_*b_*.22*tall*age_.y*bowed;
    T+=vec3(nods.x,-.5*b_,nods.y)*b_*1.1*age_.y;
    T/=max(length(T),.1);
  }
  // What is heavy and sits at the end of something follows a gust an eighth of a second behind its stalk: so much it still leans the way the wind was then.
  bool heavy_=whose.x<.5&&(pos.w>1.5||hangs>0.);
  vec2 lags=heavy_?(blown(at,k.x,.12)-blown(at,k.x))*limp*1.3:vec2(0.);
  if(pos.w>1.5){
    // And its head looks where it likes.
    vec3 to=(T+vec3(lags.x,0.,lags.y))*looks.x+vec3(key.x,.15,key.z)*looks.y*(1.-.8*discNight.w)+vec3(k.z-.5,0.,r.x-.5)*looks.z*2.*(1.-.8*max(age_.x,age_.y));
    to=mix(to,vec3(nods.x,-.35*age_.y,nods.y),min(age_.y*.8,.95));
    T=to/max(length(to),.1);
  }
  vec3 A=vec3(way.x,0.,way.y);
  A=A-T*dot(A,T);
  A/=max(length(A),.05);
  vec3 B=cross(A,T), o=pos.xyz, faces_=norm.xyz, worn_=vec3(1.);
  vec2 on_leaf=lies;
  // No three neighbours are the same (two art directors, 2027-01-01: "the same folded cup a hundred times"), near by or from afar, for all three nets ask the same dice. Whatever branches off at one height stands where it likes round the stalk, and is as large as it likes.
  if(whose.x<1.5&&pos.w<=1.&&(hangs>0.||part==2.)){
    vec2 dice_=fract(sin(vec2(pos.w*91.7+k.x*57.3,pos.w*47.1+k.x*131.9))*4375.85);
    float a=(dice_.x-.5)*2.6, c_=cos(a), s_=sin(a), large_=mix(.72,1.12,dice_.y);
    mat2 about_=mat2(c_,s_,-s_,c_);
    o.xz=about_*o.xz;
    faces_.xz=about_*faces_.xz;
    // And a bell has opened as far as it has got.
    if(part==11.) o+=faces_*smoothstep(.25,.95,lies.y)*(fract(dice_.y*7.3)-.45)*.075;
    // (And one in seven is not there: so each stalk has an outline of its own.)
    if(whose.x<.5&&dice_.y<.14) large_=0.;
    o*=large_;
    lifted*=large_;
  }
  // And of the heads some are half open, a few all but shut, and of daisies one in twelve has had its time: its petals hang, brown at their ends, and some of them are gone.
  bool ray_=part==7.;
  float fades=pos.w>1.5&&whose.w>0.&&(ray_||part==3.||part==1.)?spent(k.x):0., l_=length(o.xz), past_=l_-whose.z, fold_=mix(whose.w*smoothstep(.58,.97,fract(k.x*7.71+k.w*3.13)),-.8,fades);
  if(ray_||part==9.){
    // No petal is like the next, and none like the one in its place in the next plant.
    float nth_=floor(lies.y*.5);
    vec2 p_=fract(sin(vec2(nth_*12.99+k.x*78.23+pos.w*3.1,nth_*39.35+k.z*27.17+pos.w*5.3))*4375.85);
    on_leaf.y-=2.*nth_;
    if(ray_){
      o*=p_.x<.05+.3*fades?0.:1.-.22*fades*p_.x;
      o.y+=max(l_-.07,0.)*((p_.y-.5)*.5-.12*step(.9,p_.y));
      worn_=mix(vec3(1.),vec3(.72,.55,.38),fades*(.35+.65*on_leaf.y*p_.y));
    }else o.xz*=p_.x<.03&&pos.w>1.5?0.:1.+.16*(p_.y-.5)*on_leaf.y;
  }
  // The heart of a young one is flat, that of an old one a cone.
  if(part==3.&&whose.w>0.) o.y*=mix(mix(.5,1.,smoothstep(.3,.45,aged(k.x))),1.4,fades);
  // At night all of them are half shut, each as far as it likes, but those that have had their time.
  if(moonlight>0.) fold_=mix(max(fold_,whose.w*moonlight*mix(.5,.95,fract(k.x*3.37+k.w*5.19))),fold_,fades);
  if(pos.w>1.5&&past_>0.&&fold_!=0.){
    vec2 e=o.xz/l_;
    // (One side of it is ahead of the other, or it is a shuttlecock.)
    fold_*=1.+.28*sin(atan(e.y,e.x)*2.+k.z*6.28)+.12*sin(atan(e.y,e.x)*7.+k.x*40.);
    vec2 cs=vec2(cos(fold_),sin(fold_));
    float n_=dot(faces_.xz,e);
    o+=vec3(e.x*(cs.x-1.),cs.y,e.y*(cs.x-1.))*past_;
    faces_=vec3(faces_.x+e.x*(n_*(cs.x-1.)-faces_.y*cs.y),n_*cs.y+faces_.y*cs.x,faces_.z+e.y*(n_*(cs.x-1.)-faces_.y*cs.y));
  }
  if(part==6.&&age_.x>0.){
    shuts(o,faces_,lies,age_.x,age_.z,k.x);
    // (A bud is not as large yet, and greener; and one that is over has gone brown from its lobes down.)
    o*=mix(1.,.8,age_.x*(1.-age_.z)*(1.-moonlight));
    worn_=mix(mix(vec3(1.),vec3(.86,.98,.8),age_.x*(1.-moonlight)),vec3(3.5,2.3,.85)*mix(1.,.8,lies.y),age_.z*smoothstep(.05,.6,lies.y));
  }
  // Nothing is thinner than most of a pixel: a stalk as thin as it is would come and go as he rolls.
  float grows=(whose.x<.5?mix(.66,1.22,k.z):mix(.82,1.18,k.z))*mix(1.,stands.z,smoothstep(20.,70.,d));
  bool band=dot(norm.xyz,norm.xyz)<.01;
  if(band){
    // Seen from across the path a stalk is a band that turns to whoever looks.
    vec3 to=eye-vec3(at.x,y,at.y)-stem;
    A=cross(T,to);
    A/=max(length(A),.01);
    B=vec3(0.);
    o.x=sign(o.x)*max(abs(o.x),px*(again.z>.5?.7:.5));
  }else{
    // All of it grows by the same: when only the heads did, those on branches sat beside them (an art director: "heads apparently separated from their stalks", 2027-01-01).
    o.y-=lifted;
    o*=grows*(ear_?smoothstep(.6,.95,bowed):mix(.55,1.,bowed))*smoothstep(0.,.9,opened);
    // What stands in the turf is as high as that: where it is short, at the rim, clover had hung over it on stalks too thin to see.
    if(whose.x>1.5&&tint.a>.05) o.y*=mix(.42,1.,smoothstep(.3,.75,g.x));
    if(part<.5&&hangs==0.) o.xz*=max(1.,px*(again.z>.5?.7:.55)/max(length(o.xz),.004));
  }
  if(whose.x>1.5) o*=size*mix(.75,1.3,k.w);
  vec3 P=vec3(at.x,y-.02,at.y)+stem+A*o.x+T*o.y+B*o.z;
  if(heavy_&&pos.w<=1.) P.xz+=lags*max(hangs-pos.y,0.);
  vec3 N=band?eye-P:A*faces_.x+T*faces_.y+B*faces_.z;
  // What hangs over the line to him goes down with the piece of the stalk it sits on, and keeps its shape: point by point a flower was torn like wet cloth.
  if(whose.x<1.5){ vec3 on_=vec3(at.x,y-.02,at.y)+stem; P+=cleared(on_,y)-on_; }
#ifdef DARK
  P_m=N_t=C_a=Q_s=vec4(0.); lies_=vec2(0.); own_=0.;
  gl_Position=vp*vec4(P,1.);
  return;
#else
  float up=P.y-y, over_=max(g.x*.9-up,0.);
  float through=mix(through_(P.xz,up,b2),1.,whose.x<.5?.25*step(.95,t):0.);
  if(whose.x>1.5) through=stemmy(P+key*.2,flecks(at,through));
  else through*=mix(.62,1.,stemmy(P+key*.55,.8));
  float sun=through*sunbeam(P+vec3(0.,.06,0.),vec3(0.,1.,0.)), side_, calm=quiet(P,side_);
  // It lies in the same patches as the grass it stands in, and behind him in the same quiet; a flower less than an ear, for it is there to be seen.
  sun*=mix(mix(1.,patchy(patched(at,gusts(at),d)),whose.x<.5?.35:.9),whose.x<.5?.72:.26,calm);
  if(discNight.w>.02) sun*=1.-GRASS_DUSK*.6*afterglow-moonlight*(1.-GRASS_MOON.w);
  P_m=vec4(P,part);
  N_t=vec4(N,tint.a);
  // No two of a field are alike, and those that stand lower stand in the shade of the others: one even colour had been a cloth.
  // (White has no shades of its own: they had made it mauve and grey.)
  float one_=whose.x<.5?1.:0., much_=one_*smoothstep(.1,.35,max(tint.r,max(tint.g,tint.b))-min(tint.r,min(tint.g,tint.b)));
  C_a=vec4(tint.rgb*worn_*(1.+(k.x-.5)*mix(mix(.22,.1,one_),.3,much_))*(1.+(vec3(r.x,k.z,r.y)-.5)*mix(mix(.1,.02,one_),.17,much_))*mix(1.,mix(mix(.92,.72,much_),1.08,k.w),one_),under_(over_,1.)*(whose.x>1.5?.9:1.));
  Q_s=vec4(pos.xyz,sun);
  lies_=on_leaf;
  own_=k.x;
  gl_Position=vp*vec4(P,1.);
#endif
}`

export const BLOOM_FRAGMENT = `
${AIR}
in vec4 P_m, N_t, C_a, Q_s;
in vec2 lies_;
flat in float own_;
out vec4 color;
${COMMON}
${LEAFLIGHT}
${PRESSED}
${AGED}
/** A crease: sharp along the top, and soft between two of them. */
float creased(vec2 p){ return 1.-abs(textureLod(marks,vec3(p,${BLOTS}.),0.).b-.5)*2.6; }
void main(){
  vec3 P=P_m.xyz, way=P-eye, c=C_a.rgb, n=N_t.xyz;
  float far=length(way), px=sizes.z*far, m=floor(P_m.w+.5), thin=N_t.w, wax=.05;
  way/=max(far,.001);
  n/=max(length(n),1e-3);
  // Which side one sees: of a trumpet, a petal and a leaf the inside or the upper one, of a bell the outside.
  bool front_=dot(n,way)<0., ray_=m==7., silk_=m==8., gloss_=m==9., bell_=m==11., petal_=m==1.||m==6.||ray_||silk_||gloss_;
  if(!front_) n=-n;
  float near_=1.-smoothstep(.003,.014,px), u=lies_.x, v=lies_.y, high=0.;
  if(m==6.){
    // A gentian: indigo down in its throat, with specks as green as moss; outside a stripe of bronze up the keel of each lobe; a fold between two of them, and a little sky on its edge. And no two are of one blue: some have more violet in them.
    float s=abs(mod(u*5.+11.,2.)-1.), by=1.-smoothstep(.008,.04,px);
    c*=mix(vec3(.84,1.,.98),vec3(1.42,.94,1.),own_);
    c*=1.-(.34*smoothstep(.7,1.,s)+.14*(1.-smoothstep(0.,.1,s))*by)*smoothstep(.15,.45,v)*(1.-.5*smoothstep(.8,1.,v));
    if(front_){
      vec2 w=vec2(u*26.,v*19.), i=floor(w);
      vec3 h=fract(sin(vec3(dot(i,vec2(12.99,78.23)),dot(i,vec2(39.35,11.13)),dot(i,vec2(73.16,52.24))))*43758.55);
      float speck=(1.-smoothstep(.16,.3,length(fract(w)-.3-.4*h.xy)))*step(.35,h.z)*smoothstep(.2,.36,v)*(1.-smoothstep(.56,.7,v));
      // (And over its mouth a ring where the light gets in, paler than its lips: a dark hole had been a star on a cone.)
      c=mix(c,vec3(.44,.53,.84),.36*smoothstep(.46,.58,v)*(1.-smoothstep(.6,.74,v)));
      // The deeper one looks into it the darker it is.
      c=mix(c,vec3(.13,.13,.3),.82*(1.-smoothstep(.3,.56,v)));
      c=mix(c,vec3(.37,.48,.26),speck*.7*near_);
    }else c=mix(c,vec3(.25,.29,.25),.62*(1.-smoothstep(.1,.45,s))*(1.-smoothstep(.42,.72,v)));
    c=mix(c,vec3(.5,.5,.83),.7*smoothstep(.86,1.,v)*(1.-smoothstep(.75,.95,s)));
    c*=1.+by*.1*cos(u*157.+v*3.);
    high=.0022*cos(s*9.4)*smoothstep(.5,.7,v)*(front_?1.:-1.);
  }else if(bell_){
    // A cup: its body blue, its lip and the edge of each lobe lit, and the deeper one looks into it the darker it is.
    float five=abs(mod(u*5.+11.,2.)-1.), lip=smoothstep(.8,1.,v), veins=smoothstep(.5,1.,cos((five*6.-v*2.2)*3.1416));
    c*=mix(vec3(1.),vec3(1.16,1.15,1.1),lip);
    if(!front_) c*=mix(vec3(.7,.68,.76),vec3(.96),smoothstep(.25,.9,v));
    c*=1.-near_*(.12*(1.-smoothstep(.0,.18,five))+.05*veins)*smoothstep(.05,.3,v);
    high=.006*(1.-smoothstep(0.,.22,five))*(front_?1.:-1.)+.0008*veins;
  }else if(ray_){
    // Two furrows run down a daisy's petal. Its underside is as pale a green as the cup that held it.
    high=.0042*cos(u*9.4)*smoothstep(.04,.3,v)*(1.-smoothstep(.86,1.,v))*(front_?1.:-1.);
    c*=1.-near_*.05*(.5-.5*cos(u*9.4));
    if(!front_) c*=vec3(.9,.92,.86);
  }else if(silk_){
    // A poppy has lain crumpled in its bud, and nobody has ironed it: fine pleats from its foot to its rim, and across them creases that catch the light.
    vec2 w=vec2(u*.5,v*.3)+own_*7.3;
    float folds=.5*sin(u*29.+2.2*sin(v*4.+own_*9.))+.3*sin(u*57.-v*5.), crumple=creased(w*vec2(.34,.3))*.65+creased(w.yx*.71+.31)*.35;
    high=(.0042*folds+.017*crumple)*smoothstep(.05,.5,v)*(front_?1.:-1.);
    c*=1.+near_*(.1*folds-.16*(1.-crumple))*smoothstep(.1,.4,v);
    wax=.11;
  }else if(gloss_){
    high=.0008*(cos(u*21.+v*1.5)+.6*cos(u*37.))*smoothstep(.1,.4,v)*(front_?1.:-.35);
    // Within it is varnished, outside it is not.
    wax=front_?.62*smoothstep(.2,.45,v):.06;
    if(!front_) c*=mix(vec3(.84,.88,.7),vec3(1.,1.,.94),smoothstep(0.,.6,v))*(1.-.045*near_*smoothstep(.5,1.,cos(u*19.)));
  }else if(m==2.&&thin>.3){
    // A leaf is pressed up between its veins. Above they lie in it, below they stand out of it, and there it is paler and has no shine.
    float rib=1.-smoothstep(.02,.1,abs(u)), at=(v*2.2-abs(u)*.8)*26., veins=smoothstep(.66,1.,cos(at))*(1.-smoothstep(.7,2.,fwidth(at)));
    high=-(.007*rib+.0034*veins);
    c*=1.+near_*(.24*rib+.1*veins-.05);
    wax=.15;
    if(!front_){ c=mix(c,vec3(bright(c))*vec3(.96,1.06,.88),.34)*1.1; wax=.03; }
  }else if(m==1.){
    // Fine folds run along a petal, and near its foot it is thicker.
    float f=cos(u*25.+v*1.5)*.5+cos(u*47.+1.-v*2.)*.3;
    c*=1.+near_*.13*f*(1.-.5*v);
    thin*=mix(1.,mix(.75,1.,smoothstep(0.,.4,v)),near_);
  }else if(m==3.){
    // Hundreds of small flowers, in the two spirals they stand in. They open from the rim inwards: of a young one only a ring is open and its middle is green and tight, of the next all but a few, and of an old one nothing is left but its seeds. (One pattern, as even as the holes of a loudspeaker, had been stamped into every one: two art directors, 2027-01-02.)
    float age_=aged(own_), old_=spent(own_), a=atan(Q_s.z,Q_s.x), q=sqrt(max(1.-v,0.))*9., rough_=textureLod(marks,vec3(Q_s.xz*2.3+own_*7.1,${BLOTS}.),0.).g-.5;
    vec2 w=vec2(a*13./6.2832+q,a*21./6.2832-q), i=floor(w), o=fract(w)-.5;
    float h=fract(sin(dot(i,vec2(12.99,78.23))+own_*9.)*4375.85), open_=max(smoothstep(-.1,.1,1.-v-mix(.74,.16,smoothstep(.3,.5,age_))+rough_*.35+(h-.5)*.16),old_);
    o+=(vec2(h,fract(h*7.7))-.5)*.34*open_;
    float dot_=1.-smoothstep(.12,mix(.42,.6,h*open_),length(o));
    c*=mix(vec3(.84,.9,.62),mix(vec3(1.08,1.,.86),vec3(.74,.6,.75),old_),open_)*(1.+.5*rough_)*mix(.66,1.,smoothstep(0.,.22,v));
    c*=mix(1.,mix(mix(.8,.62,open_),mix(1.06,1.24,open_),dot_)*mix(1.,.8+.4*h,open_),near_);
    n=normalize(n+near_*(1.-dot_)*mix(.25,.55,open_)*vec3(o.x,0.,o.y));
  }else if(near_>0.&&m==5.){
    float a=atan(Q_s.z,Q_s.x), dot_=length(fract(vec2(a*16./6.2832+floor(v*34.)*.5,v*34.))-.5);
    c*=mix(1.,mix(1.1,.86,smoothstep(.15,.6,dot_)),near_);
  }
  n=pressed(n,P,high*near_);
  if(dot(n,way)>0.) n-=way*dot(n,way)*1.02;
  n/=max(length(n),1e-3);
  if(m==0.) wax=.1;
  // A leaf is thicker than a petal and than a blade: the sun makes its edge light, and never all of it, as if a lamp stood in it.
  if(m==2.) thin*=.42;
  vec3 l=lin(c);
  // A green thing lets yellow green through, a petal its own colour, only deeper.
  // White silk against the sun is not white but a lit grey, and dark where one petal lies on the next: near its foot.
  vec3 gone=silk_?l*vec3(1.6,.95,.9)*mix(.45,1.,smoothstep(.1,.5,v)):bell_?l*vec3(1.1,.98,1.05)*mix(.68,1.1,smoothstep(.1,.9,v)):petal_?l*mix(vec3(1.),l/max(max(l.r,max(l.g,l.b)),.02),.45)*mix(.45,.72,smoothstep(.1,.75,v)):sieved(l);
  if(petal_){
    l*=mix(.66,.94,smoothstep(0.,.55,v))*(m==1.||ray_?1.-.12*u*u:1.);
    // However red it is, some of the other light comes through: pure red has no folds and no form.
    float most=max(gone.r,max(gone.g,gone.b));
    // White silk in front of the sun is a lit cloth, also from below.
    gone*=1.+.55*smoothstep(.5,.75,min(gone.r,min(gone.g,gone.b))/max(most,.001));
    gone=mix(gone,vec3(most),.045)*mix(1.,.85,smoothstep(.75,1.,1.-min(gone.g,gone.b)/max(most,.001))*step(gone.b,gone.r));
    // (One looks at the backs of half a field, for they look to the sun: it comes through them, or they are dead leaves.)
    if(ray_) gone*=1.75;
    // Nor is a blue one a lamp.
    if(m==6.) gone=mix(gone,vec3(bright(gone)),.22)*mix(.45,.9,smoothstep(.45,.95,v));
  }
  vec3 own=l, through=gone*thin;
  flamesAt(P);
  vec3 lit=leafed(l,gone,n,way,Q_s.w,C_a.a,thin,wax);
  if(m==4.){
    // Hairs and spikelets: against the sun they burn, whatever way they lie.
    float s=max(dot(way,key),0.);
    lit+=l*glow*Q_s.w*(.16+1.5*s*s*s*s*s*s);
  }
  // White stays white by day: in the low sun a field of daisies had been custard. Of the colour of the light it keeps a third, and nearly all of it while the sun comes up or goes down (the lead, 2027-01-01).
  if(petal_){
    float white_=smoothstep(.6,.82,min(l.r,min(l.g,l.b))/max(max(l.r,max(l.g,l.b)),.001));
    lit=mix(lit,bright(lit)*mix(vec3(1.02,1.,.95),glow/max(bright(glow),.001),mix(.85,.3,smoothstep(.56,.74,glow.b/max(glow.r,.001)))),.85*white_);
  }
  // A buttercup seen from below is a lit shade and no scrap of tin: the sky over it comes through.
  if(gloss_&&!front_) lit+=gone*airAt(vec3(way.x,max(way.y,.25),way.z))*.8*C_a.a;
  // When the sun has gone all the light is blue, and a blue flower threw back every bit of it: a field of them shone as if each had a lamp in it. It is as dark as the grass it stands in, and greyer.
  float blue_=smoothstep(.1,.5,1.-l.g/max(l.b,1e-3)), dusk_=(1.-smoothstep(.35,1.1,bright(glow)))*blue_;
  lit=mix(lit,bright(lit)*vec3(.95,.97,1.2),.35*dusk_)*(1.-.5*dusk_);
  // And as the sun goes down it goes out of them before that, where none of it falls any more: in the evening gentians had been as loud as at noon (an art director, 2027-01-02).
  float late=max(1.-smoothstep(.37,.5,glow.b/max(glow.r,.001)),1.-smoothstep(.35,1.1,bright(glow)))*(1.-moonlight)*(1.-.75*Q_s.w);
  if(m==6.) lit=mix(lit,bright(lit)*vec3(1.05,.88,2.1),.62*late);
  if(bell_) lit=mix(lit,bright(lit)*vec3(1.2,.88,1.75),.45*late);
  // (But a stalk is still to be seen then, or the heads hang in the air over dark grass.)
  if(m==0.&&thin>.3) lit*=1.+.7*late;
  // Towards the sun its lips are thin, and light as the sky.
  if(m==6.){ float into=max(dot(way,key),0.); lit+=glow*vec3(.2,.185,.46)*Q_s.w*smoothstep(.72,1.,v)*(.1+.9*into*into); }
  // But the sky behind it still comes through where it is thin: a bell has a dark heart and a rim of light, the more the more of the sky stands behind it. (Two hundred of them had been one flat blue.)
  if(bell_||m==6.) lit+=l*vec3(1.5,1.3,1.15)*alpSky(normalize(vec3(way.x,max(way.y,.04),way.z)))*dusk_*(1.-.8*moonlight)*mix(.12,.9,smoothstep(.35,1.,v))*mix(.55,1.3,fract(own_*5.3))*(front_?1.:.6);
  if(moonlight>0.){
    float pale=dot(lit,vec3(.048,.82,.096));
    vec3 blue=pale*vec3(.61,.84,1.23);
    if(petal_) blue+=lit.r*vec3(.064,.004,.007);
    // White is the lightest thing there is in a meadow, by the moon too: as grey as the grass it had been cut from the same tin.
    if(petal_) blue*=1.+.5*smoothstep(.5,.75,min(l.r,min(l.g,l.b))/max(max(l.r,max(l.g,l.b)),.001));
    // (A daisy has a yellow heart by the moon too: grey to the heart they had been cut out of tin.)
    if(m==3.) blue=mix(blue,bright(lit)*vec3(1.3,1.,.46),.85);
    lit=mix(lit,blue,moonlight*(1.-.7*colours_));
  }
  // (And the blue of the moon goes from it there, as from the grass: what is blue itself had stayed cold in the middle of the gold.)
  if(lamps_>0.) lit=lit*(1.-.65*colours_*moonlight)+lanterned(own,through,n)*(.4+.6*C_a.a);
  color=vec4(packed(hazy(lit,far,way,P.y)),SWAYS);
}`
