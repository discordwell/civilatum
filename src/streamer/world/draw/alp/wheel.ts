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
vec3 pocket, pocket_much=vec3(0.);
// Which hole this is, which one is next to it, how far outside of its edge, and where that is in the wheel once it is bent a little out of shape: no hole is round, nor are its walls.
vec4 hole, next_;
float rim=9.;
vec3 Q_, flat_;
int surface;
/** Before anything else of it. What comes back: where from here, in the wheel, one has to ask whether the sun is there: out of the hole (of one that the knife has opened from its middle, or it had one answer for each of its two
 * faces), or through to the other side of the wheel, for what shines through its edges. */
vec3 finds(vec3 m){
  flat_=vec3((Q.x<0.?-1.:1.)*wedge.y,wedge.x,0.);
  surface=K==Crumb?2:abs(m.z)>.7?0:1;
  Q_=K==Crumb?Q-flat_*dot(Q,flat_):Q;
  Q_+=.017*sin(Q_.yzx*12.+Q_.zxy*8.+vec3(0.,2.,4.));
  rim=pocketsAt(Q_,surface,hole,next_)+.0026*sin(Q_.x*59.+Q_.y*43.)*sin(Q_.z*51.-Q_.y*37.);
  if(K==Crumb&&detail.z>.5) rim=9.;
  vec3 light=safe(key*mat3(pose[0])), deep=under_(hole.xyz,flat_);
  return rim>0.?light*1.05:light*1.6*hole.w+(max(deep.x,deep.y)<hole.w?hole.xyz-Q:vec3(0.));
}
/** What its rind or its cheese is like there. \`behind\`: how much sun there is where \`finds\` has sent for it. */
void wheeled(vec3 n,vec3 m,vec3 V,float sun,vec4 around,float behind,float px){
  mat3 B=mat3(pose[0]);
  vec3 look=safe(-V*B), light=safe(key*B);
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
    vec3 bump=(round_*(h.y-h.x)+across*(h.z-h.x))*near_*mix(.36,.85,stamp_)+(vec3(big.b,mid.b,big.a)-.5)*vec3(.16,.1,.05)+(tiny.rgb-.5)*.3*worn*fine;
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
    float rough=mix(.25,.58,sat(worn+upon.y*.5))*(1.-.4*upon.x);
    // And in the shade it is the paper beside him that one sees in it.
    vec3 source=mix(lantern.xyz,wick_.xyz,smoothstep(0.,.1,wick_.w));
    also_+=lamp_*vec3(1.,.9,.82)*(pow(sat(dot(w,safe(V+source))),70.)*.34+.02)*(1.-.7*worn);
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
    vec3 base=mix(vec3(.63,.4,.125),vec3(.75,.53,.215),smoothstep(.35,.7,soft_));
    if(surface==2) base=mix(vec3(.66,.41,.12),mix(vec3(.79,.585,.25),vec3(.82,.66,.345),smoothstep(.1,.34,min(.5-side,1.-r))),smoothstep(.0,.08,min(.5-side,1.-r)))*mix(.7,1.,smoothstep(.02,.2,r));
    base*=mix(vec3(1.),vec3(.7,.57,.4),trod);
    base*=1.+.1*(mid.b-.5)+.16*curd_-.1*smoothstep(.64,.8,tiny.b)*fine*(1.-trod);
    // From as near as in a portrait the cut has pores, each with its dark side, and fine cracks where it has dried.
    float close_=1.-smoothstep(.0012,.0042,px), pore_=0.;
    if(close_>0.&&!gnawed){ vec4 p_=all3(Q*37.+.3,m); pore_=smoothstep(.6,.74,p_.b)*close_*(1.-trod); base*=1.-.34*pore_; }
    if(gnawed) base*=mix(vec3(.86,.78,.68),vec3(1.),sq(2.*detail.y-1.));
    vec3 over_=surface==2?(.485-side<.996-r?vec3(0.,0.,sign(Q.z)):vec3(Q.xy/max(r,.01),0.)):-flat_;
    // The edge of the cut is worn round, and so is the lip of each hole: a band of a fiftieth of the wheel that turns from the face into the wall.
    float worn=gnawed?0.:1.-smoothstep(0.,.032+.014*(mid.b-.5),surface==2?ends:cut), lip=sq(1.-smoothstep(-.004,.014+.07*hole.w,rim));
    vec3 toward=hole.xyz-Q_, grain=(vec3(tiny.b,mid.b,grain_.b)-.5)*(surface==2?.17:.13)*fine*(1.-.6*trod)+(vec3(big.b,mid.a,mid.b)-.5)*.12;
    vec3 w=safe(B*(m+grain-m*dot(m,grain)+over_*worn*.85+safe(toward-m*dot(toward,m))*lip*1.5));
    base=mix(base,vec3(.84,.64,.3),max(.4*worn,.2*lip));
    base=mix(base,vec3(.34,.25,.165),upon.y*(surface==2?.12:.42)*smoothstep(.35,.7,mid.b+.2*tiny.b));
    float l=dot(w,key), leans=dot(w-n,from_);
    paints(base*(1.+.7*leans),w,.8,1.);
    // What has gone in at a bright edge comes out beside it, warm; and against the sun its edges glow.
    float through=sat(.3-l)*(.35+.65*sat(-dot(V,key)))*behind;
    vec3 seeps=glow*vec3(1.,.74,.27)*through;
    also_=seeps*(melts(max(ends,0.)*2.3)*.95+.5*lip*sat(-dot(V,key)));
    if(wick_.w>0.){
      float edge=melts(max(ends,0.)*2.6).r+.38*lip;
      float back=sat(-dot(V,wick_.xyz)*.8+.2)*sat(.5-dot(w,wick_.xyz));
      also_+=flameHue*vec3(1.,.67,.26)*wick_.w*edge*back;
    }
    // In the shade it is the light that has gone through it that one sees: it stays a warm thing.
    also_+=base*(glow*.09+shade*.05)*vec3(1.1,.72,.26)*(1.-sun*smoothstep(-.1,.5,l))*lent_;
    float rough=(surface==2?mix(.38,.24,smoothstep(.4,.65,mid.b)):mix(.62,.4,trod))*(1.-.45*upon.x);
    // (Against a low sun the cut was a lamp: 2027-01-01.)
    flashes(w,rough,surface==2?.045:.028);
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
      vec3 wall=safe(hole.xyz-x), mouth=1.-under_(hole.xyz,flat_)/hole.w, hit=under_(x+light*(2.*max(dot(wall,light),0.)*hole.w),flat_), in_=under_(x,flat_);
      // The way out of it; where the knife has opened it, between the two.
      mouth=safe(vec3(0.,0.,sign(Q.z))*sat(mouth.x)-flat_*sat(mouth.y)+vec3(Q.xy/max(r,.01),0.)*sat(mouth.z));
      // The sun gets to it where the way there goes out through the mouth: a bright half moon on the side away from the sun, and it goes round as the wheel turns.
      float deep=sat(min(in_.x,min(in_.y,in_.z))/hole.w), falls=dot(light,mouth), lights=smoothstep(-.03,.045,-min(hit.x,min(hit.y,hit.z))/hole.w)*smoothstep(-.03,.06,falls)*behind;
      // Its wall is smooth, but not turned on a lathe.
      wall=safe(wall+.07*sin(x.yzx*29.+x.zxy*17.)+.035*sin(x.zxy*61.-x.xyz*47.));
      vec3 ww=safe(B*wall), face_=safe(B*mouth);
      // The sky gets in from where it is bright, across the hole: what lies under the near edge is the darkest. And less of it the deeper one looks: from as far off as one plays a hole has to be a hole at a glance.
      float sky=mix(.1,.84,smoothstep(-.7,.8,dot(ww,from_-face_*dot(from_,face_)*.85)))*mix(.84,.4,deep);
      vec3 pit=mix(vec3(.8,.55,.22),vec3(.62,.35,.1),deep);
      if(surface==2) pit=mix(pit,vec3(.8,.6,.28),.25);
      pocket=pit*(glow*lights*mix(.3,1.,sat(dot(ww,key)))*mix(1.,.58,deep)+((dome(ww)+shade*.1)*around.a+around.rgb+lamp_)*mix(vec3(1.2,.9,.58),vec3(.9),discNight.w)*sky);
      if(moonlight>0.){
        float cut_=sat(dot(ww,from_))*(1.-deep)*(.33+.67*sat(dot(face_,from_)+.46));
        pocket+=moonlight*vec3(.135,.165,.19)*cut_*cut_;
      }
      if(wick_.w>0.){
        vec3 toward_=safe(wick_.xyz*B);
        vec3 out_=under_(x+toward_*(2.*max(dot(wall,toward_),0.)*hole.w),flat_);
        float ray=smoothstep(-.03,.075,-min(out_.x,min(out_.y,out_.z))/hole.w);
        ray*=smoothstep(-.04,.1,dot(toward_,mouth));
        pocket+=flameHue*pit*wick_.w*ray*sat(dot(ww,wick_.xyz))*(1.-.45*deep);
      }
      // Light goes from wall to wall in there, and each time it is more orange; and some has come through the cheese.
      pocket+=pit*pit*vec3(1.,.62,.3)*(glow*behind*sat(falls)*mix(.3,.12,discNight.w)+shade*.16*around.a*lent_)*(.35+.65*sky);
      // And against the sun all of the cheese round it is a little alight.
      // (Where it is thin: at the mouth and between two holes. At the bottom there is the thickness of a hand behind it, and alight as far as there each was an orange disc on the face, 2027-01-01.)
      pocket+=glow*vec3(.3,.13,.022)*sat(-dot(V,key)*1.2-.1)*lent_*(.5+.5*sky)*mix(1.1,.1,smoothstep(0.,.42,deep));
      vec3 r_=reflect(-V,ww);
      float opens=smoothstep(.0,.5,dot(r_*B,mouth)*3.);
      // What of the world lies in it, or on the cheese round it: at its rim, a point wide, only the one of the two.
      holed=inside>.5;
      if(holed){ shows(r_,.34,0.); pocket_much=vec3(mix(.03,.4,pow(1.-sat(dot(ww,V)),5.))*opens*sky); }
    }
  }
  // Hardly to its sides, and in no hole.
  took=(1.-hollow_)*(K==Wax||(K!=Crumb&&abs(m.z)<.7)?1.:K==Crumb?.15:.75*smoothstep(.62,.88,r));
}
/** In a blue shade it stays red wax and does not turn to plum. */
vec3 waxen(vec3 lit){
  if(waxed){ lit.g=max(lit.g,.055*lit.r); lit.b=min(lit.b,.34*lit.g+.012*lit.r); }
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
  float cold=moonlight*(1.-smoothstep(0.,1.55,wick_.w));
  vec3 before=lit, inside=pocket;
  lit.b=min(lit.b,waxed?.55*lit.g+.014*lit.r:.64*lit.g);
  pocket.g=max(pocket.g,.4*pocket.r); pocket.b=min(pocket.b,mix(.3,.6,discNight.w)*pocket.g);
  if(cold==0.) return hollow_>0.?mix(lit,pocket,hollow_):lit;
  vec3 silver=mix(before,bright(before)*vec3(1.1,1.,.88),.65);
  float up=dot(looks,key);
  silver+=glow*.23*sq(sat(looks.y+.25*up))*(.52+.48*sat(up));
  silver+=vec3(.125,.14,.15)*sq(sat(.4+.47*up+.34*looks.y))*(1.-smoothstep(.08,.42,bright(before)));
  lit=mix(lit,waxed?before*vec3(1.15,.58,.83):silver,cold);
  pocket=mix(pocket,inside*.32+bright(inside)*vec3(.67,.72,.86),cold);
  return hollow_>0.?mix(lit,pocket,hollow_):lit;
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
