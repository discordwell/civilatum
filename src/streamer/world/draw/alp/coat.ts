// His coat, as it grows. For any point of him: which way the hair lies there, how long it is, how far it stands off, and what colour. The same is asked by the locks that lie on him (below) and by the skin under them
// (he.ts), so that the one goes on where the other ends. And the locks themselves: ribbons of a few hairs each, turned to whoever looks, lit where they stand.
import { fitted } from '../fit'
import { cloth as c } from '../sculpt'
import { COMMON } from '../shade'

/** Hairs side by side on one lock. */
export const STRANDS = 4

/** What goes from the corners of him to the points of the picture. Of a lock \`Q\` is nothing, \`D\` the light of the sky where it stands, \`strand\` its colour and how much sun it has. */
export const PORTS = `
PORT vec3 P,N,Q,D,comb,fluff;
PORT vec4 detail,strand;
flat PORT int K;
flat PORT vec4 face, mood; // mood: red in the face, stars before his eyes, the tick, how much the farther eye it is
flat PORT vec4 looks_, lid_, sill_; // of an eye: where it looks, the plane of the upper lid and of the lower one; and in the fourth numbers how far the light in it has gone, and how far the upper lid is bowed
`

export const SHADED = `
/** Somebody holds a sheet of white paper beside whoever lights a film for him: in the shade there is a little of the warm sun on him after all, and one always sees his face. Where the sun is it does nothing. */
vec3 shaded(vec3 n,float sun){
  // So much of it, whatever the hour and the shade and however much light the film gets, that his white is white: lit by the sky alone it had been brown, and nobody saw him laugh in the shade (an art director, 2027-01-01).
  // And where everything is red and gold it has to be whiter than white to look it.
  vec3 hue=vec3(1.,.93,.82)*mix(1.,bright(glow)/max(glow.b,.05),.3)*vec3(.86,.97,1.14)*mix(1.,.68,discNight.w)/film.x;
  vec3 card=hue*(.3+.7*smoothstep(-.4,.95,dot(n,lantern.xyz)))*(1.-.88*sun*smoothstep(-.15,.4,dot(n,key)));
  vec3 open_=vec3(.11,.145,.2)*(.25+.75*smoothstep(-.6,1.,dot(n,key)+n.y*.6));
  return mix(card,open_,smoothstep(.12,.55,discNight.w));
}
/** How much of that his cheese and what sticks to it get: as much as there is sky. In the cellar there is next to none, in the hen house little, and there he alone is seen in the dark. */
float lent(vec4 r){ return mix(.12,1.,smoothstep(.06,.15,bright(shade)*film.x))*mix(.25,1.,smoothstep(.4,.8,r.a)); }
`

export const COAT = `
uniform vec4 upon;     // what is on him: wet, dusty, sawdust, snow, 0 to 1 each (worn.ts)
struct Fur{ vec3 way; float long_,lift,wide,cream; };
/** r: the place on him while he does nothing; n: which way the skin looks; along: how far down a limb; j: a number of its own, about 0. */
Fur furAt(vec3 r,vec3 n,float along,vec2 at,int b,float j){
  Fur h=Fur(vec3(-1.,0.,0.),.1,.42,.0084,0.);
  float z=abs(r.z), side=r.z<0.?-1.:1.;
  if(b==0&&(K==Face||K==Lid)){
    // Away from the tip of his nose, over the forehead and the cheeks, and there it hangs.
    h.way=r-vec3(.93,-.12,0.);
    // On cheeks, chin and jaw it is long, points out and down, and its ends stand apart: from below his jaw had been one pale plate (two art directors, 2027-01-01).
    float chin=1.-smoothstep(-.5,-.34,r.y), jowl=(1.-smoothstep(-.14,.08,r.y))*(1.-smoothstep(.42+.2*chin,.72+.2*chin,r.x));
    // And at the front of his chin it grows forward: combed back along the bone it lay there as flat as a plate (an art director, 2027-01-02).
    h.way.y-=.6*jowl;
    // (Short when his mouth is open: then it hangs over his chest.)
    float calls=clamp(face.z*1.6,0.,1.);
    h.way.x+=.9*chin*smoothstep(.34,.56,r.x)*(1.-calls);
    h.long_=mix(.13,.062,smoothstep(.22,.66,r.x))+(.14+.04*chin)*jowl+.05*(1.-jowl)*(1.-smoothstep(-.44,-.33,r.y));
    h.lift=mix(.17,.44,jowl)+.1*chin*jowl;
    // Round the eyes it is short and leaves them free.
    vec3 v=r-vec3(.5,.004,.367*side);
    float e=length(v*vec3(.55,1.,1.)), k=smoothstep(.17,.34,e);
    // But from his muzzle a short fringe comes over the edge of the ball: bare as it was it had cut the eye off like a plate (an art director, 2027-01-01).
    float fringe=smoothstep(.0,.12,v.x)*(1.-smoothstep(.02,.14,v.y));
    h.way=mix(v/max(e,.01)*1.2+h.way*.3,h.way,max(k,.8*fringe));
    h.long_*=mix(.2+.4*fringe,1.,k);
    h.lift*=mix(.5,1.,k);
    // Nothing hangs into his mouth.
    float lips=(1.-smoothstep(.03,.13,abs(r.y-LIP+.02)))*(1.-smoothstep(MOUTH*.95,MOUTH*1.35,z))*smoothstep(.3,.5,r.x);
    h.long_*=1.-.74*lips; h.lift*=1.-.6*lips;
    // Under the strap it is pressed down. What grows before it falls over its front edge, no two hairs as far: of the leather one sees half. Up to the helmet, where it is short, all of it.
    float off=r.x-.187+.117*r.y, press=smoothstep(-.1,-.045,off)*(1.-smoothstep(.01,.045,off))*step(r.y,.3);
    if(off>-.02&&r.y<.3) h.long_=mix(min(h.long_,max(.012,off*mix(1.,1.2,jowl)+mix(-.028,.06+.12*j,jowl))),h.long_,chin);
    press*=1.-chin;
    h.long_*=1.-.7*press; h.lift*=1.-.8*press;
    float snout=.065-r.y-.105*smoothstep(.14,.42,z)+j*.17;
    h.cream=smoothstep(-.05,.045,snout)*smoothstep(.03,.27,r.x+j*.13);
    // (His upper lids are of his forehead and not of his muzzle: cream as they were the moon made two eggs of them. The lower ones are of his cheek, until they meet.)
    // Shut, the lid is fur like the brow above it, and lies down over the lashes.
    if(K==Lid){ h.long_=max(h.long_,.055*smoothstep(.7,.95,face.x)); h.way=mix(h.way,vec3(.1,abs(along)>1.5?.6:-.9,.55*side),.7*smoothstep(.7,.95,face.x)); }
    if(K==Lid) h.cream=abs(along)>1.5?max(h.cream,.8)*(1.-smoothstep(.6,.9,face.x)):0.;
    h.wide=mix(.0078,.0052,max(smoothstep(.3,.66,r.x),1.-k));
  }else if(K==Collar){
    h.way=vec3(.12,-1.,0.); h.long_=.13; h.lift=.5; h.cream=smoothstep(.1,.24,r.x+j*.14);
  }else if(K==Coat){
    float front=smoothstep(.05,.34,r.x), low_=(1.-smoothstep(-.42,-.1,r.y));
    h.way=vec3(.22*front-.25*(1.-front)*low_,-1.,.12*side*low_);
    h.long_=mix(.12,.15,front)+.035*low_;
    h.lift=mix(.24,.42,front);
    h.cream=smoothstep(.16,.27,r.x+j*.13-r.y*.15);
  }else if(K==Wool){
    h.way=vec3(1.,0.,0.); h.long_=mix(.12,.05,clamp(along*.6,0.,1.)); h.lift=.24; h.wide=.0072;
  }else if(K==Ear){
    h.way=r-vec3(0.,-.36,b==2?.24:-.24);
    // On its rim no two of them are as long.
    float rim=smoothstep(.8,.95,at.x);
    h.long_=.03+rim*(.002+.034*(j+.5)*(j+.5)); h.lift=.24+.1*rim; h.wide=.0036+.002*rim;
    // And out of its root, before the hollow, stands a tuft of his coat.
    if(at.y>.5&&at.x<.9){ h.way=vec3(.45,1.,b==2?-.6:.6); h.long_=.24+.16*j; h.lift=.5+.3*j; h.wide=.0062; }
  }else if(K==Cord){
    h.way=vec3(1.,0.,0.); // His coat runs out onto it, lying along it, shorter and thinner the farther out, and no two hairs as far.
    h.long_=mix(.15,.034,smoothstep(2.6,6.4,along+j*1.6))*(1.-.4*smoothstep(8.,18.,along)); h.lift=.2+.4*smoothstep(4.4,7.,along); h.wide=mix(.0085,.0026,smoothstep(2.6,6.,along));
  }else if(K==Brow){
    h.way=vec3(-.25,.2,side); h.long_=.036; h.lift=.3; h.wide=.0042;
  }else{
    h.way=vec3(1.,0.,0.); h.long_=.026; h.lift=.16; h.wide=.004;
  }
  h.way-=n*dot(n,h.way);
  h.way/=max(length(h.way),1e-4);
  return h;
}
/** The fold in which his lips lie when they are shut: dark along the line, a hair of shadow under it, and a dent at each corner, where they go into his muzzle. */
float folds_(vec3 r,float still){
  float off=r.y-LIP, u=abs(r.z)/MOUTH, wide=off<0.?.03:.013, line=exp(-sq(off/wide))*(1.-smoothstep(.72,1.12,u)), dent=exp(-sq(off/.03)-sq((u-1.04)/.14));
  return 1.-still*step(.3,r.x)*(.42*line+.3*dent);
}
/** Hair as long as that stands in tufts: from a root to the middle of the one it belongs to, and a number of that one's own. */
vec4 tuft(vec3 r){
  vec3 at=r*9.+.45*sin(r.yzx*17.+1.3), cell=floor(at);
  vec3 dice=fract(sin(vec3(dot(cell,vec3(12.9,78.2,37.7)),dot(cell,vec3(39.3,11.1,83.2)),dot(cell,vec3(73.1,52.2,9.2))))*43758.5453);
  return vec4((cell+.5+(dice-.5)*.6-at)/9.,dice.x);
}
/** The colour of a hair, as light: the coat of a wood mouse, tawny, with darker ones among it and a darker back; cream below. \`own\`: which of all the hairs it is; \`along\`: how far down a limb. */
vec3 tawny(vec3 r,int b,float own,float cream,float along){
  float back=K==Coat?(1.-smoothstep(-.4,-.12,r.x))*(1.-.6*smoothstep(.1,.34,abs(r.z))):b==0&&K==Face?(1.-smoothstep(.02,.16,abs(r.z)))*smoothstep(.1,.3,r.y):0.;
  vec3 brown=mix(vec3(.31,.142,.05),vec3(.55,.29,.118),own);
  brown=mix(brown,vec3(.12,.058,.027),step(.9,own)*.12);
  brown*=1.-.34*back;
  if(K==Ear) brown=mix(brown,vec3(.6,.35,.19),.55);
  if(K==Brow) brown=mix(vec3(.045,.021,.011),vec3(.12,.06,.028),own);
  // Down the tail it is pale, and only light shows it: as dark as his coat it was stubble.
  if(K==Cord) brown=mix(brown,vec3(.66,.43,.33),.85*smoothstep(4.2,6.6,along));
  return mix(brown,mix(vec3(.78,.71,.6),vec3(.86,.82,.74),own),cream);
}
`

/** Whether there is hair at all, and how much of it, for the choice of the roots. (A lid is cut as large as a whole ball and made small only where it is drawn: of its surface a thirtieth counts.) */
const WOOL = new Map<number, number>([[c.Face, 1.25], [c.Coat, 1], [c.Collar, 1.25], [c.Wool, 1.25], [c.Ear, 2], [c.Lid, 0.22], [c.Brow, 5], [c.Cord, 0.8]])
/** How thick it stands: what is it, on which bone, where in that bone's frame, and how far along a limb or how far out on an ear. */
export function grown(kind: number, bone: number, x: number, y: number, z: number, along: number, over = 0): number {
  const much = WOOL.get(kind) ?? 0
  if (kind === c.Face) {
    // Nothing on his nose, nothing in his eyes, and what is under the helmet nobody sees.
    if (y > 0.36 || Math.hypot(x - 0.5, y, Math.abs(z) - 0.367) < 0.2) return 0
    // Round his eyes and on his muzzle it is short, and there are more of them.
    return much * (x > 0.5 || Math.hypot(x - 0.5, y, Math.abs(z) - 0.367) < 0.33 ? 2.1 : 1)
  }
  // On a lid it is short and stays off its edge.
  if (kind === c.Lid) return over < 0.3 ? 0 : much
  // Inside an ear is skin. On its rim there is some, and a tuft at its root, where it comes out of his head.
  if (kind === c.Ear) return over < 0.5 || along > 0.96 ? much : Math.hypot(y + 0.3, z * (bone === 2 ? -1 : 1) + 0.15) < 0.085 && along < 0.9 ? 0.8 : 0
  // Along the back of his tail it is short and fine, down to the tip.
  if (kind === c.Cord) return along < 4 ? much * 2.8 : along < 6.6 ? much * (2.8 - 0.9 * (along - 4)) : Math.cos(over * 2 * Math.PI) > 0.25 ? much * 1.3 : 0
  if (kind === c.Coat) return y > 0.46 ? 0 : much
  return much
}

const KNOWS = `
${COMMON}
${COAT}
uniform int locks;     // 1: what is drawn now are his locks
uniform float fewer;   // of all the locks there are this part is drawn, and each is so much broader
uniform float stiff;   // 1: each goes straight to its tip, and has no joint in its middle (skin.ts, \`combed\`); 0: it is bent
uniform vec4 breeze;   // the wind where he is, over the land: which way, how hard; how much dew there is
float some(float n){ return fract(sin(n*91.3458)*47453.5453); }
const vec3 DENT=vec3(.36,.42,-.5);
`

/** What was sewn is not there: an animal has no seam round its ears. And somebody has once dropped his helmet. */
const BARE = `
  if(K==Stitch||K==Seam||K==Patch) q*=0.;
  // His lips are no thread: they lie in the hair.
  // (But never thinner than a point of the picture: by night, and small, he had a tooth and no mouth. A stranger, 2027-01-02.)
  if(K==Thread){
    float px=pixelOf(f,transpose(mat3(f))*(eye-f[3].xyz));
    // Shut it is the line of his smile: in a shallow fold, and thinner towards both ends.
    q-=normalize(n)*mix(max(0.,.0092-.55*px),.0125-max(.0068,.62*px)*mix(.3,1.,sqrt(max(0.,1.-sq(point.z/MOUTH)))),stills());
    q.x-=.005*stills();
  }
  if(b==1&&(K==Hat||K==Badge)){
    vec3 to=q-DENT;
    float deep=.05*exp(-dot(to,to)/.034), more=.012*exp(-dot(q-vec3(-.3,.45,.42),q-vec3(-.3,.45,.42))/.012);
    vec3 grad=-deep*to/.017-more*(q-vec3(-.3,.45,.42))/.006, m=normalize(n);
    q-=m*(deep+more);
    n=normalize(m+(grad-m*dot(m,grad)));
  }
  if(K==Cord){
    // A tail of skin and no cord of three strands: round, and much thinner towards its tip.
    // (And half as thick where it comes out of him as it was there: as thick as his arm it had been a plug in his hip. Two art directors, 2027-01-02. \`was_\` is how body.ts has cut it.)
    float v=data.x/18., strands=1.+.056*cos(3.*(data.y+v*5.5)*6.2831853), was_=.108-.081*v+.05*exp(-sq((data.x-2.4)/1.7));
    q.yz*=(mix(.064,.0165,pow(v,.8))+.012*exp(-sq((data.x-2.9)/1.3)))/was_*(1.+.04*sin(data.x*1.9+2.*sin(data.x*.7)))/strands;
    n=vec3(0.,cos(data.y*6.2831853),sin(data.y*6.2831853));
  }
  // The strap lies in a furrow of his coat, and what grows before it falls over it.
  // Under his chin it is in the beard altogether: as a dark line right through that it made a mask of his face (a stranger, 2027-01-02).
  if(K==Tape){ float up=(1.-smoothstep(.02,.2,q.y)), beard=1.-smoothstep(-.44,-.22,q.y); q.yz=vec2(-.045,0.)+(q.yz-vec2(-.045,0.))*(1.-.006*up-.05*beard); }
  if(K==Tooth) q+=vec3(-.012,.013,0.)*(1.-stills());
  if((K==Glass||K==Lid)&&face.x>.5){
    // Shut, an eye is no ball that stands out: it lies flat under its lids.
    // And it is lit as flat as it is: with the light of a ball on it it had stayed one, smooth and bare (two art directors, 2027-01-02).
    Bead e=bead_(K==Glass?sign(point.z):sign(data.x));
    float flat_=mix(.74,.3,clamp(-BROW*1.4,0.,1.))*smoothstep(.5,1.,face.x);
    // (So near under them the ball would show through: it draws back.)
    if(K==Glass) q-=(q-e.o)*.3*smoothstep(.85,.97,face.x);
    q-=e.out_*max(dot(q-e.o,e.out_),0.)*flat_;
    n=normalize(n+e.out_*dot(n,e.out_)*flat_/(1.-flat_));
  }
  // Claws, small ones: his fingers end narrower than fingers do.
  if(K==Finger&&data.y>.8) q-=normalize(n)*.013*smoothstep(.8,.97,data.y)*(1.-smoothstep(.975,1.,data.y));
  if((b==7||b==8)&&K==Paw&&point.x>.262) q.x+=(point.x-.262)*.7;
  vec3 rest_=b==0&&K==Face?detail.xyz:q, way_=vec3(1.,0.,0.);
  Fur fur_;
  if(K==Face||K==Coat||K==Collar||K==Wool||K==Ear||K==Cord||K==Brow||K==Lid||K==Paw||K==Finger){
    fur_=furAt(rest_,normalize(n),data.x,data.xy,b,locks!=0?data.w-.5:0.);
    way_=fur_.way;
  }
  comb=mat3(f)*way_;
  // Which of his ears it is: -1 the left one.
  if(K==Ear) strand=vec4(0.,0.,float(b)*2.-5.,0.);
  // And where a point of his face is seen from the ball of the eye on its side, in parts of how large that is; outwards, or between the two sides it went once through both balls, and there was a crack over his nose.
  if(b==0&&K==Face){ float d=rest_.z<0.?-1.:1.; Bead e=bead_(d); strand=vec4((q-e.o)*vec3(1.,1.,d)/(vec3(.179,.19,.179)*e.big),0.); }
`
const GROWS = `if(locks!=0){
    // What is so far round him that not even its tip looks over his outline is not worth any of this: a sixth of them.
    if(K==Face||K==Coat||K==Collar){ vec3 to_=transpose(mat3(f))*(eye-f[3].xyz)-q*dot(f[0].xyz,f[0].xyz); if(dot(normalize(n),to_)<-.8*length(to_)){ gl_Position=vec4(2.,2.,2.,1.); return; } }
    int corner=int(nth+.5);
    float t=float(corner/2)*(stiff<1.?.5:1.), bent=mix(t*t,t,stiff), s=float(corner%2)*2.-1., a=data.z*6.2831853, own=some(data.z+data.w*3.1), wet=upon.x;
    vec3 n_=normalize(n), aside=cross(n_,way_), waves=sin(rest_.zxy*31.+rest_.yzx*15.)+.45*sin(rest_.yzx*67.-rest_.xyz*36.);
    // Whoever stands beside each other bends the same way: that is what makes a coat of hairs.
    vec3 way=normalize(way_+aside*(dot(waves,vec3(.15,.13,.1))+(data.z-.5)*mix(.34,.18,wet))+way_*.0001);
    // And its ends come together in tufts, with a gap between each and the next: the longer it is the more.
    vec4 tuft_=tuft(rest_);
    float heap=smoothstep(.12,.22,fur_.long_)*(1.-.5*wet), gap=smoothstep(.025,.07,length(tuft_.xyz));
    tuft_.xyz-=n_*dot(n_,tuft_.xyz);
    // One in eight is a guard hair: longer than the rest, thin, and it stands off. By those his outline is soft.
    float guard=step(.88,data.w)*(1.-.8*wet)*(K==Ear||K==Brow||K==Paw?.4:1.), long_=fur_.long_*(.62+.62*own)*(1.+.42*guard)*mix(1.,.72+.5*tuft_.w,heap), lift=(fur_.lift*(.8+.3*data.w+.2*waves.y)+.2*guard)*(1.-.6*wet);
    // Up from the skin and then over: a lock is bent.
    vec3 hang=lagsIn(f), out_=way*(t*.86+.14*bent)+n_*lift*(1.12*t-.62*bent)+aside*.16*cos(a*2.)*bent;
    // The wind goes over him in gusts, and what lies in its way stands up.
    vec3 air_=transpose(mat3(f))*vec3(breeze.x,0.,breeze.y)/max(length(f[0].xyz),1e-4);
    float gust=breeze.z*(.55+.45*sin(time*2.3+dot(f[3].xyz+q,vec3(1.7,.6,1.3))))*(1.+.35*sin(time*11.+a));
    hang+=(air_+n_*.45*max(0.,-dot(air_,way)))*gust*.5;
    hang-=n_*min(0.,dot(n_,hang));
    q+=long_*(out_-n_*.09+hang*bent)+tuft_.xyz*.75*heap*bent;
    vec3 v=transpose(mat3(f))*(eye-f[3].xyz)-q*dot(f[0].xyz,f[0].xyz), along_=way*(.86+.28*t)+n_*lift*(1.12-1.24*t)+hang*2.*t+tuft_.xyz*(1.5*heap*t/max(long_,.01)), turned_=cross(v,along_), across=turned_/max(length(turned_),1e-6);
    // Not quite to us: each lies as it lies.
    across=normalize(across+aside*.55*sign(dot(across,aside)+1e-5));
    float px=pixelOf(f,v), wide=fur_.wide*(.8+.4*data.z)*(1.-.35*wet)*(1.-.55*guard)/sqrt(max(fewer,.02));
    // Early and late some of them carry a drop of dew at their tip.
    float drop=step(fract(data.w*97.31),.011*alpDeep.w*(1.-discNight.w)*(1.-smoothstep(.0022,.0034,px)))*(K==Face?step(rest_.x,.3):K==Coat||K==Collar?1.:0.);
    q+=(max(long_,.045)-long_)*drop*(way*t+n_*.3*t);
    wide=mix(wide,.0095,drop);
    q+=across*s*max(wide*(1.-mix(.72,.55,stiff)*bent*(1.-drop)),px*.8);
    comb=mat3(f)*along_;
    // What is thinner than a pixel is drawn as broad as one, and is there by so much less.
    fluff=vec3(1.6+.4*clamp(wide/(px*.8),.12,1.),s,t);
    // (Between two tufts it is warm and not grey: there the light comes through hair.)
    // (The tuft in his ear stands before its hollow, and as dark as the rest of it there it was a few strokes of a pen.)
    strand=vec4(tawny(rest_,b,own,fur_.cream>.5?1.:0.,data.x)*pow(vec3(1.-heap*(.4*gap*(1.-.75*t)+.13*tuft_.w)),vec3(.8,1.15,1.5))*(K==Face?folds_(rest_,stills()):K==Ear&&data.y>.5?1.9:1.),own);
    detail=vec4(px*float(${STRANDS})/max(wide,1e-5)*.5,data.w,max(long_,.045),drop);
    if(K==Coat||K==Collar){
      // What of his chest is inside his head would grow into his open mouth.
      vec3 in_=relative(pose[0],(f*vec4(point,1.)).xyz);
      vec3 e_=(in_-vec3(.02,-.05,0.))/vec3(.6,.5+.2*gapes()*step(in_.y,-.1),.6);
      if(dot(e_,e_)<1.) q=vec3(0.);
    }
    if(down<0&&b<2) q=vec3(0.);
    if(b>=abs(down)) q=vec3(0.);
  }
`
const ENDS = `
  mood=vec4(colour.y,extra.y,extra.z,hour.z);
  looks_=vec4(gaze,hour.x);
  float bow_=0.;
  if(K==Glass){ Bead e=bead_(sign(point.z)); vec2 l=lids(sign(point.z)); bow_=bowed(l.x); sill=-(e.up*cos(l.y)-e.out_*sin(l.y)); }
  lid_=vec4(brim,hour.y);
  sill_=vec4(sill,bow_);
  if(locks!=0){
    // Each lock is lit where it stands, and as a whole.
    // Hair that stands out over his outline is seen from its side: it is lit as what one sees of him there.
    vec3 n_=N/max(length(N),1e-6), V_=normalize(eye-P);
    n_=normalize(n_+V_*max(.12-dot(n_,V_),0.)*1.25);
    N=n_;
    float sun=sunbeam(P+n_*.02,n_);
    vec4 r=about(P,n_);
    Q=vec3(0.);
    D=dome(n_)*r.a+r.rgb;
    strand.a=sun;
  }
`
export const COAT_VERTEX = fitted({
  // What the skin hands on by these names stays here, and goes on packed (ENDS).
  ports: `${PORTS}vec4 colour,extra;\nvec3 gaze,brim,hour,sill;\n`, knows: KNOWS, bare: BARE, grows: GROWS, ends: ENDS, lean: true })
