import { AIR } from './light'
import { COMMON } from './shade'
import { names } from './sculpt'
import { vary } from './fit'

export const FELT = `
${AIR}
${COMMON}
${names}
#define PORT in
${vary}
uniform sampler2D yarn;
uniform float ghost, his; // how much of him one sees through what hides him; 0: he himself
// These shades were mixed as they stand on a screen. Until every one of them is light, the light comes here as it looks.
vec3 sunny,dusky,above_,foot_;
vec4 round_;
vec3 painted(vec3 c,vec3 n,float sun){return dis(painted(lin(c),n,sun,round_,.35)*film.x);}
void develop(vec3 n){
  round_=about(P,n);
  sunny=dis(min(glow*film.x,1.)); dusky=dis(min(shade*film.x*1.6,1.)); above_=dis(min(top*film.x,1.)); foot_=dis(min(low*film.x,1.));
}
#undef glow
#undef shade
#undef top
#undef low
#define glow sunny
#define shade dusky
#define top above_
#define low foot_

out vec4 color;
vec3 safe(vec3 n){return n/max(.000001,length(n));}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float spot(vec2 q){return exp(-dot(q,q));}
float shine(float x,float y){return pow(max(x,0.),y);}

vec4 fleece(vec3 q,vec3 d){
  vec3 a=d*d;
  a=a*a;
  a/=max(dot(a,vec3(1.)),.0001);
  return texture(yarn,q.yz)*a.x+texture(yarn,q.zx)*a.y+texture(yarn,q.xy)*a.z;
}
vec3 brown=vec3(.673,.393,.228), cream=vec3(1.,.901,.686), rose=vec3(1.,.514,.455);
vec3 thread=vec3(.174,.065,.075);
vec3 flash=vec3(1.,.986,.916);

vec3 bead(vec3 n,vec3 V,vec3 R,vec3 d,vec3 base,float h){
  float side=sign(Q.z);
  vec3 horizontal=vec3(-.59*side,0.,.807);
  vec2 q=vec2(dot(d,horizontal),d.y);
  vec2 iris=q-vec2(colour.z-.48*side,colour.w)*.49;
  if(extra.y>0.) iris+=extra.y*vec2(cos(extra.z*.18),sin(extra.z*.18))*side*.54;
  float r=length(iris);
  vec3 glass=vec3(.026,.012,.024);
  float warm=(1.-smoothstep(.78,.92,r))*smoothstep(.565,.613,r);
  warm*=.96+.068*sin(64.*atan(iris.y,abs(iris.x)+.0001));
  glass+=vec3(.427,.191,.054)*warm*(.51-.59*iris.y);
  glass=mix(glass,cream,smoothstep(.91-.15*face.y,.96-.15*face.y,r)*face.y*.87);
  if(K==Nose) glass=vec3(.059,.033,.046)+.047*sat(-n.y);
  float fres=shine(1.-sat(dot(n,V)),3.);
  glass+=mix(vec3(.04,.024,.034),top*.23+.026,smoothstep(-.24,.08,R.y))*(.62+fres);
  glass+=fres*vec3(.25,.214,.153)+vec3(.183,.124,.083)*spot(vec2((R.y+.66)*5.,.52));
  vec3 right=safe(cross(vec3(0.,1.,0.),V));
  vec2 p=vec2(dot(n,right),dot(n,cross(V,right)));
  vec2 window_=(p-vec2(-.275,.374))*vec2(6.,5.14);
  float pane=length(window_)*.68+.32*max(abs(window_.x),abs(window_.y));
  float glint=1.-smoothstep(.73,1.03,pane);
  glint+=.86*spot((p-vec2(.19,.57))*13.)+.58*spot((p-vec2(.43,-.334))*14.);
  glass+=flash*(glint*(K==Nose?.64:1.)+shine(h,166.)*.78);
  glass+=vec3(.15,.21,.28)*spot(window_*.6);
  if(K==Nose) return glass;
  float arch=.14-.38*q.x*q.x;
  float shut=smoothstep(.07,.91,face.x);
  float upper=mix(.94+.15*face.y,arch,shut);
  float lower=mix(-.94-.1*face.y,arch,shut);
  float lid=max(q.y-upper,lower-q.y);
  float seam=1.-smoothstep(.055,.139,abs(q.y-upper));
  vec3 wool=base*(.78+.2*q.y);
  wool=mix(wool,thread,seam);
  return mix(glass,wool,smoothstep(-.06,-.002,lid));
}

float bolt(vec2 q){
  float y=q.y;
  float x=q.x-y*.31;
  float a=max(max(x-.12,-.29-x),max(y-.734,-.08-y));
  float b=max(max(x-.36,-.08-x-.16*y),max(y-.115,-.771-y));
  b=max(b,x-.36-.47*y);
  return 1.-smoothstep(-.01,.016,min(a,b));
}

// Honey in the light, apricot in the lips of the holes. Two little pools of occlusion
// follow the soles even when the sun is behind the mountain.
uniform vec3 soleA,soleB;
vec3 dairy(vec3 n,vec3 R,float h,float sun,vec4 nap,vec4 tufts){
  float wax=K==Wax?1.:0.;
  float hole=wax>0.?0.:detail.x;
  float l=dot(n,key);
  float damp=(nap.g-.5)*.087+(tufts.b-.5)*.142;
  float speck=smoothstep(.57,.81,tufts.b)*sat((nap.g-.4)*3.);
  // A warm butter-to-honey paste keeps the rind bright without turning the cheese lemon yellow.
  vec3 base=mix(vec3(.98,.704,.14),vec3(1.,.815,.28),sat(n.y+.32));
  base+=vec3(.02,.82,.64)*(damp-.137*speck);
  vec3 light=mix(shade,glow,.63+.24*n.y);
  vec3 lit=base*light*(.98+.14*l-.32*(1.-sun));
  lit+=vec3(.131,.082,.026)*(.84-.41*l);
  lit=mix(lit,painted(base,n,sun),.31);
  lit+=vec3(.19,.147,.061)*sat(-l*.74+.31);
  lit+=flash*(.17*speck+.066*tufts.a)*sun;
  float warm=smoothstep(.06,.55,hole);
  lit=mix(lit,vec3(.922,.403,.039)*light,warm*.54);
  lit*=1.-(.18+.24*sat(-l))*hole;
  lit+=vec3(.177,.129,.073)*shine(h,27.)*sun*(.34+nap.a+.79*speck);
  if(K==Crumb) lit+=vec3(.87,.73,.36)*(nap.g-.45)*.29;
  if(wax>0.){
    vec3 red=vec3(.956,.081,.093)+damp*.46;
    lit=mix(painted(red,n,sun),red*light*(.87+.39*l+.16*n.y),.56);
    lit+=vec3(.189,.071,.012)*sat(-l);
    lit+=mix(low,glow,.52)*(.13*smoothstep(.14,.32,R.y)+.38*shine(h,34.)*sun);
    lit*=.88+.17*tufts.g;
  }
  float d=min(distance(P,soleA),distance(P,soleB));
  float touch=exp(-sq(d*8.61));
  return lit*(1.-.76*touch-.23*exp(-sq(d*3.5)));
}

void main(){
  vec3 n=safe(N),d=safe(D),V=safe(eye-P),R=reflect(-V,n);
  float e=sat(dot(n,V)),l=dot(n,key),h=sat(dot(n,safe(V+key)));
  float sun=sunbeam(P,n);
  develop(n);
  float scale_=length(fwidth(Q));
  float fine=1.-smoothstep(.003,.012,scale_);
  vec4 nap=fleece(Q*2.65,d);
  vec4 tufts=fleece(Q*.739,d);
  float fibre=nap.r-.5+.68*(nap.g-.5)+.45*(nap.a-.5)+.54*(tufts.b-.5);
  float grain=.18*(nap.b-.5)+.039*(tufts.r-.5);
  float edge=shine(1.-e,2.7);
  float ao=1.;
  float fuzz=1.;
  vec3 c=brown;
  if(K==Face||K==Glass){
    float z=abs(Q.z);
    float snout=(.009-Q.y-.182*smoothstep(.128,.366,z)+.032*sin(z*17.)+grain);
    float mask=smoothstep(-.053,.046,snout)*smoothstep(.21,.52,Q.x+grain);
    c=mix(c,cream,mask);
    float blush=spot((vec2(z,Q.y)-vec2(.443,-.199))*vec2(8.,13.))*smoothstep(.17,.51,Q.x);
    c=mix(c,rose,blush*.86);
    float socket=spot(vec2((z-.364)*5.7,Q.y*5.8))*smoothstep(.31,.47,Q.x);
    ao-=.79*socket+.21*smoothstep(.148,.32,Q.y);
    float chin=spot(vec2(z*11.,(Q.y+.348)*22.));
    ao-=.24*chin;
    float whiskers=0.;
    for(int i=-1;i<=1;i++){
      float k=float(i);
      whiskers+=spot(vec2((z-.317-.029*k)*82.,(Q.y+.238-k*.04)*95.));
    }
    ao-=.27*whiskers;
    c=mix(c,vec3(.99,.223,.126),.71*colour.y);
    if(K==Glass){ c=brown; ao=1.; }
  }else if(K==Ear){
    float inner=(1.-smoothstep(.79,.897,detail.x+grain*.5))*smoothstep(.445,.51,detail.y);
    c=mix(c,mix(vec3(.892,.32,.31),vec3(1.,.63,.55),detail.x),inner);
    ao-=.21*(1.-smoothstep(.0,.098,abs(detail.x-.832)))*inner;
  }else if(K==Coat){
    c=mix(c,cream,smoothstep(.277,.367,Q.x+grain-Q.y*.15));
    // Keep the shoulder fold soft. A dark horizontal band makes the neck look cut from a second piece.
    ao-=.14*smoothstep(-.2,.24,Q.y);
  }else if(K==Paw||K==Finger||K==Cord) c=rose;
  else if(K==Wool) ao=mix(.78+.22*smoothstep(.05,.73,detail.x),1.-.47*smoothstep(-.2,.24,detail.w),detail.z);
  else if(K==Whisker||K==Thread||K==Brow) c=thread;
  else if(K==Stitch||K==Seam) c=vec3(1.,.75,.482);
  else if(K==Tooth) c=flash;
  else if(K==Mouth) c=vec3(.222,.036,.059);
  else if(K==Tongue) c=vec3(.994,.264,.287);
  else if(K==Tape||K==Hem) c=vec3(.28,.126,.088);
  else if(K==Hat||K==Cheese||K==Crumb) c=vec3(1.,.762,.068);
  else if(K==Wax) c=vec3(.89,.11,.06);
  else if(K==Badge){
    float r=length(detail.xy);
    c=mix(vec3(.924,.077,.048),flash,max(bolt(detail.xy),smoothstep(.89,.917,r+grain*.13)));
  }
  if(K==Cord){
    float twist=18.84956*(detail.y+detail.x*.30556);
    c*=.887+.127*cos(twist)+.038*cos(twist*4.);
  }
  if(K==Finger) ao=.66+.34*smoothstep(.25,.82,detail.y);
  if(K==Paw) ao=.77+.23*smoothstep(-.074,.03,Q.y);
  if(K==Hat||K==Badge||K==Nose||K==Tooth||K==Whisker||K==Cheese||K==Wax||K==Crumb) fuzz=0.;
  vec3 cloth=painted(c,n,sun);
  vec3 ambient=mix(shade,glow,.47+.29*n.y);
  vec3 lit=mix(cloth,c*ambient*(.935+.23*l+.138*n.y),.63);
  lit+=c*vec3(.165,.098,.048)*sat(-n.y);
  lit*=ao*(1.+fibre*fuzz*.45);
  lit+=edge*mix(low,glow,.64)*(.134+.21*fuzz)*(.67+1.05*sat(-dot(V,key)));
  if(K==Wool) lit+=vec3(.042,.025,.003)*sat(-n.y);
  if(K==Paw||K==Finger) lit+=vec3(.079,.04,.004)*sat(-n.y);
  if(K==Tape) lit=c*(.94+.17*nap.r+.24*abs(n.y));
  if(K==Ear) lit+=vec3(.42,.122,.067)*sat(-l)*(.8-.36*detail.x);
  if(K==Hat||K==Badge){
    vec3 reflected=mix(vec3(.333,.111,.043),mix(low,top,sat(R.y)),smoothstep(-.055,.021,R.y));
    lit=mix(lit,reflected,.079+.298*edge);
    lit+=flash*(shine(h,48.)*.21+shine(h,208.)*.83)*sun*(K==Badge?.46:1.);
    lit+=flash*(.14+.071*nap.a)*smoothstep(.65,.75,R.y);
    // Hairline scuffs turn white only when the sky hits them.
    float scuff=smoothstep(.715,.97,nap.r)*smoothstep(.53,.89,tufts.r);
    lit+=flash*fine*scuff*(.07+.22*sat(R.y));
    if(K==Badge){
      float worn=smoothstep(.814,.98,length(detail.xy))*smoothstep(.47,.72,nap.b);
      lit=mix(lit,cream,.68*worn);
    }
  }
  if((K==Paw||K==Finger)&&detail.w>.5){
    lit=vec3(1.,.64,.052)*(.86+.31*n.y)+shine(h,47.)+smoothstep(.36,.42,R.y)*.26;
  }
  if(K==Mouth){
    lit=mix(vec3(.092,.017,.041),vec3(.338,.065,.071),smoothstep(.1,1.,detail.y)*.78);
    if(face.z<-.5&&face.z>-1.5){
      float x=cos(6.283185*detail.x)*detail.y;
      lit=mix(cream,thread,.45*smoothstep(.82,.96,cos(14.*x)));
    }
  }
  if(K==Thread){
    float twist=sin(detail.y*106.81+dot(d,vec3(1.,.55,0.)));
    lit*=.97+.21*twist;
    lit+=vec3(.061,.035,.024)*smoothstep(.38,.99,twist)*(.57+.43*e);
    lit+=vec3(.12,.01,.02)*detail.z;
  }
  if(K==Glass||K==Nose) lit=bead(n,V,R,d,lit,h);
  if(K==Wax||K==Cheese||K==Crumb) lit=dairy(n,R,h,sun,nap,tufts);
  lit+=dis(min(lamplight(lin(c),P,n)*film.x,1.));
#if AS_GREY
  lit=painted(vec3(.82),n,sun);
#elif AS_CARD
  lit=mix(lit,c,.23)*(.97+.13*tufts.b);
#elif AS_OLD
  lit=floor(lit*6.+.5)/6.;
#endif
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1);
  // Under it one still has to find him: then he is nearly all there, and only a little green (surface.ts has the same for what he wears).
  float dived=smoothstep(0.,.12,under);
  lit=mix(lit,mix(vec3(.3,.78,.82),top,.35)*mix(shade,vec3(1.),.6),dived*(ghost>0.?.3:.62));
  lit=mix(lit,vec3(1.,.99,.95),(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  float alpha=1.;
  if(fluff>0.){
    lit+=glow*(.08+.49*sat(-dot(V,key))+.17*edge);
    alpha=fluff*(.32+.68*edge);
  }
  lit=lin(lit)/film.x;
  float here=ghost>0.?mix(ghost,.86,dived)+(1.-ghost)*.45*smoothstep(.45,.85,1.-e)*(1.-dived):1.-SOLID;
#if AS_OLD
  here=his;
#else
  if(his<.5) { lit=hazy(lit,length(P-eye),-V,P.y); here=1.; }
#endif
  // The picture knows him by its fourth number. A fibre covers it as far as it is there.
  color=fluff>0.?vec4(packed(lit)*alpha,alpha):vec4(packed(lit),here);
}`
