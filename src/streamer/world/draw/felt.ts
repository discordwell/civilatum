import { CURD } from './curd'
import { AIR } from './light'
import { COMMON } from './shade'
import { MIEN } from './mien'
import { names } from './sculpt'
import { vary } from './fit'

export const FELT = `
${AIR}
${COMMON}
${names}
#define PORT in
${vary}
uniform sampler2D yarn;
uniform float pale; // above 0: only a picture of him, as he was on his best run, and so much of it is there
uniform float ghost, his; // how much of him one sees through what hides him; 0: he himself
uniform highp mat4 pose[40];
${MIEN.replace('uniform vec4','uniform highp vec4')}
vec3 safe(vec3 n){return n/max(.000001,length(n));}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float shine(float x,float y){return pow(max(x,0.),y);}
${CURD}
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



float spot(vec2 q){return exp(-dot(q,q));}


vec4 fleece(vec3 q,vec3 d){
  vec3 a=d*d;
  a=a*a;
  a/=max(dot(a,vec3(1.)),.0001);
  return texture(yarn,q.yz)*a.x+texture(yarn,q.zx)*a.y+texture(yarn,q.xy)*a.z;
}
vec3 brown=vec3(.79,.5,.3), cream=vec3(1.,.95,.855), rose=vec3(1.,.55,.48);
vec3 thread=vec3(.174,.065,.075);
vec3 flash=vec3(1.,.986,.916);

/** An eye of glass, or his nose. d is the place on the ball, as his head sees it. */
vec3 bead(vec3 n,vec3 V,vec3 R,vec3 d,float h){
  float side=sign(Q.z);
  vec3 glass=vec3(.026,.012,.024);
  if(K==Glass){
    // The iris is a disc on the ball, turned with it to where he looks (gazes() in mien.ts).
    vec3 x=safe(cross(vec3(0.,1.,0.),gaze)), y=cross(gaze,x);
    float ahead=dot(d,gaze);
    vec2 iris=vec2(dot(d,x),dot(d,y));
    if(ahead<0.) iris=safe(vec3(iris,0.)).xy*(2.-length(iris));
    // Afraid it is small, with white all round. The farther one is seen from the side: narrower, so that there is white on its outer side too.
    iris*=1.+.42*face.y;
    iris.x*=1.+.2*hour.z;
    float r=length(iris);
    // Amber round a wide black middle, dark at the top where the brow shades it; round that a thin dark line, and then white in every mood: by the side on which it is one knows where he looks.
    float ring=smoothstep(.47,.54,r)*(1.-smoothstep(mix(.77,.8,face.y),mix(.83,.89,face.y),r));
    ring*=.94+.06*sin(64.*atan(iris.y,abs(iris.x)+.0001));
    glass=mix(glass,mix(vec3(.27,.13,.05),vec3(.74,.42,.14),sat(.5-.75*iris.y)),ring);
    glass=mix(glass,cream*mix(.7+.3*sat(dot(n,V)*1.6),1.,face.y),smoothstep(mix(.83,.93,face.y),mix(.88,.98,face.y),r)*.87);
    // Stars before them: round and round it goes.
    if(extra.y>0.){
      float wind=sin(atan(iris.y,iris.x+1e-5)*side+r*13.-extra.z*.21), e_=max(fwidth(r)*13.,.12);
      glass=mix(glass,mix(cream,vec3(.12,.05,.06),smoothstep(-e_,e_,wind)),sat(extra.y*1.6)*(1.-smoothstep(1.05,1.2,r)));
    }
  }else glass=vec3(.059,.033,.046)+.047*sat(-n.y);
  float fres=shine(1.-sat(dot(n,V)),3.);
  glass+=mix(vec3(.04,.024,.034),top*(K==Nose?.23:.12)+.02,smoothstep(-.24,.08,R.y))*(.62+fres);
  float day=.25+.75*smoothstep(.35,.9,glow.g);
  glass+=day*(fres*vec3(.25,.214,.153)+vec3(.183,.124,.083)*spot(vec2((R.y+.66)*5.,.52)));
  // The window stands where the sun is, on the upper half of the ball, and a small one opposite.
  vec3 right=safe(cross(vec3(0.,1.,0.),V)), up_=cross(V,right), H=safe(V+key);
  vec2 p=vec2(dot(n,right),dot(n,up_)), sun_=vec2(dot(H,right),dot(H,up_));
  sun_=K==Nose?vec2(-.275,.374):vec2(clamp(sun_.x,-.36,.36),clamp(sun_.y,.26,.42))+hour.xy;
  vec2 window_=(p-sun_)*vec2(6.,5.14)*(K==Nose?1.:.86);
  float pane=length(window_)*.72+.28*max(abs(window_.x),abs(window_.y));
  float glint=(1.-smoothstep(.72,1.02,pane))*(K==Nose?.72:.86);
  glint+=.63*spot((p+sun_*vec2(1.05,.9))*13.);
  glass+=flash*(glint*(K==Nose?.64:1.)+shine(h,166.)*.42);
  // The lid throws its shadow on the ball.
  if(K==Glass) glass*=.42+.58*smoothstep(.0,.34,-dot(d,brim));
  return glass;
}

float bolt(vec2 q){
  float y=q.y;
  float x=q.x-y*.31;
  float a=max(max(x-.12,-.29-x),max(y-.734,-.08-y));
  float b=max(max(x-.36,-.08-x-.16*y),max(y-.115,-.771-y));
  b=max(b,x-.36-.47*y);
  return 1.-smoothstep(-.01,.016,min(a,b));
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
  // The thread of his lips is dark, and has no light of its own at the far corner of his mouth.
  float edge=shine(1.-e,2.7)*(K==Thread?1.-.9*hour.z:1.);
  vec3 to=sunward(n,V);
  vec2 lies=inwards(e);
  float hairs=3.*fwidth(fluff.y); // of a tuft: how many of its hairs a pixel is broad
  // Other mice, and he where there is no sun, have the plain light from behind.
  float plain_=1.-his*worn_();
  float ao=1.;
  float fuzz=1.;
  vec3 c=brown;
  if(K==Face){
    vec3 Q=detail.xyz;
    float z=abs(Q.z);
    // His muzzle and his cheeks, up to under his eyes and far round to the sides: of all that he is this is the brightest, from wherever one looks.
    float snout=(.065-Q.y-.105*smoothstep(.14,.42,z)+.024*sin(z*17.)+grain);
    float mask=smoothstep(-.05,.045,snout)*smoothstep(.03,.27,Q.x+grain);
    c=mix(c,cream,mask);
    float blush=spot((vec2(z,Q.y)-vec2(.443,-.199))*vec2(8.,13.))*smoothstep(.17,.51,Q.x);
    c=mix(c,rose,blush*.6);
    float socket=spot(vec2((z-.364)*5.7,Q.y*5.8))*smoothstep(.31,.47,Q.x);
    ao-=.5*socket+.21*smoothstep(.148,.32,Q.y);
    float chin=spot(vec2(z*11.,(Q.y+.348)*22.));
    ao-=.24*chin;
    float whiskers=0.;
    for(int i=-1;i<=1;i++){
      float k=float(i);
      whiskers+=spot(vec2((z-.27-.012*k)*82.,(Q.y+.2-k*.036)*95.));
    }
    ao-=.27*whiskers;
    c=mix(c,vec3(.99,.223,.126),.71*colour.y);
  }else if(K==Lid){
    // Its edge is a dark seam; behind that the wool of his forehead, and where it goes into the socket it is darker.
    c=mix(brown*1.04,thread,1.-smoothstep(.1,.2,detail.y));
    c=mix(c,vec3(.99,.223,.126),.71*colour.y);
    ao=1.-.45*smoothstep(.5,1.,detail.y);
  }else if(K==Ear){
    float inner=(1.-smoothstep(.79,.897,detail.x+grain*.5))*smoothstep(.445,.51,detail.y);
    c=mix(c,mix(vec3(.892,.32,.31),vec3(1.,.63,.55),detail.x),inner);
    ao-=.21*(1.-smoothstep(.0,.098,abs(detail.x-.832)))*inner;
  }else if(K==Coat){
    c=mix(c,cream,smoothstep(.17,.26,Q.x+grain-Q.y*.15));
  }else if(K==Paw||K==Finger) c=rose;
  else if(K==Cord) c=mix(brown,rose,smoothstep(2.9,5.4,detail.x+grain*4.));
  else if(K==Wool) ao=mix(.84+.16*smoothstep(.05,.73,detail.x),1.,detail.z); // where it runs into the chest it is lit as the chest is
  else if(K==Whisker||K==Thread) c=thread;
  else if(K==Brow){ c=vec3(.255,.105,.061); fuzz=.72; }
  else if(K==Stitch||K==Seam) c=vec3(1.,.75,.482);
  else if(K==Collar) { c=brown; ao=1.; }
  else if(K==Patch) c=vec3(.93,.74,.54);
  else if(K==Tooth) c=flash;
  else if(K==Mouth) c=vec3(.42,.06,.075);
  else if(K==Tongue) c=vec3(.994,.264,.287);
  // Under the brim one sees what the helmet is padded with: as dark as the strap that was a gap over his forehead.
  else if(K==Tape||K==Hem) c=K==Hem&&D.y<-.9?vec3(.72,.5,.34):vec3(.28,.126,.088);
  else if(K==Hat) c=vec3(1.,.82,.09); // the only pure yellow there is
  else if(K==Cheese||K==Crumb) c=vec3(.9,.64,.2);
  else if(K==Wax) c=vec3(.7,.08,.09);
  else if(K==Badge){
    float r=length(detail.xy);
    c=mix(vec3(.924,.077,.048),flash,max(bolt(detail.xy),smoothstep(.89,.917,r+grain*.13)));
  }
  // The outer half of a tuft is lighter, as wool is where the light gets through it.
  if(fluff.x>1.) c=mix(c,max(c,vec3(1.,.851,.627)),.7*smoothstep(.3,.85,fluff.z));
  if(K==Cord){
    float twist=18.84956*(detail.y+detail.x*.30556);
    c*=.887+.127*cos(twist)+.038*cos(twist*4.);
  }
  if(K==Finger) ao=.78+.22*smoothstep(.1,.7,detail.y);
  if(K==Paw) ao=.77+.23*smoothstep(-.074,.03,Q.y);
  if(K==Hat||K==Badge||K==Nose||K==Tooth||K==Whisker||K==Cheese||K==Wax||K==Crumb) fuzz=0.;
  // The inner side of the rind that is further off.
  if(ghost>0.&&K==Wax&&D.z*sign(Q.z)<-.15) discard;
  // Lying there after a fall his wheel is no outline in the grass: the blades lie down round it (tread.ts).
  if(ghost>0.&&foot.w<=0.&&(K==Wax||K==Cheese||K==Crumb)) discard;
  if(ghost>0.&&K!=Wax&&K!=Cheese&&K!=Crumb){
    if(K==Nose) c=vec3(.07,.045,.055);
    if(K==Glass){
      vec3 x=safe(cross(vec3(0.,1.,0.),gaze)), axis=safe(vec3(.807,0.,.59*sign(Q.z)));
      float r=length(vec2(dot(d,x),dot(d,cross(gaze,x))));
      c=mix(vec3(.05,.03,.045),vec3(.62,.33,.1),smoothstep(.5,.56,r)*(1.-smoothstep(.8,.88,r)));
      c=mix(c,flash,1.-smoothstep(.14,.19,length(vec2(dot(n,safe(cross(vec3(0.,1.,0.),V)))+.25,n.y-V.y-.34))));
      // Under his lid or in his head: there comes something else.
      if(dot(d,brim)>0.||dot(d,axis)<.36) discard;
    }
    vec3 flat_=c*(.9+.16*n.y)*(bright(glow)*.62+bright(shade)*.4);
    color=vec4(packed(lin(flat_)/film.x),ghost);
    return;
  }
  // It is his face that lamp is held for: there it is strongest, and stays a little in the sun too, where the brim and the strap throw their shadows.
  // The smaller he is in the picture the more of it he needs: near by the same light would burn his cheeks white.
  bool looks_=K==Face||K==Lid;
  float afar=smoothstep(.004,.011,length(P-eye)*sizes.z/max(length(pose[0][0].xyz),.01));
  vec3 beside=his*besideHim(n,sun*(looks_?.7:1.))*(looks_?mix(1.45,2.1,afar):.8);
  vec3 cloth=painted(c,n,sun);
  vec3 ambient=mix(shade,glow,.47+.29*n.y);
  vec3 lit=mix(cloth,c*ambient*(.9+.28*l+.18*n.y),.46);
  lit+=c*vec3(.165,.098,.048)*sat(-n.y);
  lit*=ao*(1.+fibre*fuzz*.6);
  lit+=edge*mix(low,glow,.64)*(.134+.21*fuzz)*(.67+1.05*sat(-dot(V,key)));
  if(K==Wool) lit+=vec3(.042,.025,.003)*sat(-n.y);
  if(K==Paw||K==Finger) lit+=vec3(.079,.04,.004)*sat(-n.y);
  if(fuzz>0.){
    // In shade he is the friendliest thing there is: his wool keeps its own colour, however green the lawn and however blue the sky.
    vec3 tone=lit/max(c,vec3(.02));
    float dim=1.-sun*smoothstep(-.1,.45,l);
    // And in an orange sun too it stays more its own than anything else does.
    lit=mix(lit,c*dot(tone,vec3(.34,.53,.13))*vec3(1.09,1.02,.93),.36+.49*dim);
  }
  if(K==Tape) lit=c*(.94+.17*nap.r+.24*abs(n.y));
  if(K==Ear) lit+=vec3(.42,.122,.067)*sat(-l)*(.8-.36*detail.x)*plain_;
  if(K==Hat||K==Badge){
    vec3 reflected=mix(vec3(.333,.111,.043),mix(low,top,sat(R.y)),smoothstep(-.055,.021,R.y));
    lit=mix(lit,reflected,.079+.298*edge);
    // In the shade yellow goes towards orange, not towards green, however blue the sky is.
    if(K==Hat) lit*=mix(vec3(1.08,.9,.5),vec3(1.,.97,.84),smoothstep(.45,.95,lit.r));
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
    // Red just behind the lips, dark further in; with his teeth together a row of them.
    float deep=pow(max(0.,sin(3.14159*detail.y)),.6)*pow(max(0.,1.-detail.x*detail.x),.3);
    lit=mix(vec3(.4,.075,.085),vec3(.07,.012,.03),smoothstep(.25,.95,deep))*(.72+.28*e);
    lit=mix(lit,mix(vec3(1.,.95,.85),thread,.75*smoothstep(.86,.98,cos(17.*detail.x))+.5*smoothstep(.43,.5,abs(detail.y-.5))),smoothstep(.35,.7,GRIT));
    // Shut it is only the line between his lips.
    lit=mix(thread*.8,lit,smoothstep(0.,.15,max(face.z,GRIT)));
  }
  if(K==Tongue){
    lit*=.78+.22*smoothstep(-.3,.6,D.x);
    lit*=1.-.42*exp(-sq(D.z*7.))*smoothstep(.2,.7,D.y);
    lit+=flash*shine(h,42.)*.16;
  }
  if(K==Thread){
    float tuck=1.-smoothstep(0.,.07,detail.y)+smoothstep(.93,1.,detail.y);
    float twist=sin(detail.y*106.81+dot(d,vec3(1.,.55,0.)));
    lit*=1.+.18*tuck;
    lit*=.97+.21*twist;
    lit+=vec3(.061,.035,.024)*smoothstep(.38,.99,twist)*(.57+.43*e);
    lit+=vec3(.12,.01,.02)*detail.z;
  }
  if(K==Glass||K==Nose) lit=bead(n,V,R,d,h);
  if(K==Wax||K==Cheese||K==Crumb){ lit=dis(dairy(n,d,V,sun,nap,tufts,round_,scale_)*film.x); if(K==Cheese){lit.r=max(lit.r,lit.g*1.06);lit.g*=.94;lit.b*=.72;} }
  // The lamp on his helmet; and where somebody else's light falls it falls on him too, but for his eyes and his nose: they are glass, and stay dark.
  vec3 lamp=vec3(0.);
  if(K!=Glass&&K!=Nose) lamp=beamed(lamplight(lin(c),P,n),lin(c),P,n)*film.x;
  // As a whole and not each colour for itself: in the light over the long table his helmet went from yellow to white, and his fur to orange.
  float most_=max(lamp.r,max(lamp.g,lamp.b));
  lit+=dis(lamp*(1.-exp(-1.5*most_))*.62/max(most_,.01));
  // Like a soap bubble: his edge is there, and through the middle of him one sees where he was.
  float film_=pow(1.-e,1.4)*(pale>0.&&K==Tape?.3:1.); // but the strap of his helmet is nothing but edge
  if(pale>0.) lit=mix(painted(vec3(.93,.9,1.),n,1.)*ao,vec3(1.,.98,.93),.25+.65*film_);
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
  if(K==Whisker) alpha=fluff.x;
  else if(fluff.x>1.){
    // Near by one sees that it is a few hairs that come together at the root.
    float x=(fluff.y*.5+.5)*3., soft=hairs, hair=1.-.8*fluff.z, strands=1.-smoothstep(hair-soft,hair+soft,2.*abs(fract(x)-.5));
    alpha=(fluff.x-1.)*mix(strands,1.,smoothstep(.5,1.3,soft));
    lit+=glow*(.05+.16*to.y)*fluff.z;
  }else if(fluff.x>0.){
    // Those that stand up along his outline catch the sun behind him, on its side.
    lit+=glow*mix(.05+.16*to.y+.12*edge,.08+.49*sat(-dot(V,key))+.17*edge,plain_);
    alpha=fluff.x*mix(.32+.68*edge,1.,to.y*sat(to.x)*edge*(1.-plain_));
  }
  // Where hardly anything of a hair is it hides nothing, or it would be as near to the lens as he is.
  if(K==Whisker?alpha<.12:fluff.x>1.&&alpha<.3) discard;
  // In the basket it is darker than out there: somebody holds the lamp a little nearer. And whatever else is lit in there lights him too.
  lit=lin(lit)/film.x*(1.+.35*well.w)+lamped(lin(c),P,n)*(K==Glass||K==Nose?.1:1.);
  bool wears=K!=Glass&&K!=Nose&&K!=Mouth&&K!=Tongue&&K!=Tooth&&K!=Whisker&&K!=Thread&&K!=Tape;
  // Glass and a wet nose stay dark, and the cheese has had its share (curd.ts).
  if(K!=Glass&&K!=Nose&&K!=Wax&&K!=Cheese&&K!=Crumb&&K!=Mouth&&pale<=0.) {
    lit+=lin(c)*beside*ao*(1.+fibre*fuzz*.6);
    // White wool is still wool: the brighter it is the less it gains, or his cheeks and his belly would be holes in the picture.
    float much=bright(lit)*film.x;
    if(fuzz>0.&&much>.36) lit*=(.36+mix(.42,.6,afar)*(1.-exp((.36-much)/mix(.42,.6,afar))))/much*(1.+fibre*fuzz*.16);
  }
  if(his>.5&&wears&&pale<=0.){
    // The front of his head keeps the light of his lamp; from there it goes over into the shade of his back.
    bool wheel_=K==Wax||K==Cheese||K==Crumb;
    float dark=wheel_?1.:K==Face?mix(.58,.08,smoothstep(-.2,.3,detail.x)):K==Lid||K==Brow||K==Seam?.1:K==Ear?.35:K==Stitch?.1:K==Hat||K==Badge?.55:K==Paw||K==Finger?.45:.6;
    vec3 was_=lit;
    lit=turnedAway(lit,n,to,round_,dark);
    // Cheese in the shade is a deeper orange, and never brown.
    if(K==Cheese||K==Crumb) lit*=mix(vec3(1.),vec3(1.16,1.02,.35),sat(1.6-1.6*bright(lit)/max(bright(was_),1e-5)));
    float rolled=1.;
    if(K==Ear){
      // The sun comes through them from behind, red at the root and clearer towards its side, and the wool at their rim and the thread are dark before it.
      float through=to.y*worn_()*(1.-discNight.w)*(1.-dived), skin_=1.-smoothstep(.53,.87,detail.x+grain*.6);
      vec3 root=(P-pose[dot(P-pose[0][3].xyz,pose[0][2].xyz)<0.?2:3][3].xyz)/max(length(pose[0][0].xyz),.01), across=discNight.xyz-V*dot(V,discNight.xyz);
      float clear_=smoothstep(-.36,.36,dot(root,across)/max(length(across),.1)+.38*Q.y+grain);
      vec3 coral=mix(vec3(1.7,.2,.1),vec3(3.4,.74,.27),clear_)*(.92+.17*detail.x+.68*fibre)/film.x;
      lit=mix(lit*(1.-.3*through*(1.-skin_)),coral,through*skin_*.88);
      // Its rim is a roll, and that has a bright side everywhere: only the outer one is his outline.
      rolled=smoothstep(.35,.8,clear_);
    }
    // On wool the edge is made of hairs: it ends at each of them somewhere else.
    // Inside an ear there are folds, and none of them is his outline.
    if(ghost<=0.&&wheel_){
      // On the rind it is a gloss that runs along the round: a thin line of sun in the red it has lit, thinner to both ends. Not on the outermost pixel: so bright a one has steps, however fine the picture is.
      vec3 out_;
      float in_=outlined(d,V,out_)*length(pose[0][0].xyz)/max(length(eye-P)*sizes.z,1e-5);
      // Seen on its edge the whole rind is a few pixels broad: then the line is no more than a third of that, or he would have a white tyre.
      vec3 round_=sunward(out_,V);
      // It is so large that the sun can stand behind it: then that lies inwards from every point of its outline, and comes round all of it.
      round_.x=max(round_.x,.75-.75*smoothstep(.14,.34,round_.z));
      float broad=.42*(.12+.88*abs(dot(safe(pose[0][2].xyz),V)))*length(pose[0][0].xyz)/max(length(eye-P)*sizes.z,1e-5);
      vec3 gloss=edgeOfLight(vec2(in_,broad),round_,sun,7.)*smoothstep(-1.2,1.6,in_)+edgeOfLight(vec2(in_,99.),round_,sun,12.)*vec3(.5,.09,.03);
      lit+=gloss*(.3+.7*smoothstep(-.05,.7,round_.x))*(K==Wax?1.:.55)*(1.-dived);
    // On what is thin, his tail, his toes, it keeps more of the sun's colour, or it is white paint; and on a seam or a brow there is none.
    }else if(ghost<=0.&&K!=Brow&&K!=Seam&&K!=Stitch&&K!=Patch&&(K!=Ear||detail.y<.5||detail.x>.86)) lit+=rolled*(K==Cord||K==Paw||K==Finger?.6:1.)*edgeOfLight(fluff.x>0.?vec2(4.5*e*e,K==Wool||K==Paw||K==Finger||K==Cord?8.:99.):lies,to,sun,fuzz>0.?6.5+6.*nap.r:7.)*(1.-dived);
  }
  float here=ghost>0.?mix(ghost,.86,dived)+(1.-ghost)*.45*smoothstep(.45,.85,1.-e)*(1.-dived):1.-SOLID;
  // One finds him by his eyes, and black glass one looks through is a bubble.
  if(ghost>0.&&(K==Glass||K==Nose)) here=max(here,.92);
  // What hides no more than the foot of his cheese hides that: a kerb of red bricks had looked like red glass (a stranger, 2026-12-31).
  if(ghost>0.&&foot.w>0.&&heart.w>.5){ vec3 up_=heart.xyz-foot.xyz; here*=smoothstep(1.2,1.8,dot(P-foot.xyz,up_)/max(length(up_),.01)); }
#if AS_OLD
  here=his;
#else
  if(his<.5) { lit=hazy(lit,length(P-eye),-V,P.y); here=pale>0.?pale*(.38+.62*film_):1.; }
#endif
  // The picture knows him by its fourth number. A fibre covers it as far as it is there.
  color=fluff.x>0.||K==Whisker?vec4(packed(lit)*alpha,alpha):vec4(packed(lit),here);
}`
