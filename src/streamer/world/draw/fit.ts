import { NEAR } from './eye'
import { AIR } from './light'
import { faceOf, MIEN } from './mien'
import { LIP } from './portrait'
import { names } from './sculpt'

export const vary = `
PORT vec3 P,N,Q,D;
PORT vec4 detail;
PORT vec3 fluff; // of what is laid over him softly: how much of it there is, above 1 for a tuft; across it, -1 to 1; and how far out
flat PORT int K;
flat PORT vec4 face, colour, extra;
flat PORT vec3 gaze, brim; // of an eye: where it looks, and which way the upper lid lies
flat PORT vec3 hour; // and how far the light in it has gone from where it would be; how much it is the farther one (of his lips: how far he is turned from us)
`

/** On the alp the light in his eyes stands at ten o'clock, wherever the sun is (alp/he.ts). */
export const LIGHT = '-.35,.29'

/** What another painter of the same skin (alp/coat.ts) wants in there: other numbers handed on, what he knows, and what he does with a point before it is placed, with what grows on it, and at the end. */
export interface Fitting {
  ports: string; knows: string; bare: string; grows: string; ends: string
  /** Nobody sees him through a thing, and no down and no tufts of wool stand on him: of that there is nothing in it. And his face is worked out in one loop (mien.ts). As on the alp, where one waits for this program in the dark, and for his shadow. */
  lean?: boolean
}
const plain: Fitting = { ports: vary, knows: '', bare: '', grows: '', ends: '' }
export const fitted = (own: Fitting) => `
${AIR}
${names}
uniform int down;
${own.lean ? '' : `uniform int tufts; // 1: not his down, but the tufts along his outline
uniform int nearest; // only what of him is on this side, before the rest of him
`}uniform float thin; // where no edge is smoothed: the strap of his helmet lies under his skin where it would be thinner than that
uniform float behind; // drawn as if he stood so many metres nearer: for what one sees of him through things
uniform mat4 vp, pose[40];
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
layout(location=3) in vec4 data;
layout(location=4) in float nth; // which corner of a fibre (down.ts)
#define PORT out
${own.ports}
vec4 act(int i){mat4 f=pose[i];return vec4(f[0].w,f[1].w,f[2].w,f[3].w);}
float sq(float x){return x*x;}
// How wide a pixel is in a frame at which the eye looks from there. Pressed flat one of his three axes is next to nothing, and it may be this one.
float pixelOf(mat4 f,vec3 v){ return DRAWN*length(v)/max(.00001,max(dot(f[0].xyz,f[0].xyz),max(dot(f[1].xyz,f[1].xyz),dot(f[2].xyz,f[2].xyz)))); }
// The paper press can turn a frame inside out. Keep the hat, strap and ears
// together even halfway through, where one of its dimensions disappears.
mat3 cofactors(mat3 f){
  return mat3(cross(f[1],f[2]),cross(f[2],f[0]),cross(f[0],f[1]));
}
vec3 relative(mat4 f,vec3 point_){
  mat3 c=cofactors(mat3(f));
  float det=dot(f[0].xyz,c[0]);
  return transpose(c)*(point_-f[3].xyz)*sign(det)/max(.000001,abs(det));
}
${MIEN}
${faceOf(!!own.lean)}
// Which way he has moved a moment ago, turned round, over the land: his whiskers and his tufts hang back by that (hero/springs.ts).
vec3 lagsIn(mat4 f){ return transpose(mat3(f))*act(4).yzw/max(.00001,length(f[0].xyz)); }
const vec3 PAD=vec3(.7,-.2,.266);
${own.lean ? `/** Asked before anything of his face is placed: where what it hangs on is now. */
void feelsFor(vec3 q,vec3 n){
  int many=K==Face?5:K==Mouth?2:K==Thread||K==Tooth||K==Whisker||K==Tape?1:0;
  vec3 t=vec3(0.), b=t;
  if(K==Face){ t=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))); b=cross(n,t)*.034; t*=.034; }
  if(K==Tooth) q=vec3(${LIP.tooth});
  if(K==Whisker) q=PAD*vec3(1.,1.,sign(q.z));
  feels(q,t,b,K==Mouth?-1.:K==Face||K==Thread?data.x:K==Tape?1.:0.,many);
}
` : ''}${own.lean ? `/** Where a whisker leaves his cheek: three small dimples, one a little behind the next (\`dimples\` in alp/he.ts has them too). */
vec3 rootOf(float d,float j){ return PAD*vec3(1.,1.,d)+vec3(-.03*(1.-abs(j))-.012,.045*j-.035,d*(.03*(1.-abs(j))+.008)); }
/** A whisker is one long bow, up and out of its dimple and then back and down, each of the three its own: the middle one is the longest, the upper one stands up most, the lower one hangs. \`turned_\`: how far down all three are turned. */
vec3 whisker(float d,float j,float v,mat4 f,float turned_){
  vec3 root=rootOf(d,j), q=root+moved(PAD*vec3(1.,1.,d))-PAD*vec3(1.,1.,d)+vec3(0.,.02,.05*d)*gapes();
  q+=vec3(-(.2+.05*j)*v-(.3-.07*j)*v*v,(.07+.25*j+.16*clamp(face.w,0.,1.)*gapes())*v-(.16+.1*j)*v*v,d*((1.02-.1*abs(j)-.04*j)*v-.13*v*v));
  q.y+=v*v*(.032*sin(extra.z*.22+d*3.+j)+extra.w)-turned_*v;
  return q+lagsIn(f)*v*v*.22;
}
/** None lies across an eye, from wherever one looks: all three are turned down about their dimples, as far as the upper one has to be. Each bent by itself they had all three buckled at the same corner (two art directors, 2027-01-01). In the picture only: towards whoever looks they stay where they are. */
float lowered(float d,mat4 f){
  Bead e=bead_(d);
  vec3 to=relative(f,eye)-e.o, way=to/max(length(to),.0001), right=cross(vec3(0.,1.,0.),way);
  right/=max(length(right),.0001);
  float most=0.;
  for(int i=1;i<5;i++){
    float v=.06+.12*float(i);
    vec3 off=whisker(d,1.,v,f,0.)-e.o;
    float aside=dot(off,right)/(.25*e.big), over=dot(off,cross(way,right))+.21*e.big*sqrt(max(0.,1.-sq(aside)));
    most=max(most,max(over,0.)*(1.-smoothstep(.8,1.15,abs(aside)))*smoothstep(0.,.1,dot(off,way))/v);
  }
  // Laughing he has his cheeks over the lower half of his eyes, and his whiskers go up with them.
  return min(most,.34)*(1.-max(0.,d*FAR))*(1.-.85*smoothstep(.45,.95,LOWS));
}
` : `/** Where a whisker is, \`v\` of its way out: from the pad beside his nose it goes off to the side, a good 28 degrees from the skin, then back, and hangs a little at its end. \`d\`: which side, \`j\`: which of the three. */
vec3 whisker(float d,float j,float v,mat4 f){
  vec3 root=PAD*vec3(1.,1.,d), q=root+vec3(-.012*abs(j)-(.12+.06*j)*v-.34*v*v,.036*j-(.07+.03*abs(j))*v+(.02+.25*j*(1.-.75*max(0.,d*FAR)))*v*v,d*(.012*j+(1.-.07*abs(j))*v-.08*v*v));
  q+=moved(root,0.)-root+vec3(0.,.02,.05*d)*gapes();
  q.y+=v*v*(.032*sin(extra.z*.22+d*3.+j)+extra.w);
  q+=lagsIn(f)*v*v*.22;
  // None lies across an eye, from wherever one looks: it bends round under it. In the picture only: towards whoever looks it stays where it is.
  Bead e=bead_(d);
  vec3 to=relative(f,eye)-e.o, off=q-e.o, way=to/max(length(to),.0001), right=cross(vec3(0.,1.,0.),way);
  right/=max(length(right),.0001);
  vec3 up=cross(way,right);
  float aside=dot(off,right), over=dot(off,up)+.232*e.big*exp(-9.*sq(aside));
  return q-up*.5*(over+sqrt(over*over+.002))*(1.-smoothstep(.26,.6,abs(aside)))*smoothstep(0.,.1,dot(off,way))*smoothstep(0.,.3,v)*(1.-max(0.,d*FAR));
}
`}/** The light in his eyes stands at the same hour in both. Where in the farther one his lid would lie over it, or his forehead, it goes from there in both of them. */
vec2 litAt(mat4 f){
  if(FAR==0.) return vec2(0.);
  Bead e=bead_(sign(FAR));
  float a=lids(sign(FAR)).x;
  vec3 V=normalize(eye-(f*vec4(e.o,1.)).xyz), right=normalize(cross(vec3(0.,1.,0.),V)), up_=cross(V,right), H=normalize(V+key), lid=normalize(mat3(f)*(e.up*cos(a)-e.out_*sin(a)));
  vec3 l=vec3(dot(lid,right),dot(lid,up_),dot(lid,V));
  // As it stands in bead() (felt.ts).
  vec2 was=${own.lean ? `vec2(${LIGHT})` : 'vec2(clamp(dot(H,right),-.36,.36),clamp(dot(H,up_),.26,.42))'}, at=was;
  float in_=sign(dot(right,mat3(f)*vec3(0.,0.,-FAR)));
  at.x-=in_*max(0.,at.x*in_-.1);
  for(int i=0;i<4;i++){
    float under=dot(vec3(at,sqrt(max(0.,1.-dot(at,at)))),l)+.3;
    at-=l.xy*max(0.,under)/max(dot(l.xy,l.xy),.2);
    at*=min(1.,.6/max(length(at),.001));
  }
  // It is out of the way before he has turned far: at a dozen degrees the lid had half of it.
  return (at-was)*smoothstep(0.,.35,abs(FAR));
}
${own.knows}void main(){
  int b=int(part.x);
  K=int(part.y);
  vec3 q=point,n=normal;
  mat4 f=pose[b];
  detail=data;
  face=act(0); colour=act(1); extra=act(2);
  float tick=extra.z, nearer=0.;
  hour=vec3(0.,0.,abs(FAR));
  fluff=vec3(0.);
  if(K==Coat||b==4&&(K==Patch||K==Stitch)){
    float coil=act(4).x, swing=act(3).y;
    q.y*=1.-.22*coil+swing;
    q.xz*=1.+.135*coil-.57*swing;
  }
  if(K==Collar){
    float w=clamp(data.y,0.,1.);
    mat4 head=pose[0], chest=pose[4];
    for(int i=0;i<4;i++) f[i]=mix(head[i],chest[i],w);
    f[3].xyz+=mix(head[1].xyz,chest[1].xyz,w)*(.04*sin(3.14159265*w));
  }
  if(K==Finger){
    // Which hand, how far it is closed, whether it points, and whether it is round something: a rim, a stick, a branch, that lies across the palm.
    vec4 palm=act(b);
    float d=b==5?-1.:1., v=data.y, i=data.x, thumb=i>1.5?1.:0.;
    float points=palm.z*(1.-thumb)*max(0.,1.-abs(i+palm.x)), grip=mix(palm.y,-.06,points), shut=max(0.,grip);
    float reach=mix(.2-.024*abs(i)+points*.035,.135,thumb), a, fan;
    if(palm.w>.5){
      // Fingers over it and round it, the thumb the other way.
      const float R=.102;
      a=mix(v*reach*1.15/R,-.45-v*reach/R,thumb);
      q.xy=vec2(.07,-.1)+(R+q.y)*vec2(sin(a),cos(a));
      q.z+=mix(i*.062,-.066*d,thumb);
      fan=0.;
    }else{
      float bend=mix(.22+2.8*shut+.7*min(grip,0.),.4+1.15*shut,thumb);
      a=v*bend;
      float r=reach/max(.05,abs(bend))*sign(bend+1e-4);
      q.xy=vec2(sin(a)*r,(cos(a)-1.)*r)+q.y*vec2(sin(a),cos(a));
      fan=mix(i*(.13+.3*max(SPLAY,0.))*(1.-shut),-d*(.95+.25*max(SPLAY,0.)-.35*shut),thumb);
      mat2 turn=mat2(cos(fan),sin(fan),-sin(fan),cos(fan));
      q.xz=turn*q.xz;
      q+=mix(vec3(.066,.004,i*.06),vec3(-.02,-.012,-.074*d),thumb);
    }
    n.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xy;
    n.xz=mat2(cos(fan),sin(fan),-sin(fan),cos(fan))*n.xz;
  }
  if(b==7||b==8){
    // A sole lies on what he stands on, round as that is; lifted, its toes hang.
    float round_=act(b).x, toes=max(0.,q.x-.1);
    // Its lower edge, as far as it carries him: there it is dark (alp/he.ts).
    if(K==Paw) detail.z=act(b).w*(1.-smoothstep(-.066,-.03,q.y));
${own.lean ? `    // The toes of the foot that carries him hold on: their knuckles come up and their tips press into the wax (an art director, 2027-01-02).
    float holds_=act(b).w*HIGH_UP, tip_=clamp((q.x-.17)/.13,0.,1.);
    q.y+=holds_*(.034*sin(3.14159*min(tip_*1.25,1.))*smoothstep(-.06,.03,q.y)-.03*tip_*tip_);
    q.x-=holds_*.018*tip_;
` : ''}    q.y-=.5*round_*q.x*q.x+toes*act(b).y;
    q.z*=1.+act(b).z*toes*5.;
    n.x+=round_*q.x+step(.1,q.x)*act(b).y;
  }
  if(K==Paw||K==Finger) detail.w=act(3).z;
  float long_=.34;
  if(b>=9){
    int j=min(int(data.x),b==21?17:1);
    if(b<21){
      // Pulled long a limb gets thinner, and its wool stays wool.
      long_=.5*(distance(pose[b][3].xyz,pose[b+1][3].xyz)+distance(pose[b+1][3].xyz,pose[b+2][3].xyz))/max(.0001,length(pose[4][0].xyz));
      q.yz*=clamp(sqrt((b<15?.46:.3)/max(long_,.05)),.78,1.12);
      // A haunch (hero/rig.ts): round where it lies in his belly, and thick down to his knee. An arm is only round there.
      if(act(b).x>0.) q.yz*=(1.+act(b).x*exp(-sq((data.x-.45)*2.)))*sqrt(clamp(data.x*3.+.02,0.,1.));
    }
    f=pose[b+j];
    float t=data.x-float(j);
    mat4 g=pose[b+j+1];
    float span=length(g[3].xyz-f[3].xyz);
    vec3 left=f[3].xyz, right=g[3].xyz;
    vec3 m=span*f[0].xyz/max(.0001,length(f[0].xyz));
    vec3 end_=span*g[0].xyz/max(.0001,length(g[0].xyz));
    f+=(g-f)*t;
    f[3].xyz+=t*(1.-t)*((1.-t)*(m-right+left)-t*(end_-right+left));
    if(b<21){
      float mid=.5-abs(data.x-1.)*.5;
      f[3].xyz=mix(f[3].xyz,(pose[b][3].xyz+pose[b+2][3].xyz)*.5,mid*mid*.36);
    }
  }
  if(b==0){
${own.lean ? '    feelsFor(q,n);\n' : ''}    if(K==Face){
      // Its colours stay where they were when he did nothing (felt.ts).
      detail.xyz=q;
      skin(q,n,data.x);
    }else if(K==Glass){
      float d=sign(q.z);
      Bead e=bead_(d);
      q=e.o+(q-vec3(.508,.004,.367*d))*e.big;
      gaze=gazes(e,f,d);
      float a=lids(d).x;
      brim=normalize(e.up*cos(a)-e.out_*sin(a));
      hour=vec3(litAt(f),max(0.,d*FAR));
    }else if(K==Lid){
      // A half ball that turns about the line from one corner of the eye to the other, and tilts with the brows.
      float d=sign(data.x), lower=abs(data.x)>1.5?1.:0.;
      Bead e=bead_(d);
      vec2 l=lids(d);
      float a=mix(l.x,l.y,lower), tilt=-(.1+.34*BROW)*d*(1.-lower)*(1.-.6*face.x);
      // Its corners go under the skin.
      q*=1.-.075*smoothstep(.72,1.,abs(q.z));
${own.lean ? `      // Half open it goes down to the middle of the eye at both corners, and at the one by his nose that made him angry, whatever he felt: that one is higher, but for where his brows are down.
      tilt-=.72*d*(1.-lower)*HIGH_UP*smoothstep(.0,.45,a)*(1.-smoothstep(.9,1.35,a))*clamp(1.+BROW,0.,1.);
      // Shut, both lie the same way: tilted still the upper one gaped at his nose when he laughed, and one looked at the ball in there (2027-01-02).
      tilt*=1.-smoothstep(.72,.95,face.x)*HIGH_UP;
      a+=bowed(a)*(1.-lower)*max(0.,1.-q.z*q.z);
` : ''}      q.y*=1.-2.*lower; n.y*=1.-2.*lower;
      mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a)), lean=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
      q.xy=turn*q.xy; n.xy=turn*n.xy;
      q.zy=lean*q.zy; n.zy=lean*n.zy;
      mat3 way=mat3(e.out_,e.up,e.side);
      q=e.o+way*(q*vec3(.179,.19,.179)*e.big);
      n=way*n;
    }else if(K==Tape){
${own.lean ? `      // It lies on his cheek, whatever that does: with his mouth wide open it had hung there beside it (an art director, 2027-01-02).
      q=moved(q);
` : ''}      float up=smoothstep(.13,.32,q.y);
      vec3 pin=vec3(.223+(data.x-.5)*.088,.062,sign(q.z)*.681);
      vec3 cap=relative(f,pose[1][3].xyz)-vec3(-.039,.251,0.);
      vec3 on=mix(q,relative(f,(pose[1]*vec4(pin,1.)).xyz),up);
      // Has the helmet left him, the strap goes with it.
      q=mix(on,relative(f,(pose[1]*vec4(q-vec3(-.039,.251,0.),1.)).xyz),smoothstep(.42,.6,length(cap)));
    }else if(K==Brow){
      // The farther one one sees from its end: tilted as the other one it was a bar that stuck in his eye. It comes a little to the front, over that eye, and lies flatter.
      float d=sign(q.z), far_=max(0.,d*FAR), frown=BROW*(1.-.65*far_), lift=.03*far_+.034*face.y-.04*face.x+.01*sin(tick*.082+d)+.075*ARCH+.05*WRY*d;
      lift+=(frown+max(frown,0.)*.2+face.y*.6*(1.-.5*far_))*(.5-data.y)*.13+.03*min(frown,0.);
      q+=far_*vec3(.03,0.,-.075*d);
      // Drawn down over an eye that has grown it would be behind it.
      lift=mix(lift,max(lift,.05),clamp(face.y*1.4,0.,1.));
      q.z-=.03*d*max(0.,-BROW);
      q.y+=lift;
      q.x-=lift*.55;
    }else if(K==Nose){
      q=cheated(q,point);
      q.y+=.009*sin(tick*.73)*smoothstep(-.2,.65,cos(tick*.107));
    }
    else if(K==Whisker){
      // A ribbon that turns to whoever looks, a pixel and a half wide at the least; where it would be thinner there is less of it, and at its tip nothing.
      float d=sign(q.z), v=data.y;
${own.lean ? '      float down_=lowered(d,f);\n' : ''}      vec3 a=whisker(d,data.z,v,f${own.lean ? ',down_' : ''}), b=whisker(d,data.z,v+.03,f${own.lean ? ',down_' : ''}), to=relative(f,eye)-a, across=cross(b-a,to);
      float px=pixelOf(f,transpose(mat3(f))*(eye-f[3].xyz)), ${own.lean ? 'wide=.0038*pow(max(1.-v,0.),.7)' : 'wide=.0044*(1.-.55*v)*smoothstep(-.012,.02,v)'};
      q=a+across/max(length(across),1e-6)*data.x*max(wide,.75*px);
      n=normalize(to);
      fluff=vec3(smoothstep(0.,.03,v)*clamp(wide/(.75*px),${own.lean ? '.5*(1.-.6*v)' : '.42'},1.)*(1.-smoothstep(${own.lean ? '.6' : '.68'},1.,v))*(1.-smoothstep(.013,.03,px)),0.,v);
      // On the side one looks at nothing of him lies before it: it has come out of his skin and does not go back in.
      nearer=.3*smoothstep(-.02,.3,dot(normalize(vec3(.75,-.1,.65*d)),normalize(relative(f,eye)-PAD*vec3(1.,1.,d))));
    }else if(K==Thread||K==Tooth||K==Tongue||K==Mouth) mouthed(q,n);
  }
  if(b==0&&K!=Wax&&K!=Cheese&&K!=Crumb&&extra.x>1.5&&K!=Glass&&K!=Lid){
    q.x=min(q.x,.511);
    q.z=clamp(q.z,-.554,.554);
    if(K==Whisker||K==Nose||K==Mouth||K==Tongue||K==Tooth||K==Thread) q=vec3(0.);
  }
  if((b==1||K==Tape)&&extra.x>.5) q*=0.;
  if(K==Ear||K==Stitch&&b<4){
    float inside=sign(float(b)-2.5)*q.z;
    // Its tip comes last.
    float tip=clamp((q.y+.42)/.86,0.,1.), bend=(b==2?BENDS.x:BENDS.y)*tip*tip;
    q.x-=.34*bend; n.y+=.7*bend*tip;
    q.y-=.163*smoothstep(.084,.416,-inside);
    // The soft ear folds round the hard shell and its brim, and stands clear of them (eye2, 2026-12-31: yellow came through it). Leave the root under the brim.
    if(extra.x<.5){
      mat4 lid=pose[1];
      vec3 v=relative(lid,(f*vec4(q,1.)).xyz);
      float reach=sqrt(max(0.,.524-sq(v.x)-sq(max(0.,v.y)*1.17)))+.05+.03*exp(-sq(v.y*14.));
${own.lean ? `      if(HIGH_UP>.5){
        // On the alp the helmet bends his ear and does not cut it: of each row of it, from his head outwards, the near end goes as far as it has to, the far one hardly, and what lies between comes closer together. So its rim runs on round the edge of the shell. Pushed out each by itself, whatever lay in there had been one straight cut with two corners (two art directors, 2027-01-02).
        float d=sign(float(b)-2.5), y_=clamp(point.y/.446,-.99,.99), half_=.42*sqrt(1.-y_*y_), at_=clamp((d*point.z+half_)/(2.*half_),0.,1.);
        // (Asked for its back and its hollow at the same place, or the one came through the other.)
        vec3 e=vec3(.04-.34*bend,q.y-.163*(smoothstep(.084,.416,half_)-smoothstep(.084,.416,-inside)),-d*half_);
        v=relative(lid,(f*vec4(e,1.)).xyz);
        reach=sqrt(max(0.,.524-sq(v.x)-sq(max(0.,v.y)*1.17)))+.075;
        float push=reach-d*v.z;
        push=.5*(push+sqrt(push*push+.012))*smoothstep(-.3,.02,v.y);
        float wide_=2.*half_, keeps_=max(wide_-.8*push,.42*wide_);
        push+=at_*(keeps_-wide_);
        // And pressed against it, its near edge curls forward.
        f[3].xyz+=(lid[2].xyz*d+lid[0].xyz*(.26+.25*(1.-at_)))*push;
        // Laid back it lies flat against the shell, and that came through its hollow: there its back goes out as far as it has to, and its hollow with it.
        float r2_=min(1.,sq(point.y/.446)+sq(point.z/.42));
        v=relative(lid,(f*vec4(mix(-.13,-.03,r2_)-.34*bend,q.yz,1.)).xyz);
        push=sqrt(max(0.,.545-sq(v.x)-sq(max(0.,v.y)*1.17)))+.04-d*v.z;
        f[3].xyz+=(lid[2].xyz*d+lid[0].xyz*.26)*.5*(push+sqrt(push*push+.0008))*smoothstep(-.2,-.05,v.y);
      }else{
` : ''}      float push=reach-abs(v.z)+.32*q.x;
      push=.5*(push+sqrt(max(0.,push*push+.004)))*smoothstep(-.185,-.038,v.y);
      f[3].xyz+=(lid[2].xyz*sign(v.z)+lid[0].xyz*.26)*push;
${own.lean ? '      }\n' : ''}    }
  }
  if(b==1) q.z*=1.-.11*smoothstep(.036,.26,-q.x+.057);
${own.lean ? '' : `  if(behind>0.&&b<9&&K!=Cheese&&K!=Wax&&K!=Crumb){
    // Seen through a thing he is flat, and whole: nothing of what is inside him, and nothing of his other side.
    float far=distance(f[3].xyz,eye), his_=distance(pose[b<4?0:4][3].xyz,eye);
    if(nearest!=0&&far>his_) q*=0.;
    if(K==Mouth||K==Tongue||K==Tape||K==Hem&&b==0||K==Whisker) q*=0.;
    vec3 to=normalize(relative(pose[0],eye));
    if((K==Glass&&dot(to,normalize(vec3(.807,0.,.59*sign(point.z))))<.3)||(K==Lid&&dot(to,normalize(vec3(.807,0.,.59*sign(data.x))))<.3)) q*=0.;
    if((K==Nose||K==Thread||K==Tooth||K==Brow)&&to.x<-.05) q*=0.;
  }
`}${own.lean ? `  if(K==Wax&&data.w>.5){
    // Bend the pull tab. In contact it follows the tread, otherwise it stands off a little and curls away, the more the nearer to its end.
    float lift=mien[0].y, start=.16*lift, even_=q.x*mix(-.98,1.1,lift), late=17.*lift*q.x*q.x*q.x;
    float twist=.3*lift*data.x*data.x;
    mat2 curl=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
    q.yz=curl*q.yz;
    n.yz=curl*n.yz;
    float a=start+.5*even_+.25*late, end_=start+even_+late;
    mat2 turn=mat2(-cos(end_),-sin(end_),sin(end_),-cos(end_));
    float root=.997+.017*smoothstep(0.,.2,data.x);
    q.xy=vec2(0.,-root)-q.x*(1.-sq(end_-start)/24.)*vec2(cos(a),sin(a))+q.y*turn[1];
    n.xy=turn*n.xy;
  }
` : ''}${own.bare}  Q=q; D=n;
  if(b>=9) Q.x+=data.x*(b==21?.117:long_);
  if(thin>0.&&K==Tape){
    vec3 v=transpose(mat3(f))*(eye-f[3].xyz);
    // Seen on its edge the strap is thinner than any pixel: there it lies under his skin.
    // Half on edge it was in it here and there, and that was a row of dots (2026-12-31).
    q.yz=vec2(-.04,0.)+(q.yz-vec2(-.04,0.))*mix(.84-.22*smoothstep(-.12,.08,q.y),1.,smoothstep(.29,.37,abs(dot(n,v))/max(.00001,length(v)*length(n))));
  }
  ${own.lean ? `// The cheese is heavy (hero/rolls.ts): nothing of it is below the ground it stands on, and what has no room there goes out to both sides.
  if((K==Wax||K==Cheese||K==Crumb)&&dot(face.xyz,face.xyz)>0.){
    float h=max(dot(face.xyz,q)+face.w,0.);
    q.z*=1.+.9*mien[0].x*exp(-h*h*80.);
    h=dot(face.xyz,q)+face.w;
    q+=face.xyz*.5*(sqrt(h*h+.0012)-h)/dot(face.xyz,face.xyz);
  }
  ` : ''}${own.grows}${own.lean ? '' : `if(tufts!=0){
    // Along his outline the wool stands up in tufts. Each has its place on him and is as long as he is round there: it grows as he turns it to the edge and is gone again before one looks straight at it. So none ever comes or goes.
    float t=float(int(nth+.5)/2)*.5, s=float(int(nth+.5)%2)*2.-1., a=data.z*6.2831853;
    vec3 way=normalize(relative(f,eye)-q);
    float px=pixelOf(f,transpose(mat3(f))*(eye-f[3].xyz)), c=dot(normalize(n),way), edge=smoothstep(-.45,-.15,c)*(1.-smoothstep(.16,.5,c));
    // From the front the strap is the outline of his cheeks: over it they had made a dotted line of it.
    if(K==Face&&q.x>.05) edge*=1.-smoothstep(.74,.9,way.x);
    // Combed back and down on his head, down on his chest, and along what is long.
    vec3 comb=(b==0||K==Collar?vec3(-.7,-.6,0.):b>=9?vec3(1.,0.,0.):vec3(-.1,-1.,0.))+.75*vec3(cos(a),sin(a),sin(3.*a)), hang=lagsIn(f);
    comb-=n*dot(n,comb);
    hang-=n*min(0.,dot(n,hang));
    float long_=(.03+.036*data.w*data.w)*edge;
    vec3 out_=n*.95+comb*.25, side=cross(way,out_+t*comb*.5);
    q+=long_*(out_*(t-.16)+t*t*(comb*.5+hang));
    q+=side/max(length(side),1e-5)*s*max(.0095,1.1*px)*(1.-.8*t)*min(1.,edge*1.3);
    fluff=vec3(1.+(.95-.45*t)*smoothstep(.3,.8,edge),s,t*edge*edge);
    if(b>=abs(down)) q=vec3(0.);
  }else if(down!=0){
    int corner=int(nth+.5);
    float t=float(corner/2)*.5;
    float s=float(corner%2)*2.-1.;
    float a=data.z*6.2831853;
    float hair=(K==Brow||K==Paw||K==Finger||K==Cord?.51:1.);
    float length_=(.014+.026*data.w*data.w)*hair;
    vec3 dir=vec3(cos(a),sin(a),sin(4.*a));
    vec3 tangent=dir-n*dot(n,dir);
    q+=length_*(n*(t-.19)+tangent*t*(.46+t));
    vec3 v=transpose(mat3(f))*(eye-f[3].xyz);
    vec3 side=cross(v,n+tangent);
    q+=side/max(length(side),.00001)*s*max(.001,pixelOf(f,v)*.53)*(1.-.86*t);
    fluff=vec3((.73-.39*t)*(.69+.31*data.z),0.,t);
    if(b>=abs(down)||(down<0&&b<2)) q=vec3(0.);
  }
`}  P=(f*vec4(q,1.)).xyz;
  mat3 c=cofactors(mat3(f));
  float det=dot(f[0].xyz,c[0]);
  N=c*n;
  // When printed on the ground he keeps the shading he had standing up.
  float span2=max(dot(f[0].xyz,f[0].xyz),max(dot(f[1].xyz,f[1].xyz),dot(f[2].xyz,f[2].xyz)));
  if(det<0.) N=-N;
  if(det*det<.15*span2*span2*span2) N+=mat3(f)*n*sqrt(max(0.,span2));
  if(K==Wool){
    // Comb the wool out from the chest into the sleeves and the haunches.
    mat4 chest=pose[4];
    vec3 delta=P-chest[3].xyz;
    float width=max(.0001,length(chest[2].xyz));
    float blend=1.-smoothstep(.44,.63,length(delta)/width);
    detail.z=blend;
    N=mix(N,delta*width*2.15,blend*.89);
  }
  gl_Position=vp*vec4(P,1.);
  if(nearer>0.){ vec4 near_=vp*vec4(P+normalize(eye-P)*nearer*length(f[0].xyz),1.); gl_Position.z=near_.z/near_.w*gl_Position.w; }
${own.lean ? '' : `  if(behind>0.) gl_Position.z=gl_Position.w*(1.-2.*${NEAR}/max(gl_Position.w-behind,.3));
`}${own.ends}}`
export const FIT = fitted(plain)
/** For whoever wants to know only where his corners are. */
export const WHERE = fitted({ ...plain, lean: true })
