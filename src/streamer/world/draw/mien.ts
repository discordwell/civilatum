// His face moves in one place: `mien` takes a point of the skin where it lies when he does nothing, and says where it is now. Skin, lips, tooth and tongue all go through
// it, so nothing can come apart. The mouth is a cut in the skin (portrait.ts): what is under it belongs to the jaw, and that drops as a form of its own.
import { LIP } from './portrait'

/** Of the numbers his head brings along (hero/rig.ts `portrait`): where his eyes go, seen from his head, and how far the lower lids are up; brows and lips; ears. */
export const MIEN = `
uniform vec4 mien[4];
#define LOOKS mien[0].xyz
#define LOWS mien[0].w
#define BROW mien[1].x
#define ARCH mien[1].y
#define WRY mien[1].z
#define PUCKER mien[1].w
#define GRIT mien[2].x
#define SPLAY mien[2].y
#define BENDS mien[2].zw
// On the alp: how much more his right eye is shut than the left one, and how far his mouth is out of sight under his muzzle; and that it is the alp, for his shadow has one program for both (WHERE in fit.ts) and the island's stays as it is.
#define LATER mien[3].x
#define TUCKED max(mien[3].y-1.,0.)
#define HIGH_UP min(mien[3].y,1.)
// How he is drawn from three quarters (hero/cheat.ts): which eye is the farther one and how much of all that there is, and how far his muzzle goes to the near side and down.
#define FAR colour.z
#define ASIDE colour.w
#define DOWN_ max(act(3).x,0.)
// Below nothing: so far, in radians, his muzzle turns up to whoever looks down on him.
#define TURNS_UP max(-act(3).x,0.)
`

/** All of it, in two ways. `once`: every point of his face that is asked for, up to five of them, in one loop whose end no compiler can know: written out wherever somebody asks, as the island has it, it stands there eleven times. */
export const faceOf = (once: boolean): string => `
const float LIP=${LIP.y}, MOUTH=${LIP.wide};
const vec2 HINGE=vec2(.02,-.16);
float gapes(){ return max(clamp(face.z,0.,1.),.17*GRIT); }
${once ? `/** How much his mouth is shut, on the alp: then it is one line from corner to corner, and round a tune or a breath alone his lips come together (two art directors, 2027-01-02). */
float stills(){ return HIGH_UP*(1.-smoothstep(.03,.17,gapes())); }
float pouts(){ return PUCKER*(1.-.8*stills()); }` : 'float pouts(){ return PUCKER; }'}
vec2 swung(vec2 q,float a){ vec2 d=q-HINGE, c=vec2(cos(a),sin(a)); return vec2(c.x*d.x-c.y*d.y,c.y*d.x+c.x*d.y)+HINGE; }
/** How far the jaw has swung down, in radians. */
float jaw(){ float g=gapes(); return -(.43*g+.06*pouts())*(1.+.1*sin(extra.z*.9)*smoothstep(.8,1.,g)); }
/** The opening between its corners, 1 in the middle. */
${once ? `/** How much he screams: wide open, and no laugh in it. Then his mouth is round. */
float screams(){ return HIGH_UP*smoothstep(.45,.9,gapes())*(1.-clamp(face.w*1.5,0.,1.)); }
float parted(float z){ float u=z/MOUTH; return pow(max(0.,1.-u*u),mix(.42,.52,screams())); }` : 'float parted(float z){ float u=z/MOUTH; return pow(max(0.,1.-u*u),.42); }'}
/** His muzzle, turned a little more to us than his head is: his nose all the way, his lips half. \`from\`: where that point lies when he does nothing. */
vec3 cheated(vec3 q,vec3 from){
  float front=smoothstep(.36,.84,from.x);
${once ? `  // Seen from above his lips are under his nose, and he had no mouth: his muzzle turns up, nose and lips together.
  float a=front*TURNS_UP;
  vec2 o=vec2(.4,-.14), d=q.xy-o;
  q.xy=o+vec2(cos(a)*d.x-sin(a)*d.y,sin(a)*d.x+cos(a)*d.y);
  // The skin round his nearer eye stays where it is: taken along it had cut across the ball (two art directors, 2027-01-01).
  front*=mix(1.,smoothstep(.17,.38,length(from-vec3(.508,.004,from.z<0.?-.367:.367))),HIGH_UP);
` : ''}  return q+front*vec3(-.05*abs(FAR),-DOWN_*mix(.45,1.,smoothstep(-.4,-.14,from.y)),ASIDE);
}
/** lower: 1 for what belongs to the jaw. Before his muzzle is turned (cheated below). */
vec3 felt_(vec3 q,float lower){
  float side=q.z<0.?-1.:1., z=abs(q.z), rest=q.z, front=smoothstep(.08,.4,q.x), g=gapes();
${once ? '  float still_=stills(), grin=face.w+WRY*side*mix(.55,.34,still_)+.8*still_*min(face.w,0.), up=max(grin,0.), pout_=pouts();' : '  float grin=face.w+WRY*side*.55, up=max(grin,0.), pout_=PUCKER;'}
  float y=q.y;
  // The corners go up and out, or down, and the lips between them in a bow; round a whistle they come together.
  float u=z/MOUTH, band=exp(-sq((y-LIP)/.15))*front;
  float corner=exp(-sq((z-MOUTH)/.13))*band, bow=min(u*u,1.)*(1.-smoothstep(1.,2.1,u))*band;
  float middle=exp(-sq(z/.13)-sq((y-LIP)/.1))*front;
  vec3 d=vec3(0.);
  d.y+=bow*(.1*grin+.02*up*g)-middle*.026*up;
  d.z+=side*corner*(.045*up+.03*g-.115*pout_);
  d.x+=middle*.085*pout_-corner*(.018*up-.03*pout_);
  d.y+=(1.-lower)*middle*(.03*g+.022*GRIT);
${once ? `  // Shut and not glad it is the same line turned over, its middle up; and what he is not sure of he says with all of his lips, a little aside.
  d.y+=still_*middle*.05*clamp(-face.w*2.6,0.,1.);
  d.z+=still_*WRY*.05*band*(1.-smoothstep(1.,2.1,u));
  // Screaming: the upper lip is a bow as well, and the corners come in. Flat above and below and with four corners it was a hole cut in a board (two art directors, 2027-01-02).
  float cry_=screams();
  d.y+=(1.-lower)*cry_*.04*sqrt(max(0.,1.-u*u))*band;
  d.z-=side*corner*.02*cry_;
` : ''}  // The cheeks go along: apples under the eyes when he laughs, and long ones when the jaw is down.
  float apple=exp(-sq((z-.37)/.15)-sq((y+.15)/.13))*front, joy=up*(.45+.75*g);
${once ? `  // Shut, they come up under his eyes and hold them.
  joy+=.55*HIGH_UP*smoothstep(.6,1.,face.x)*(1.-clamp(-BROW*1.4,0.,1.));
` : ''}  d.x+=.06*apple*joy; d.y+=.05*apple*joy; d.z+=side*.03*apple*joy;
  // Cheeks full of air.
  float puff=colour.x*exp(-sq((y+.238)*4.6)-sq((z-.433)*4.8));
  d.z+=side*z*.211*puff; d.x+=.107*puff*smoothstep(.16,.56,q.x); d.y+=.034*puff;
  // And round his farther eye there is a little more of him, so that it lies in his face and not on its edge.
  d.z+=side*.04*max(0.,side*FAR)*exp(-sq(y/.24)-sq((z-.52)/.17));
  q+=d;
  // The jaw: along the lips as far as they part, and further down all of the chin.
  float all_=(1.-smoothstep(.24,.56,z))*smoothstep(-.02,.34,q.x);
  float w=mix(parted(rest),1.,smoothstep(.02,.2,LIP-y))*all_;
  if(lower>.5) q.xy=swung(q.xy,jaw()*w);
  return q;
}
${once ? `/** What lies at \`q\`, and if somebody wants to know which way it looks there, what lies beside it, \`t\` and \`b\` away to both sides. Lower lip and upper one, where \`lower\` is below nothing. */
vec3 felts[5];
void feels(vec3 q,vec3 t,vec3 b,float lower,int many){
  for(int i=0;i<many;i++) felts[i]=felt_(q+(i==1?t:i==2?-t:i==3?b:i==4?-b:vec3(0.)),lower<0.?float(i):lower);
}
vec3 moved(vec3 q){ return cheated(felts[0],q); }` : 'vec3 moved(vec3 q,float lower){ return cheated(felt_(q,lower),q); }'}
/** And which way it looks there: from two points beside it. */
void skin(inout vec3 q,inout vec3 n,float lower){
  vec3 t=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), b=cross(n,t);
${once ? `  // Wide enough apart that the corner of his mouth is a fold and not a scratch.
  t*=.034; b*=.034;
  vec3 p=moved(q), m=cross(cheated(felts[1],q+t)-cheated(felts[2],q-t),cheated(felts[3],q+b)-cheated(felts[4],q-b));` : `  vec3 p=moved(q,lower);
  vec3 m=cross(moved(q+t*.034,lower)-moved(q-t*.034,lower),moved(q+b*.034,lower)-moved(q-b*.034,lower));`}
  n=m/max(length(m),1e-7);
  q=p;
}
/** Lips, what is behind them, tongue and tooth. q is the place on the cut they belong to, or, for tongue and tooth, a point of a ball. */
void mouthed(inout vec3 q,inout vec3 n){
  float bite=act(3).w, g=gapes();
  vec3 from=q;
  vec2 uv=vec2(0.);
  if(K==Mouth){
    uv=vec2(data.x,(1.-2.*data.y)*sqrt(max(0.,1.-data.x*data.x)));
    vec3 a=${once ? 'felts[0]' : 'felt_(q,0.)'}, b=${once ? 'felts[1]' : 'felt_(q,1.)'};
    q=mix(a,b,data.y);
    // How far in it goes: shut, or with his teeth together, hardly at all; and only a little open it is dark right behind his lips, or from the side one sees through him there.
    float in_=.004+mix(.02,.36,smoothstep(.2,.5,g)*(1.-.96*GRIT))*pow(max(0.,sin(3.14159*data.y)),.75)*pow(max(0.,1.-data.x*data.x),.4);
    q.x-=in_;
    q=cheated(q,from-vec3(in_,0.,0.));
    n=normalize(vec3(.35+sin(3.14159*data.y),-cos(3.14159*data.y),-.8*data.x));
  }else if(K==Thread){
    // A felt lip that rolls round the edge. The more he opens it the thinner it is drawn.
    uv=vec2(cos(data.y*6.2831853),sin(data.y*6.2831853));
    q=moved(q${once ? '' : ',data.x'})+n*(.0125-.004*g+.0012*sin(data.y*106.81))+vec3(.004,0.,0.);
  }else if(K==Tooth){
${once ? `    // Shut, one sees the lower third of it, out from under the upper lip: it lies back against the lower one, round at its corners. Before his lips it was a peg (two art directors, 2027-01-02).
    float still_=stills(), low_=max(-q.y,0.);
    vec3 shut_=vec3(q.x*.013+.9*min(q.y*.03-.01,0.)-.013,(q.y+.3*low_*sq(sq(q.z)))*.03-.017,q.z*(1.-.16*low_*low_)*.043);
` : ''}    vec3 r=moved(vec3(${LIP.tooth})${once ? '' : ',0.'});
    q=r+vec3(.006,-.03,0.)${once ? '+vec3(-.07,.035,0.)*TUCKED' : ''}+vec3(q.x*.021+.3*q.y*.05,q.y*.05,q.z*.045);
${once ? '    q=mix(q,r+shut_+vec3(-.07,.035,0.)*TUCKED,still_);\n' : ''}    uv=vec2(0.,1.);
  }else if(K==Tongue){
    // It lies in the jaw and goes down with it; its tip comes up when he calls out.
    float tip=smoothstep(-.2,1.,q.x);
    q.y-=.13*exp(-sq(q.z/.12))*smoothstep(-.2,.6,q.y);
    q=vec3(.565,-.3,0.)+q*vec3(.2,.045,.13*(1.-.35*PUCKER))*mix(.2,1.,smoothstep(.2,.38,g));
    q.y+=.05*tip*g;
    q.xy=swung(q.xy,jaw()*.93);
    q=cheated(q,vec3(.6,-.3,0.));
    n.xy=mat2(cos(jaw()),sin(jaw()),-sin(jaw()),cos(jaw()))*n.xy;
  }
  if(bite>0.){
    vec3 center=vec3(.914+bite*.14,-.34-bite*.39,0.), bowl=vec3(-.105*dot(uv,uv),.641*uv.y,.632*uv.x);
    if(K==Tongue) bowl=from*vec3(.041,.105,.34)+vec3(.043,-.4958,0.);
    if(K==Tooth) bowl+=vec3(.041,.0,.016)+from*vec3(.044,.097,.097);
    if(K==Thread) bowl+=normal*.046;
    q=mix(q,center+bowl,bite);
  }
}
/** The eye on one side of him: its middle, and three axes: out of the head, up, and to its side; and how large it is. */
struct Bead { vec3 o,out_,up,side; float big; };
Bead bead_(float d){
  Bead e;
  float far_=max(0.,d*FAR);
  // It goes a little into his head and up: on the outline of his cheek it had been a ball that somebody has stuck on.
  e.o=vec3(.508,.004+.022*far_,(.367-.045*far_)*d)+normalize(vec3(.807,0.,.59*d))*(-.03+.024*face.y-.03*face.x);
  // The farther one is turned to us with its lids, or one would look along their hinge, and the upper one would hang before it like a flap.
  float turn_=d*(.631-.5*far_);
  e.out_=vec3(cos(turn_),0.,sin(turn_));
  e.up=vec3(0.,1.,0.);
  e.side=cross(e.out_,e.up);
  e.big=(1.+.07*face.y)*(1.-.1*far_);
  return e;
}
/** On the alp his eyes look no farther down than that, the sine of it: farther his cheek had cut off his pupil. */
const float DOWNS=-.37;
/** How high the edge of the upper lid stands in front, and of the lower one, in radians over the middle of the eye. Closed they meet; pushed up from below, in a bow. */
vec2 lids(float d){
  float shut=clamp(face.x,0.,1.), lower=clamp(LOWS,0.,1.), meet=mix(-.3,.42,lower);
${once ? `  // On the alp they go with his eyes, down when he looks down; and under the brow that is up one eye is a little wider than the other.
  float looks_=normalize(LOOKS).y, goes_=mix(.62*clamp(-looks_-.1,0.,.62)*(1.-.8*clamp(face.y*1.6,0.,1.)),.98*clamp(-looks_-.03,0.,.66)*(1.-.7*clamp(face.y*1.6,0.,1.)),HIGH_UP)-.12*clamp(looks_,0.,.5)-.17*WRY*d;
  // In a blink the lower one waits, and comes to meet the other only in the last third.
  shut=clamp(shut+max(d,0.)*LATER,0.,1.);
  // Shut they meet high enough that his cheek does not hide where: a bow, as when he laughs.
  // (With his brows down there is little room between them and the cheek: it is a little lower, and the lid stands out more, coat.ts; or he has no eye at all.)
  meet=mix(meet,mix(max(meet,.36),.27,clamp(-BROW*1.4,0.,1.)),smoothstep(.6,1.,shut)*HIGH_UP);
  // Open as wide as he can there is still a rim of lid over the ball, or it stands before his head and not in it (a stranger, 2027-01-02). From above one sees more of the lid than of the eye, and he was sullen: there it is higher.
  float sill_=mix(mix(-1.22,-1.13,HIGH_UP)-.2*face.y*(1.-.5*HIGH_UP)+.1*WRY*d,meet+.07,max(lower*mix(.5,.57,HIGH_UP),mix(shut,smoothstep(.62,1.,shut),HIGH_UP)));
  // And the lower one stays under his pupil: it goes down with his eye as he looks down, and only as he shuts it the two meet over it (two art directors, 2027-01-02).
  sill_-=HIGH_UP*(1.-smoothstep(.5,.85,shut))*max(0.,sill_-asin(clamp(looks_,DOWNS,.8))+.6-.16*face.y);
  return vec2(mix(mix(1.28+.25*face.y,1.02+.12*face.y,HIGH_UP)+.1*ARCH-goes_*(1.-.6*TUCKED)+.28*TUCKED,meet-.07,smoothstep(0.,1.,shut)),sill_);
}
/** Half shut the edge of his upper lid is a bow over the ball and no shelf before it (an art director, 2027-01-01): so much higher it stands in the middle than at the corners, in radians. \`a\`: how high it stands. */
float bowed(float a){ return .3*HIGH_UP*smoothstep(.0,.55,1.3-a)*(1.-smoothstep(.72,.98,clamp(face.x,0.,1.))); }` : `  return vec2(mix(1.28+.25*face.y+.1*ARCH,meet-.07,smoothstep(0.,1.,shut)),mix(-1.22-.2*face.y,meet+.07,max(lower*.5,shut)));
}`}
/** The two eyes look at one point, and nobody squints: no further out of its socket than an eye goes, and never so far from whoever looks at him that he does not see all of the iris. The farther
 * one is turned 17 degrees more to us than the other, or there would be no white on its outer side. */
vec3 gazes(Bead e,mat4 f,float d){
  vec3 to=normalize(LOOKS-e.o);
  float a=acos(clamp(dot(to,e.out_),-1.,1.));
  const float SOCKET=.8;
${once ? `  // On the alp one sees what he looks at: held so near to us they had looked at us all the time, whatever he thought of (34 pictures of 44, 2027-01-01).
  float SEEN=mix(.66,d*FAR>0.?.46:.58,abs(FAR));` : '  float SEEN=mix(.5,d*FAR>0.?.1:.4,abs(FAR));'}
  if(a>SOCKET) to=normalize(e.out_*sin(a-SOCKET)+to*sin(SOCKET));
  if(HIGH_UP>0.&&to.y<DOWNS) to=vec3(to.xz*sqrt(1.-DOWNS*DOWNS)/max(length(to.xz),.01),DOWNS).xzy;
  vec3 v=normalize(relative(f,eye)-e.o);
  float b=acos(clamp(dot(to,v),-1.,1.));
  if(b>SEEN&&dot(v,e.out_)>-.35) to=normalize(to*sin(SEEN)+v*sin(b-SEEN));
  return to;
}
`
