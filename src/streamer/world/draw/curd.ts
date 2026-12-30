import { T } from '../../roll/tuning'
import { half } from './dairy'

// Each pocket is a sphere. The sun and the viewer both have to look through its opening.
export const CURD = `
uniform vec3 soleA,soleB;
const vec2 wedge=vec2(${Math.sin(T.wedge)},${Math.cos(T.wedge)});
const vec3 HOLE_SIDE[12]=vec3[12](
  vec3(-.49,.34,.2),vec3(.115,.615,.132),vec3(.215,.118,.186),vec3(.631,.29,.094),
  vec3(.492,-.37,.156),vec3(-.281,-.064,.082),vec3(-.53,-.37,.145),vec3(-.119,.362,.052),
  vec3(.39,-.62,.075),vec3(-.16,.72,.045),vec3(-.68,.02,.05),vec3(.42,.45,.04));
const vec3 HOLE_BACK[12]=vec3[12](
  vec3(.47,.38,.19),vec3(-.2,.55,.16),vec3(-.245,.052,.18),vec3(-.62,.2,.09),
  vec3(-.5,-.36,.17),vec3(.26,-.02,.09),vec3(.56,-.3,.15),vec3(.12,.3,.055),
  vec3(-.387,-.592,.087),vec3(.2,.7,.06),vec3(.7,.06,.05),vec3(-.45,.42,.045));
const vec3 HOLE_TREAD[23]=vec3[23](
  vec3(.95,.09,.15),vec3(1.33,-.17,.075),vec3(1.62,.12,.1),vec3(2.02,-.1,.165),
  vec3(2.42,.18,.07),vec3(2.72,-.14,.09),vec3(3.06,.06,.155),vec3(3.5,-.18,.08),
  vec3(3.74,.13,.11),vec3(4.16,-.06,.165),vec3(4.56,.18,.075),vec3(4.8,-.15,.1),
  vec3(5.2,.08,.14),vec3(5.48,-.18,.06),
  vec3(.86,-.19,.057),vec3(1.27,.177,.039),vec3(1.62,-.12,.05),vec3(2.25,.09,.044),
  vec3(2.62,.093,.106),vec3(3.21,-.18,.044),vec3(3.43,.092,.059),vec3(4.48,-.196,.06),vec3(5.05,-.2,.042));
const vec3 HOLE_CUT[6]=vec3[6](
  vec3(.32,.18,.13),vec3(.66,-.17,.16),vec3(.8,.24,.08),vec3(.45,-.32,.07),
  vec3(.2,-.12,.06),vec3(.56,.33,.05));
vec4 holeAt(vec3 p,int surface,out float rim){
  vec4 best=vec4(0.);
  rim=9.;
  float s=p.x<0.?-1.:1.;
  if(surface==0){
    float side=sign(p.z);
    for(int i=0;i<12;i++){
      vec3 h=side>0.?HOLE_SIDE[i]:HOLE_BACK[i];
      float d=length(p.xy-h.xy)-h.z;
      if(d<rim){rim=d; best=vec4(h.xy,side*(${half}-.36*h.z),h.z*1.063);}
    }
  }else if(surface==1){
    float a=atan(p.x,-p.y);
    if(a<0.) a+=6.2831853;
    for(int i=0;i<23;i++){
      vec3 h=HOLE_TREAD[i];
      float d=length(vec2(a-h.x,p.z-h.y))-h.z;
      if(d<rim){
        rim=d;
        best=vec4((.996-.36*h.z)*vec2(sin(h.x),-cos(h.x)),h.y,h.z*1.063);
      }
    }
  }else{
    vec2 along=vec2(s*wedge.x,-wedge.y), inward=vec2(s*wedge.y,wedge.x);
    for(int i=0;i<6;i++){
      vec3 h=HOLE_CUT[i];
      h.y*=s;
      float d=length(vec2(length(p.xy)-h.x,p.z-h.y))-h.z;
      if(d<rim){rim=d; best=vec4(along*h.x+inward*.3*h.z,h.y,h.z*1.044);}
    }
    // The knife has cut into two of the pockets on the side.
    vec4 h=s>0.?vec4(.39,-.62,${half}-.027,.0797):vec4(-.387,-.592,-${half}+.03132,.0925);
    float d=length(p-h.xyz)-h.w;
    if(d<rim){rim=d; best=h;}
  }
  return best;
}

vec3 dairy(vec3 n,vec3 m,vec3 V,float sun,vec4 nap,vec4 fleck,vec4 around,float px){
  mat3 B=mat3(pose[0]);
  vec3 look=safe(-V*B), light=safe(key*B), hv=safe(V+key);
  float side=abs(Q.z), r=length(Q.xy);
  float edge=shine(1.-sat(dot(n,V)),3.);
  float fine=1.-smoothstep(.004,.022,px);
  float damp=(nap.g-.5)*.08+(fleck.b-.5)*.09;
  vec3 lit;
  if(K==Wax||(K==Crumb&&(r>.975||(side>.471&&r>.875)))){
    // Broad thumb marks under the polish, and small dents from all he has been over. They turn with it: so what shines breaks up and wanders.
    vec3 thumbs=sin(Q*13.+Q.yzx*5.)*sin(Q.zxy*9.-Q*4.), dents=sin(Q*31.+Q.yzx*11.)*sin(Q.zxy*23.-Q*8.);
    vec3 w=safe(n+safe(B*(thumbs+.001))*.075+safe(B*(dents+.001))*.07+safe(B*(fleck.rgb-.5))*.024);
    float thin=1.-smoothstep(.0,.105,min(detail.y,1.-detail.y)+damp*.18);
    float scratch=smoothstep(.8,.99,nap.r)*smoothstep(.52,.81,fleck.r)*fine;
    vec3 red=mix(vec3(.364,.008,.01),vec3(.56,.015,.014),.5+dents.x*.2+thumbs.y*.24+damp);
    red=mix(red,vec3(1.,.25,.045),.39*thin+.59*scratch);
    float l=sat(dot(w,key))*sun;
    lit=painted(red,w,sun,around,.85);
    // In shade it stays red wax, and does not turn to plum.
    lit=mix(red*dot(lit/max(red,vec3(.004)),vec3(.5,.35,.15))*vec3(1.12,1.,.9)+red*shade*.16,lit,smoothstep(0.,.4,l));
    lit+=glow*vec3(.086,.003,.002)*(1.-sat(dot(key,w)));
    vec3 r_=reflect(-V,w);
    lit+=vec3(1.,.86,.74)*bright(mirrored(r_,around,.2))*(.015+.13*edge)+vec3(1.,.9,.78)*bright(top)*around.a*(.05*smoothstep(.35,.8,r_.y)+.3*smoothstep(.8,.96,r_.y));
    lit+=glow*sun*(vec3(.22,.16,.12)*shine(dot(w,hv),26.)+vec3(.55,.47,.4)*shine(dot(w,hv),150.));
  }else{
    int surface=K==Crumb?2:abs(m.z)>.7?0:1;
    float rim;
    vec4 h=holeAt(Q,surface,rim);
    float aa=clamp(px*.53,.0006,.03);
    rim+=.0012*(fleck.g-.5);
    float inside=1.-smoothstep(-aa,aa,rim);
    // The larger the hole, the rounder its rim.
    float lip=1.-smoothstep(0.,.014+.17*h.w,abs(rim));
    float rind=surface==1?side*2.67:surface==2?max(r,side*1.85):r;
    float cut=detail.x>.5?1.:dot(vec2(abs(Q.x),Q.y),wedge.yx);
    float crumbs=surface==2?1.:1.-smoothstep(0.,.038,cut);
    float pore=smoothstep(.11,.45,.54-fleck.g)+smoothstep(.23,.46,.48-nap.g);
    vec3 base=mix(vec3(1.,.68,.17),vec3(1.,.434,.055),smoothstep(.33,.9,rind));
    base+=vec3(.03,.11,.08)*crumbs;
    base*=1.+damp+fine*(.12+.34*crumbs)*(nap.a-.5)-pore*(.17+.19*crumbs);
    vec3 toward=h.xyz-Q;
    vec3 grain=(nap.rgb-.5)*(.05+.12*crumbs)*fine+(fleck.rgb-.5)*.088;
    vec3 w=safe(B*(m+grain+safe(toward-m*dot(toward,m))*lip*.79));
    float l=dot(w,key);
    lit=painted(base,w,sun,around,.85);
    lit+=glow*vec3(.34,.164,.019)*(1.-sun*smoothstep(-.4,.72,l));
    lit+=glow*vec3(.175,.115,.03)*(lip+.72*crumbs+edge*.5);
    lit+=glow*sun*(.065+.1*crumbs)*shine(dot(w,hv),33.)*(.4+nap.a);
    lit*=1.-.27*smoothstep(.836,.89,rind);
    if(inside>0.){
      vec3 o=Q-h.xyz;
      float b=dot(o,look);
      float t=max(0.,-b+sqrt(max(b*b-dot(o,o)+h.w*h.w,0.)));
      vec3 x=Q+look*t, wall=safe(h.xyz-x), ww=safe(B*wall);
      float deep=sat(dot(Q-x,m)/max(h.w,.0001));
      // A ray that escapes through the knife cut sees the scene beyond the cheese.
      if(detail.x<.5&&rim<0.&&(dot(vec2(abs(x.x),x.y),wedge.yx)<-.002||
          (surface==2&&abs(x.z)>${half}+.002))) discard;
      vec3 hit=x+light*(2.*max(dot(wall,light),0.)*h.w);
      float over=surface==1?length(hit.xy)-.996:dot(hit-Q,m);
      float lights=smoothstep(-.02,.025,over)*smoothstep(-.05,.02,dot(light,m))*sun;
      float sky=sat(.36+.4*dot(wall,m)+.6*ww.y);
      vec3 pit=mix(vec3(1.,.47,.063),vec3(.84,.185,.012),deep);
      vec3 pocket=painted(pit,ww,lights,around,.52);
      pocket*=mix(1.,.26+.81*sky,(1.-lights)*smoothstep(.0,.28,deep));
      pocket+=glow*pit*vec3(.23,.22,.02)*(.23+.77*sky);
      pocket+=glow*lights*.21*shine(dot(ww,hv),35.);
      pocket+=glow*vec3(.23,.115,.018)*lip*sky;
      lit=mix(lit,pocket,inside);
    }
  }
  float d=min(distance(P,soleA),distance(P,soleB));
  return lit*(1.-.73*exp(-sq(d*8.4))-.23*exp(-sq(d*3.4)));
}
`
