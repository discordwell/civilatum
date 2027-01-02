// The wheel from the cellar behind the hut: red wax with the cloth in it that it was wrapped in and a bell pressed into it, and where it is cut, cheese. Where its holes are: pockets.ts.
import { half } from '../dairy'
import { POCKETED } from './pockets'

export const WHEEL = `
uniform vec3 soleA,soleB,treadA,treadB,palmA,palmB; // where his soles and his palms are; and which way each sole points, as long as he is large
${POCKETED}
/** How much light comes through cheese that is so thick, from the side that has the sun: blue is gone first. */
vec3 melts(float thick){ return exp(-max(thick,0.)*vec3(4.6,7.,21.)); }
/** Noise on something with three sides, without a seam. */
vec4 all3(vec3 q,vec3 d){ vec3 a=d*d; a*=a; a/=max(dot(a,vec3(1.)),1e-4); return texture(pelt,q.yz,again.w)*a.x+texture(pelt,q.zx+.37,again.w)*a.y+texture(pelt,q.xy+.71,again.w)*a.z; }
/** How high the wax stands. \`q\`: in threads of the cloth it was pressed in, over and under each other; \`b\`: from the middle of the seal, in its own size: a sunk disc with a swollen edge, and in it stands a bell. */
float pressed(vec2 q,vec2 b,float seen){
  vec2 f=abs(sin(q*3.14159)), i=floor(q);
  float e=length(b), x=abs(b.x), cloth_=mix(f.x*(.6+.4*f.y),f.y*(.6+.4*f.x),mod(i.x+i.y,2.))*seen;
  if(e>1.5) return cloth_;
  float wide=(.4+1.5*sq(sat(-.12-b.y)))*sqrt(sat(1.-sq(max(b.y-.1,0.)*1.9)));
  float bell=max(smoothstep(-.07,.05,min(wide-x,b.y+.52)),1.-smoothstep(.09,.2,min(length(b-vec2(0.,-.62)),abs(length(b-vec2(0.,.7))-.1))));
  return mix(cloth_,1.1*bell-.9,1.-smoothstep(.86,1.,e))+.7*spot(vec2((e-1.1)*5.,0.));
}

/** How far under the flat side, the cut and the tread a point of it lies. What is asked of a hole is asked by this and not by the face one looks in through, or an opened one had a crease along the edge. */
vec3 under_(vec3 p,vec3 flat_){ return vec3(${half}-abs(p.z),detail.x>.5?9.:dot(p,flat_),.996-length(p.xy)); }

// What of it the end has to know (he.ts): whether it is wax, and how far in one of its holes one looks.
bool waxed, holed;
float hollow_=0., took, lent_=1.; // and how much of the light somebody holds beside him it gets (coat.ts)
vec4 mid_, tiny_;
// In a hole: of the cheese beside it so much of the light, in the eye and not in the lamp; from 0, its darkest wall, to 1, the one that looks at the light; and what of the world lies in it.
float dark_=1., lee_=0., sunny_cheese=1.;
vec3 pocket=vec3(0.), pocket_much=vec3(0.);
// Which hole this is, which one is next to it, how far outside of its edge, and where that is in the wheel once it is bent a little out of shape: no hole is round, nor are its walls.
vec4 hole, next_;
float rim=9.;
vec3 Q_, flat_;
int surface;
/** Before anything else of it. What comes back: where from here, in the wheel, one has to ask whether the sun is there for what shines through its edges: through to the other side. */
vec3 finds(vec3 m){
  flat_=vec3((Q.x<0.?-1.:1.)*wedge.y,wedge.x,0.);
  surface=K==Crumb?2:abs(m.z)>.7?0:1;
  Q_=K==Crumb?Q-flat_*dot(Q,flat_):Q;
  Q_+=.017*sin(Q_.yzx*12.+Q_.zxy*8.+vec3(0.,2.,4.));
  rim=pocketsAt(Q_,surface,hole,next_)+.0026*sin(Q_.x*59.+Q_.y*43.)*sin(Q_.z*51.-Q_.y*37.);
  if(K==Crumb&&detail.z>.5) rim=9.;
  return safe(key*mat3(pose[0]))*1.05;
}
/** What its rind or its cheese is like there. \`behind\`: how much sun there is where \`finds\` has sent for it. */
void wheeled(vec3 n,vec3 m,vec3 V,float sun,float behind,float px){
  mat3 B=mat3(pose[0]);
  vec3 look=safe(-V*B);
  // Where most of the light comes from, in the shade too: the sky is brightest round the sun. What looks there is lighter than what looks away, and that is what one reads a form by.
  vec3 from_=safe(key+vec3(0.,.3,0.)+wick_.xyz*(1.5*wick_.w));
  float side=abs(Q.z), r=length(Q.xy), a=atan(Q.x,-Q.y), fine=1.-smoothstep(.0035,.016,px);
  vec4 big=all3(Q*.61,m), mid=all3(Q*2.3,m), tiny=all3(Q*9.7,m);
  mid_=mid; tiny_=tiny;
  waxed=K==Wax||(K==Crumb&&side>.335&&r>.875);
  if(waxed){
    // The cloth goes round the wheel and across the rind, a little crooked, and the wax has run into some of it.
    float p=K==Wax&&detail.x!=.5?detail.y:sat((r-.872)/.14), runs=smoothstep(.55,.72,p)*(1.-smoothstep(.9,1.,p));
    float worn=runs*smoothstep(.42,.6,big.b*.6+mid.b*.4), seen=(1.-smoothstep(.16,.42,px*64.))*smoothstep(.44,.6,mid.b*.45+big.b*.55)*(1.-.8*worn), e=.14;
    vec2 q=vec2(a*64.+(big.b-.5)*5.,p*21.+1.4*sin(a*3.)), b=vec2((abs(a)-2.05)*.93,r-.931)/.052;
    if(side<.44) b.y=9.;
    vec3 h;
    // Here, a little further round, and a little further out: in a loop, or it stood here three times.
    for(int i=0;i<3;i++) h[i]=pressed(q+e*vec2(i==1,i==2),b+.06*vec2(i==1,i==2),seen);
    vec3 round_=safe(vec3(-Q.y,Q.x,0.)), across=safe(cross(m,round_))*(Q.z<0.?-1.:1.);
    float stamp_=1.-smoothstep(1.1,1.4,length(b)), near_=mix(1.,1.-smoothstep(.01,.03,px),stamp_);
    // Under the polish it is as even as a hand leaves it: one long light runs along it.
    vec3 bump=(round_*(h.y-h.x)+across*(h.z-h.x))*near_*mix(.36,.85,stamp_)+(vec3(big.b,mid.b,big.a)-.5)*vec3(.16,.1,.05)+(tiny.rgb-.5)*.08*worn*fine;
    vec3 w=safe(n-B*(bump-m*dot(m,bump)));
    // Dark where it is thick and in the weave; where the ground and his feet have been at it it is thin and lets the cheese through.
    vec3 red=mix(vec3(.17,.006,.006),vec3(.33,.014,.011),sat(.5+.9*(big.b-.5)+.5*(mid.b-.5)+.3*(h.x-.5)*seen));
    // In the seal it is dark, and what stands out of it is rubbed by every hand.
    float stands=smoothstep(-.7,.15,h.x);
    red=mix(red*mix(1.,mix(.5,1.,stands),stamp_),vec3(.5,.1,.04),max(worn*.6,.62*stamp_*stands*(1.-smoothstep(.8,1.,length(b)))));
    red=mix(red,vec3(.33,.245,.165),upon.y*(.25+.4*runs)*smoothstep(.3,.65,mid.b+.2*tiny.b));
    paints(red*(1.+.6*dot(w-n,from_)),w,.55,1.);
    // Light goes a little way into wax.
    also_=glow*vec3(.028,.0012,.0008)*(1.-sat(dot(w,key)))*sat(.3+dot(n,key))*sun;
    // Where his toes rub it is thin and smooth, and only dust makes it dull.
    float rough=mix(mix(.25,.3,worn),.58,sat(upon.y*.5))*(1.-.4*upon.x);
    // And in the shade it is the paper beside him that one sees in it.
    also_+=lamp_*vec3(1.,.9,.82)*(pow(sat(dot(w,safe(V+lantern.xyz))),70.)*.34+.02)*(1.-.7*worn);
    if(lamps_>0.) also_+=lampshine(w,-V,46.)*.1*(1.-.6*worn);
    if(moonlight>0.){
      float arc=pow(sat(dot(w,safe(V+key))),24.);
      float band=sq(sat(w.y*.73+dot(w,key)*.61));
      also_+=moonlight*(glow*((.31+.3*sun)*arc+.21*band)+vec3(.025,.001,.004));
    }
    shows(reflect(-V,w),rough,mix(.045,.5,pow(1.-sat(dot(w,V)),5.))*(1.-.75*rough));
    flashes(w,rough,.05);
  }else{
    bool gnawed=K==Crumb&&detail.z>.5;
    float aa=clamp(px*.6,.0006,.03), inside=1.-smoothstep(-aa,aa,rim);
    float cut=detail.x>.5?1.:dot(vec2(abs(Q.x),Q.y),wedge.yx), ends=surface==2?min(.485-side,.996-r):surface==1?min(cut,.5-side):min(cut,.9-r);
    vec4 grain_=all3(Q*23.,m);
    float curd_=(grain_.b-.5)*fine, soft_=big.b*.6+mid.b*.4;
    // Inside it is ivory and damp, towards the rind it goes to butter and then darker; the outside is a dry crust, trodden dark and smooth where his feet come down: nine times in a turn, left and right (stride.ts).
    float trod=surface==1?(1.-smoothstep(.045,.1,abs(side-.2)+.06*(mid.b-.5)))*(.5+.5*smoothstep(-.1,.75,-sign(Q.z)*cos(a*4.5))):0.;
    vec3 base=mix(vec3(.59,.335,.105),vec3(.7,.475,.215),smoothstep(.34,.66,soft_));
    if(surface==2) base=mix(vec3(.62,.395,.14),mix(vec3(.71,.51,.235),vec3(.76,.595,.315),smoothstep(.1,.34,min(.5-side,1.-r))),smoothstep(.0,.08,min(.5-side,1.-r)))*mix(.7,1.,smoothstep(.02,.2,r));
    // Towards the wax it has dried and is darker.
    if(surface!=2) base=mix(base,vec3(.6,.36,.11),(surface==0?.45:.25)*smoothstep(surface==0?.6:.2,surface==0?.9:.36,surface==0?r:side));
    base*=mix(vec3(1.),vec3(.8,.68,.5),trod);
    base*=1.+.1*(mid.b-.5)+.16*curd_-.1*smoothstep(.64,.8,tiny.b)*fine*(1.-trod);
    // From as near as in a portrait the cut has pores, each with its dark side, and fine cracks where it has dried.
    float close_=1.-smoothstep(.0012,.0042,px), pore_=0.;
    if(close_>0.&&!gnawed){ vec4 p_=all3(Q*37.+.3,m); pore_=smoothstep(.6,.74,p_.b)*close_*(1.-trod); base*=1.-.34*pore_; }
    if(gnawed) base*=mix(vec3(.86,.78,.68),vec3(1.),sq(2.*detail.y-1.));
    vec3 over_=surface==2?(.485-side<.996-r?vec3(0.,0.,sign(Q.z)):vec3(Q.xy/max(r,.01),0.)):-flat_;
    // The edge of the cut is worn round, and so is the lip of each hole: a band of a fiftieth of the wheel that turns from the face into the wall.
    float worn=gnawed?0.:1.-smoothstep(0.,.032+.014*(mid.b-.5),surface==2?ends:cut), band=min(max(.013,2.*px),.3*hole.w), lip=(1.-smoothstep(.3*band,band,rim))*(1.-inside);
    vec3 toward=hole.xyz-Q_, grain=(vec3(tiny.b,mid.b,grain_.b)-.5)*(surface==2?.17:.13)*fine*(1.-.6*trod)+(vec3(big.b,mid.a,mid.b)-.5)*.12;
    vec3 w=safe(B*(m+grain-m*dot(m,grain)+over_*worn*.85*(1.-inside)+safe(toward-m*dot(toward,m))*lip*.3));
    base=mix(base,vec3(.84,.64,.3),.4*worn);
    base=mix(base,vec3(.34,.25,.165),upon.y*(surface==2?.12:.42)*smoothstep(.35,.7,mid.b+.2*tiny.b));
    // Across a face most of the light comes from where the sun is, and the more from above the straighter that looks at it. The one lip that looks there is a bright line, the one over against it a dark one: so does every hole, large or small, whatever the hour.
    vec3 slant=from_-n*dot(from_,n)+.6*(vec3(0.,1.,0.)-n*n.y);
    slant/=max(length(slant),.4);
    float catches=dot(safe(B*(toward-m*dot(toward,m))),slant);
    base=mix(base,base*mix(.6,1.,smoothstep(-.8,-.1,catches)),lip);
    base=mix(base,vec3(.93,.76,.42),lip*smoothstep(.45,.9,catches));
    // (Where a hole is this is the cheese beside it, clean and even: \`finished_\` has to know how much light there is.)
    base=mix(base,vec3(.65,.44,.185)*mix(vec3(1.),vec3(.8,.68,.5),trod),inside);
    w=safe(mix(w,n,inside));
    float l=dot(w,key), leans=dot(w-n,from_);
    paints(base*(1.+.7*leans),w,.8,1.);
    // (Inside it is ivory, in the shade too.)
    sunny_cheese=max(sun*smoothstep(-.05,.45,l),surface==2?.55:0.);
    // What has gone in at a bright edge comes out beside it, warm; and against the sun its edges glow.
    float through=sat(.3-l)*(.35+.65*sat(-dot(V,key)))*behind;
    vec3 seeps=glow*vec3(1.,.74,.27)*through;
    also_=seeps*(melts(max(ends,0.)*2.3)*.95+.3*lip*sat(-dot(V,key))*sat(catches));
    // And so a candle does that stands behind it: where the cheese is thin it is alight.
    if(lamps_>0.) also_+=lanterned(vec3(0.),vec3(1.,.66,.2)*(melts(max(ends,0.)*2.1)*.75+.015),w)+lampshine(w,-V,20.)*.05;
    // In the shade it is the light that has gone through it that one sees: it stays a warm thing.
    also_+=base*(glow*.09+shade*.05)*vec3(1.1,.72,.26)*(1.-sun*smoothstep(-.1,.5,l))*lent_;
    float rough=(surface==2?mix(.38,.24,smoothstep(.4,.65,mid.b)):mix(.62,.4,trod))*(1.-.45*upon.x);
    // (Against a low sun the cut was a lamp: 2027-01-01.)
    flashes(w,rough,(surface==2?.045:.028)*(1.-inside));
    shows(reflect(-V,w),rough,mix(surface==2?.045:.012,.16,pow(1.-sat(dot(w,V)),5.))*(1.-.6*rough));
    hollow_=inside;
    if(inside>0.){
      // Each is a ball of air, smooth and a little wet: sun and eye both have to look in through its mouth; and where two have run together, one looks from the one into the other.
      vec3 x=Q_;
      for(int i=0;i<2;i++){
        vec3 o=Q_-(i==0?hole:next_).xyz;
        float R=(i==0?hole:next_).w, b_=dot(o,look), in_=b_*b_-dot(o,o)+R*R;
        if(i==1){ if(distance(x,next_.xyz)>R||in_<0.) break; hole=next_; }
        x=Q_+look*max(0.,-b_+sqrt(max(in_,0.)));
      }
      if(detail.x<.5&&rim<0.&&(dot(vec2(abs(x.x),x.y),wedge.yx)<-.002||(surface==2&&abs(x.z)>${half}+.002))) discard;
      vec3 wall=safe(hole.xyz-x), mouth=1.-under_(hole.xyz,flat_)/hole.w, in_=under_(x,flat_);
      // The way out of it; where the knife has opened it, between the two.
      mouth=safe(vec3(0.,0.,sign(Q.z))*sat(mouth.x)-flat_*sat(mouth.y)+vec3(Q.xy/max(r,.01),0.)*sat(mouth.z));
      float deep=sat(min(in_.x,min(in_.y,in_.z))/hole.w);
      // Its wall is smooth, but not turned on a lathe.
      wall=safe(wall+.07*sin(x.yzx*29.+x.zxy*17.)+.035*sin(x.zxy*61.-x.xyz*47.));
      vec3 ww=safe(B*wall);
      // How dark it is in there goes by how deep that is and by which wall one sees, and not by where the sun gets to: with the sun behind the lens it looks at the bottom as it looks at the face, and each hole had been a disc of paint (two art
      // directors, 2027-01-01). Under the near lip it is darkest, and the wall over against it has most of the light.
      lee_=sat(.5+.56*dot(ww,slant));
      dark_=mix(.38,.68,smoothstep(.12,1.,lee_))*mix(1.,.88,smoothstep(.15,.8,deep));
      vec3 r_=reflect(-V,ww);
      float opens=smoothstep(.0,.5,dot(r_*B,mouth)*3.);
      // What of the world lies in it, or on the cheese round it: at its rim, a point wide, only the one of the two.
      holed=inside>.5;
      if(holed){ shows(r_,.34,0.); pocket_much=vec3(mix(.02,.3,pow(1.-sat(dot(ww,V)),5.))*opens*lee_); }
    }
  }
  // Hardly to its sides, and in no hole.
  took=(1.-hollow_)*(K==Wax||(K!=Crumb&&abs(m.z)<.7)?1.:K==Crumb?.15:.75*smoothstep(.62,.88,r));
}
/** In a blue shade it stays red wax and does not turn to plum. */
vec3 waxen(vec3 lit){
  // (By the moon it does a little: dark as wine.)
  if(waxed){ lit.g=max(lit.g,.055*lit.r); lit.b=min(lit.b,.34*lit.g+mix(.012,.3,takes_)*lit.r); }
  return lit;
}
/** What lies in the wax has next to no colour; and what lies in a hole is no light of the cheese round it. */
vec3 dulled(vec3 world_){
  if(waxed) return mix(world_,bright(world_)*vec3(1.08,.97,.9),.7);
  if(holed) pocket+=world_*pocket_much;
  return world_;
}
/** When all the light is on it: none of it goes blue, and then comes the hole. */
vec3 finished_(vec3 lit){
  // (By which way it looks and not by where it is: at the rim of a pool one side of it is gold and the other silver.)
  float cold=moonlight*(1.-smoothstep(.2,.8,warm_));
  vec3 before=lit;
  // In the sun it is butter and no egg: of a red light its green and its blue keep a part, and of a blue one its red.
  if(waxed) lit.b=min(lit.b,.55*lit.g+.014*lit.r);
  else{
    // (When the sun is red it takes the light there is: as bright as at noon it was a lamp over a dark brook.)
    float red_=(1.-smoothstep(.4,.53,glow.b/max(glow.r,.01)))*(1.-discNight.w);
    lit*=1.-.3*red_*sunny_cheese;
    lit.g=max(lit.g,mix(.56,.52,red_)*lit.r); lit.r=max(lit.r,1.52*lit.g); lit.b=clamp(lit.b,mix(.2,.34,smoothstep(.06,.4,bright(lit)*film.x))*lit.g,.42*lit.g);
    // No brighter than butter, and never white: in full sun the cut had burnt out.
    float b_=bright(lit), most_=.72/max(film.x,.01);
    if(b_>most_){ lit*=(most_+.5*(b_-most_))/b_; b_=bright(lit); }
    // Where it is dark it is amber: under a blue sky it had been khaki.
    float dim_=1.-smoothstep(.08,.42,b_*film.x);
    lit=mix(lit,b_*mix(vec3(1.72,.87,.22),vec3(1.82,.81,.24),dim_),(1.-sunny_cheese)*.8*dim_);
  }
  if(cold>0.){
    vec3 silver=mix(before,bright(before)*vec3(1.1,1.,.88),.65);
    float up=dot(looks,key);
    silver+=glow*.23*sq(sat(looks.y+.25*up))*(.52+.48*sat(up));
    silver+=vec3(.125,.14,.15)*sq(sat(.4+.47*up+.34*looks.y))*(1.-smoothstep(.08,.42,bright(before)));
    lit=mix(lit,waxed?before*vec3(1.15,.58,.62):bright(silver)*vec3(.95,.71,.41),cold);
    // In a pool the silver side steps back, as the grass does: it is the flame that one sees by there.
    lit*=1.-.4*cold*colours_;
  }
  if(hollow_==0.) return lit;
  // So much of the light beside it that in the picture it is that much darker: the film is steeper where there is much of it.
  float beside=bright(lit);
  vec3 hue=mix(vec3(1.9,.74,.17),vec3(1.8,.79,.15),lee_)*vec3(1.,1.,mix(.1,1.,smoothstep(.1,.6,beside*film.x)));
  hue=mix(hue,vec3(1.22,1.,.5),.6*cold);
  vec3 in_=beside*pow(dark_,mix(2.3,3.,smoothstep(.06,.7,beside*film.x)))*hue/bright(hue);
  return mix(lit,in_+min(pocket,.12*beside),hollow_);
}
/** Close round whatever of him lies on it a warm dark line, two points wide, as no soft shade says it: this foot stands, that one is on its way (an art director, 2027-01-01; about #653927 in the sun). w: how wide two points are here. */
float round_(vec3 at,vec3 along,float wide,vec3 up,float w){
  vec3 v=P-at; float off=dot(v,up), l=max(length(along),.001);
  v-=up*off;
  vec3 x=along/l, z=cross(x,up);
  // A sole: its heel narrow, its toes broad. A palm is round.
  float u=dot(v,x)/l, t=dot(v,z)/l, broad=wide>0.?.088+.05*smoothstep(-.2,.2,u):.095, e=(length(vec2((u-.035*step(.001,wide))/(wide>0.?.25:.095),t/broad))-1.)*broad*l;
  // Dark from under it outwards: as a line round it it was a ring of its own wherever a foot stands on its toes.
  return (1.-smoothstep(.3*w,1.3*w,e))*(1.-smoothstep(wide>0.?.1:.16,wide>0.?.16:.24,abs(off)/l));
}
vec3 lined_(vec3 c,vec3 up,float w){
  float much=max(max(round_(soleA,treadA,1.,up,w),round_(soleB,treadB,1.,up,w)),max(round_(palmA,treadA,0.,up,w),round_(palmB,treadB,0.,up,w)));
  return mix(c,c*vec3(.2,.12,.16),.85*much);
}
/** Under his feet it is dark. */
float shaded_under(){
  float d=min(distance(P,soleA),distance(P,soleB)), far=distance(P,.5*(soleA+soleB));
  return (1.-.6*exp(-sq(d*8.4)))*(1.-.26*exp(-sq(d*3.2)))*(1.-.18*exp(-sq(far*1.9)));
}
`
