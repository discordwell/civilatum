// The wheel from the cellar behind the hut: red wax with the cloth in it that it was wrapped in, and where it is cut, cheese. The holes lie where they lie on the island (curd.ts HOLES).
import { HOLES } from '../curd'
import { half } from '../dairy'

export const WHEEL = `
uniform vec3 soleA,soleB;
uniform float whirl; // half the turn over which its holes are drawn out, as in a film; 0: he stands, or rolls slowly
${HOLES}
/** How much light comes through cheese that is so thick, from the side that has the sun: blue is gone first. */
vec3 melts(float thick){ return exp(-max(thick,0.)*vec3(5.5,10.,30.)); }
/** The threads of a coarse cloth, over and under each other: how high a point of it is. \`q\`: in threads. */
float woven(vec2 q){
  vec2 f=abs(sin(q*3.14159)), i=floor(q);
  float over=mod(i.x+i.y,2.);
  return mix(f.x*(.62+.38*f.y),f.y*(.62+.38*f.x),over);
}
/** Unevenness, all ways alike: hairs are in the other two numbers. */
vec3 uneven(vec4 a,vec4 b){ return vec3(a.b,b.b,a.a)-.5; }
/** Noise on something with three sides, without a seam. */
vec4 all3(vec3 q,vec3 d){ vec3 a=d*d; a*=a; a/=max(dot(a,vec3(1.)),1e-4); return texture(pelt,q.yz,again.w)*a.x+texture(pelt,q.zx+.37,again.w)*a.y+texture(pelt,q.xy+.71,again.w)*a.z; }

// What of it the end has to know (he.ts): whether it is wax, and how far in one of its holes one looks, or in the crack where it has torn.
bool waxed, holed;
float hollow_=0., torn=0., took;
vec4 mid_, tiny_;
vec3 pocket, pocket_much=vec3(0.);
/** What its rind or its cheese is like there. \`behind\`: how much sun stands on its other side. */
void wheeled(vec3 n,vec3 m,vec3 V,float sun,vec4 around,float behind,float px){
  vec3 flat_=vec3((Q.x<0.?-1.:1.)*wedge.y,wedge.x,0.);
  mat3 B=mat3(pose[0]);
  vec3 look=safe(-V*B), light=safe(key*B);
  float side=abs(Q.z), r=length(Q.xy), a=atan(Q.x,-Q.y);
  float fine=1.-smoothstep(.0035,.016,px);
  vec4 big=all3(Q*.61,m), mid=all3(Q*2.3,m), tiny=all3(Q*7.7,m);
  mid_=mid; tiny_=tiny;
  waxed=K==Wax||(K==Crumb&&side>.335&&r>.875);
  if(waxed){
    // The cloth: its threads go round the wheel and across the rind, a little crooked, and the wax has run into some of them.
    float p=K==Wax&&detail.x!=.5?detail.y:sat((r-.872)/.14);
    vec2 q=vec2(a*94.+(big.b-.5)*9.+(mid.b-.5)*2.,p*31.+2.*sin(a*3.)+(big.b-.5)*7.+(mid.b-.5)*2.);
    float show=smoothstep(.36,.62,mid.b*.6+big.b*.4)*.85+.15, runs=smoothstep(.975,1.012,r)*smoothstep(.33,.41,side);
    float worn=sat(runs*(.7+1.3*(mid.b-.4)+.6*(tiny.b-.45)));
    float seen=(1.-smoothstep(.2,.62,px*94.))*show*(1.-.85*worn), e=.16;
    float h=woven(q), hx=woven(q+vec2(e,0.))-h, hy=woven(q+vec2(0.,e))-h;
    vec3 round_=safe(vec3(-Q.y,Q.x,0.)), across=safe(cross(m,round_));
    // Creases where the cloth lay double, thumb marks, and what stones have done to its edge.
    float crease=0.;
    for(int i=0;i<4;i++){ float k=float(i), c=abs(sin((a+k*1.71+.25*(p-.5)*sin(k*4.)+.05*(mid.b-.5))*.5)); crease+=(1.-smoothstep(.0,.0065,c))*step(.3,fract(k*.37+.2)); }
    vec3 bump=round_*hx*seen*1.15+across*hy*seen*1.15+uneven(mid,big)*.09+uneven(tiny,mid)*.12*worn+vec3(big.b-.5,big.a-.5,mid.b-.5)*.1;
    vec3 w=safe(n-B*(bump-m*dot(m,bump))*.8);
    // Dark red where it is thick, brighter where it is thin or scratched; pale dust lies in the weave, and flour on top of all of it.
    vec3 red=mix(vec3(.2,.0065,.006),vec3(.36,.02,.014),sat(.45+.9*(big.b-.5)+.5*(mid.b-.5)+.35*(h-.5)*seen));
    float dust=(1.-h)*seen*(.35+.5*smoothstep(.35,.7,big.b))+.12*smoothstep(.5,.8,mid.b);
    red=mix(red,vec3(.44,.3,.21),dust*.42);
    red=mix(red,mix(vec3(.4,.07,.045),vec3(.45,.33,.22),.55*smoothstep(.45,.8,tiny.b)),worn*.6*(.35+.65*smoothstep(.25,.6,tiny.r)));
    red*=1.-.55*crease*fine;
    red=mix(red,vec3(.33,.245,.165),upon.y*(.3+.5*runs)*smoothstep(.3,.65,mid.b+.2*tiny.b));
    paints(red,w,.55,1.);
    // Light goes a little way into wax.
    also_=glow*vec3(.028,.0012,.0008)*(1.-sat(dot(w,key)))*sat(.3+dot(n,key))*sun;
    float rough=mix(.3+.22*smoothstep(.3,.7,mid.b),.68,sat(worn*1.2+dust*.8))*(1.-.5*upon.x);
    shows(reflect(-V,w),rough,mix(.035,.5,pow(1.-sat(dot(w,V)),5.))*(1.-.75*rough));
    flashes(w,rough,.045);
  }else{
    vec3 Q_=K==Crumb?Q-flat_*dot(Q,flat_):Q;
    int surface=K==Crumb?2:abs(m.z)>.7?0:1;
    bool gnawed=K==Crumb&&detail.z>.5;
    float rim;
    vec4 h=holeAt(Q_,surface,rim);
    if(gnawed) rim=9.;
    // No hole is quite round.
    rim+=.007*(mid.b-.5)+.0015*(tiny.b-.5);
    float aa=clamp(px*.6,.0006,.03), inside=1.-smoothstep(-aa,aa,rim);
    float cut=detail.x>.5?1.:dot(vec2(abs(Q.x),Q.y),wedge.yx), ends=surface==2?min(.485-side,.996-r):surface==1?min(cut,.36-side):min(cut,.9-r);
    // In one of them it has torn when it was cut.
    if(surface==2&&!gnawed){
      vec2 t=vec2(length(Q_.xy)-.66,(Q_.z*(Q.x<0.?-1.:1.)+.17)*1.);
      float l=t.x*.55+t.y*.83, across=t.x*.83-t.y*.55+.018*sin(l*31.)+.02*(mid.b-.5);
      torn=(1.-smoothstep(.0,.0125*(1.-smoothstep(.12,.33,l)),abs(across)))*smoothstep(.1,.15,l)*(1.-smoothstep(.3,.34,l));
    }
    // Inside it is ivory and damp, towards the rind it goes to butter and then darker; the outside is a dry crust.
    float deep_=surface==2?min(.5-side,1.-r):.0;
    vec3 base;
    if(surface==2){
      base=mix(vec3(.6,.35,.095),vec3(.77,.57,.25),smoothstep(.0,.07,deep_));
      base=mix(base,vec3(.8,.655,.37),smoothstep(.05,.32,deep_));
      base*=mix(.62,1.,smoothstep(.02,.22,r));
    }else base=mix(vec3(.62,.395,.135),vec3(.73,.525,.225),smoothstep(.35,.7,big.b*.6+mid.b*.4));
    // Curd: soft clouds in it, small pits, a few fine cracks.
    vec4 grain_=all3(Q*19.,m);
    base*=1.+.12*(big.b-.5)+.13*(mid.b-.5)+.2*(grain_.b-.5)*fine;
    float pit_=max(smoothstep(.62,.85,tiny.b),smoothstep(.66,.8,grain_.b))*fine, crack=(1.-smoothstep(.0,.055,mid.a))*smoothstep(.52,.75,big.b)*fine;
    base*=1.-.24*pit_-(surface==2?.1:.26)*crack;
    if(gnawed) base*=mix(vec3(.86,.78,.68),vec3(1.),sq(2.*detail.y-1.));
    vec3 over_=surface==2?(.485-side<.996-r?vec3(0.,0.,sign(Q.z)):vec3(Q.xy/max(r,.01),0.)):-flat_;
    float worn=gnawed?0.:1.-smoothstep(0.,.03+.012*(mid.b-.5),surface==2?ends:cut);
    vec3 toward=h.xyz-Q_, grain=(vec3(tiny.b,mid.b,tiny.a*.3+.35)-.5)*(surface==2?.15:.2)*fine+uneven(mid,big)*.15;
    float lip=1.-smoothstep(0.,.01+.13*h.w,abs(rim));
    vec3 w=safe(B*(m+grain-m*dot(m,grain)+over_*worn*.85+safe(toward-m*dot(toward,m))*lip*.8));
    base=mix(base,vec3(.8,.62,.3),.4*worn);
    base=mix(base,vec3(.34,.25,.165),upon.y*(surface==2?.12:.42)*smoothstep(.35,.7,mid.b+.2*tiny.b));
    float l=dot(w,key);
    paints(base,w,.8,1.);
    // What has gone in at a bright edge comes out beside it, warm; and against the sun its edges glow.
    float through=sat(.25-l)*(.35+.65*sat(-dot(V,key)));
    also_=glow*vec3(1.,.72,.34)*melts(max(ends,0.)*1.3+.02)*through*behind*.62+glow*base*vec3(1.,.6,.22)*.07*(1.-sun*smoothstep(-.3,.6,l))*behind;
    // In the shade it is the light that has gone through it that one sees: it stays a warm thing.
    also_+=base*(glow*.09+shade*.05)*vec3(1.1,.72,.26)*(1.-sun*smoothstep(-.1,.5,l));
    float rough=(surface==2?mix(.42,.3,smoothstep(.4,.7,mid.b)):.62)*(1.-.45*upon.x);
    flashes(w,rough,surface==2?.05:.028);
    shows(reflect(-V,w),rough,mix(surface==2?.028:.012,.13,pow(1.-sat(dot(w,V)),5.))*(1.-.6*rough));
    hollow_=inside;
    if(inside>0.){
      // Each pocket is a sphere, smooth and a little wet: sun and eye both have to look in through its mouth.
      vec3 o=Q_-h.xyz;
      float b=dot(o,look), t=max(0.,-b+sqrt(max(b*b-dot(o,o)+h.w*h.w,0.)));
      vec3 x=Q_+look*t, wall=safe(h.xyz-x);
      // Smooth, but not turned on a lathe.
      vec4 skin_=all3(x*1.9,wall);
      vec4 skin2_=all3(x*4.7+.3,wall);
      wall=safe(wall+(vec3(skin_.b,skin2_.b,all3(x*3.1+.6,wall).b)-.5)*.2);
      vec3 ww=safe(B*wall);
      float deep=sat(dot(Q_-x,m)/max(h.w,.0001));
      if(detail.x<.5&&rim<0.&&(dot(vec2(abs(x.x),x.y),wedge.yx)<-.002||(surface==2&&abs(x.z)>${half}+.002))) discard;
      vec3 hit=x+light*(2.*max(dot(wall,light),0.)*h.w);
      float over=surface==1?length(hit.xy)-.996:dot(hit-Q_,m);
      float lights=smoothstep(-.012,.02,over+.003*(skin_.b-.5))*smoothstep(-.05,.02,dot(light,m))*sun;
      vec3 up_=vec3(0.,1.,0.)*B;
      up_-=m*dot(up_,m);
      float sky=sat(.42+.34*dot(wall,m)+.3*ww.y)*mix(1.,.22,smoothstep(-.5,.9,dot(o,up_)/max(h.w,.001)))*mix(1.,.42,deep);
      vec3 pit=mix(vec3(.7,.44,.14),vec3(.6,.3,.07),deep);
      if(surface==2) pit=mix(pit,vec3(.75,.55,.25),.6);
      pit*=.92+.2*(skin_.b-.5);
      // The walls light each other: all that the sun gets to is nearly as bright, and what looks down is the darkest. (A ball has it the other way round, and that is what one takes a hole for that is lit like one.)
      float round_=dot(o,up_)/max(h.w,.001);
      pocket=pit*(glow*mix(vec3(.62),smoothstep(vec3(-.35,-.22,-.12),vec3(.9),vec3(dot(ww,key))),.4)*lights*mix(1.12,.72,smoothstep(-.7,.8,round_))+(dome(ww)*around.a+around.rgb)*sky)+pit*lamp_*sky;
      // Light goes from wall to wall in there, and each time it is more orange.
      pocket+=pit*vec3(1.,.55,.2)*(glow*behind*sat(.2+dot(light,m))*mix(.16,.3,smoothstep(-.5*h.w,0.,over))+shade*.1)*(.4+.6*sky);
      pocket+=glow*vec3(1.,.55,.17)*melts(max(ends,0.)*1.2+.05)*through*behind*.5;
      vec3 r_=reflect(-V,ww);
      float opens=smoothstep(.0,.5,dot(r_*B,m));
      pocket+=glow*lights*flash(ww,V,halfway(-V),.5)*.03;
      // What of the world lies in it, or on the cheese round it: at its rim, a point wide, only the one of the two.
      holed=inside>.5;
      if(holed){ shows(r_,.3,0.); pocket_much=vec3(mix(.03,.5,pow(1.-sat(dot(ww,V)),5.))*opens*sky*1.2); }
    }
  }
  // Hardly to its sides, and in no hole.
  took=(1.-hollow_)*(K==Wax||(K!=Crumb&&abs(m.z)<.7)?1.:K==Crumb?.15:.75*smoothstep(.62,.88,r));
}
/** In a blue shade it stays red wax and does not turn to plum. */
vec3 waxen(vec3 lit){
  if(waxed){ lit.g=max(lit.g,.055*lit.r); lit.b=min(lit.b,.42*lit.g+.02*lit.r); }
  return lit;
}
/** What lies in the wax has next to no colour; and what lies in a hole is no light of the cheese round it. */
vec3 dulled(vec3 world_){
  if(waxed) return mix(world_,bright(world_)*vec3(1.08,.97,.9),.7);
  if(holed) pocket+=world_*pocket_much;
  return world_;
}
/** When all the light is on it: none of it goes blue, and then come the crack and the hole. */
vec3 finished_(vec3 lit,vec3 n,vec3 m,vec3 V,float sun,vec4 around,float px){
  lit.b=min(lit.b,waxed?.6*lit.g+.015*lit.r:.64*lit.g);
  if(torn>0.) lit=mix(lit,painted(vec3(.35,.17,.04),looks,sun*.35,around,.7),torn*.86);
  return hollow_>0.?mix(lit,pocket,hollow_):lit;
}
/** Under his feet it is dark. */
float shaded_under(){
  float d=min(distance(P,soleA),distance(P,soleB)), far=distance(P,.5*(soleA+soleB));
  return (1.-.6*exp(-sq(d*8.4)))*(1.-.26*exp(-sq(d*3.2)))*(1.-.18*exp(-sq(far*1.9)));
}
`
