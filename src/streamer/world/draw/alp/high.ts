import { BLOTS } from '../marks'

// Old snow and ice (ALP.snow, ALP.ice), as deep as one can look into them, for draw/surface.ts: all other stuffs are in look.ts. By places/rocks.
//
// What one can say with the paint: neutral is snow that light falls on; the more blue there is in it (blue less red), the deeper one looks into it, from .15 on into ice; and how dark it is holds for the light that comes through it, too.
// Nothing that moves is made of it, and no program of what moves carries it: the snow on his cheese, and what comes off that, has a program of its own (snowed.ts) out of the tools that stand first here.

/** Asks for COMMON before it, as all of these do. */
export const CELLS = `
vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
/** Long soft waves in something smooth, as warm air leaves them in ice: how it leans there. */
vec3 waves_(vec3 p){ return .55*cos(p.yzx*vec3(1.9,2.3,1.7)+vec3(0.,2.1,4.4)+1.3*sin(p.zxy*.9))+.3*cos(p.zxy*vec3(4.3,3.7,5.1)+vec3(1.,3.3,.4)+sin(p.yzx*2.1)); }
/** A tile from three sides, for what has no sides of its own. */
vec3 allRound(vec3 p, vec3 m){
  vec3 a=m*m; a*=a; a/=a.x+a.y+a.z+1e-4;
  return texture(marks,vec3(p.zy,${BLOTS}.)).rgb*a.x+texture(marks,vec3(p.xz+.37,${BLOTS}.)).rgb*a.y+texture(marks,vec3(p.xy+.71,${BLOTS}.)).rgb*a.z;
}
`
/** Old snow under the sky: what light there is has gone from grain to grain and comes from all round, from the red clouds too, so in the shade it is a pale grey blue, and lighter than anything beside it; what lies in it, a needle, earth, keeps its colour. With the blue of the sky alone it was the fullest blue in the game (two art directors, 2027-01-01: "a bath towel"). `sun_`: how much of the sun it has. */
export const WHITED = `
vec3 whited(vec3 lit, vec3 c, float sun_){
  float b=max(bright(lit),1e-4), m=max(c.r,max(c.g,c.b)), white_=1.-smoothstep(.16,.4,(m-min(c.r,min(c.g,c.b)))/max(m,.01));
  // (And in the sun it is whiter than that: as yellow as the evening it was sand.)
  vec3 sunny=mix(b*vec3(1.06,1.,.95),lit,.58)*1.07;
  return mix(lit,mix(mix(lit,b*vec3(.92,1.,1.4),.74)*1.3,sunny,sun_),white_)+c*glow*vec3(.8,.84,1.)*.08;
}
`
export const EMBOSSED = `
/** A surface that is \`h\` metres higher there: its normal, from how that grows from pixel to pixel. */
vec3 embossed(vec3 n, vec3 p, float h){
  vec3 dx=dFdx(p), dy=dFdy(p), a=cross(dy,n), b=cross(n,dx);
  float det=dot(dx,a);
  vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);
  return normalize(max(abs(det),1e-9)*n-g*min(1.,abs(det)*.7/max(length(g),1e-9)));
}
`
export const GRAINS = `
/** Cells in space, as grains lie in firn, crumbs in old snow and hollows on it, \`many\` sizes of them: from the point to the middle of its own (in cells), and how much farther it is to the next one; \`whose_\`: three numbers of it. Of a tile
 * nothing would be left on a steep side but threads. (The ends of the loops are no constants: so no compiler writes them out, twenty-four times over.) */
vec4 cells_[3]=vec4[3](vec4(0.),vec4(0.),vec4(0.));
vec3 whose_[3]=vec3[3](vec3(0.),vec3(0.),vec3(0.));
void cellsAt(vec3 a, vec3 b, vec3 c, int many, int eight){
  for(int k=0;k<many;k++){
    vec3 p=k==0?a:k==1?b:c, g=floor(p-.5), f=p-g;
    vec4 mine=vec4(9.);
    float next=9.;
    for(int i=0;i<eight;i++){
      vec3 v=vec3(i&1,(i>>1)&1,i>>2), h=hash3(g+v+37.), o=v+.5+.72*(h-.5)-f;
      float d=dot(o,o);
      next=min(next,max(mine.w,d));
      if(d<mine.w){ mine=vec4(o,d); whose_[k]=h; }
    }
    cells_[k]=vec4(mine.xyz,sqrt(next)-sqrt(mine.w));
  }
}
`
export const HIGH = `
${CELLS}
${WHITED}
${EMBOSSED}
#if !defined(HERO) && !defined(LIVE)
${GRAINS}
// What one sees in the ice, for its light (firnLit): how thick it is, 0 to 1 and more; what of the day stands in its cracks and bubbles; how much of all this is ice and no snow; and how dark it has been painted.
float thick_=0., stands_=0., icy_=0., under_=1., wet_=1.;
/** Ice one looks into. The look goes on in it, bent, and meets what is there where it is: sheets of old cracks that stand in it, and air in three depths. So they move against one another as he rides under them. */
void iceIn(vec3 p, vec3 n, vec3 wide, vec3 way, float far){
  vec3 into=refract(way,normalize(n+.07*waves_(p*.8)),.77), q=p+.7*waves_(p*.23);
  float close_=1.-smoothstep(9.,30.,far);
  int three=far<9e3?3:1;
  for(int i=0;i<three;i++){
    vec3 a=i==0?vec3(.27,.1,.13):i==1?vec3(-.12,.21,.2):vec3(.05,-.16,.3);
    float s=fract(dot(q,a)+float(i)*.37), v=dot(into,a), t=(v>0.?1.-s:s)/max(abs(v),.004);
    vec3 at=p+into*t;
    vec3 there=textureLod(marks,vec3(at.xy*vec2(.16,.19)+at.z*vec2(.11,-.14)+float(i)*.31,${BLOTS}.),1.+far*.05).rgb;
    float sheet=smoothstep(.47,.6,there.r*.6+there.g*.4);
    float frost=textureLod(marks,vec3(at.zx*.83+at.y*.61,${BLOTS}.),far*.06).r;
    stands_+=sheet*(exp(-t*1.5)*(.04+.55*there.b*frost*frost*2.)+.6*exp(-t*26./(1.+far*.12)));
  }
  if(close_>0.) for(int i=0;i<three;i++){
    float d=i==0?.06:i==1?.5:1.5, large=i==0?.34:i==1?.3:.42;
    vec3 b=(p+into*d)/large, g=floor(b), h=hash3(g+float(i)*17.), o=b-g-.5-.6*(h-.5);
    float r=(.04+.13*h.x*h.x*h.x*h.x)*(.6+.8*wide.b), l=length(o), blur=i==0?.7:i==1?.4:.1;
    stands_+=close_*step(h.y,.25+1.3*(wide.g-.3))*(1.-smoothstep(r*blur,r,l))*(.35+.9*smoothstep(.1,.9,dot(o,vec3(0.,-1.,.3))/r+.3))*(i==0?.9:i==1?.6:.4);
  }
}
/** How deep an old track is there, 0 to 1, and how the snow leans to both sides of it. The sledge has come down the tongue (RUN in places/rocks/plan.ts), and a hare has gone across. */
float trackIn(vec3 P, inout vec3 n){
  float u=(-272.-P.z)/55.;
  if(u<-.05||u>1.05||P.x<98.||P.x>134.) return 0.;
  vec2 x=vec2(P.x-(106.231+u*(7.11+u*(8.774+u*(-22.572+u*24.447)))),(7.11+u*(17.548+u*(-67.716+u*97.788)))/-55.);
  float aside=x.x/sqrt(1.+x.y*x.y), rut=abs(aside)-2.2, deep=exp(-rut*rut*26.);
  n=normalize(n-vec3(1.,0.,-x.y)*sign(aside)*rut*deep*4.6);
  // Two feet side by side before, and two one behind the other after that, and then a leap.
  float z=P.z+293.+1.9*sin(P.x*.21), leap=P.x/1.9, k=fract(leap)*1.9;
  vec2 o=vec2(9.);
  for(int i=0;i<4;i++){ vec2 at=vec2(k,z)-(i==0?vec2(.3,.1):i==1?vec2(.62,-.06):i==2?vec2(1.02,.24):vec2(1.06,-.2)); if(dot(at,at)<dot(o,o)) o=at; }
  float foot_=exp(-dot(o*vec2(1.,1.5),o*vec2(1.,1.5))*75.);
  n=normalize(n-vec3(o.x,0.,o.y)*foot_*8.);
  return max(deep*.8,foot_);
}
/** Snow of last winter: white in the sun, grains as large as peas, dished by the sun, and in places grey from the dust of the whole spring. \`deep\`: how far one looks into it. */
void firn(vec3 p, vec3 m, vec3 P, vec3 way, float far, float deep, inout vec3 n, inout vec3 c, inout vec4 how){
  vec3 wide=allRound(p/11.,m), mid=allRound(p/2.7,m);
  icy_=smoothstep(.1,.36,deep);
  // (Before anything lies on it: dirt and grain of the snow beside it had torn the ice into flakes.)
  under_=clamp(c.b/(.84-.1*deep),0.,1.); under_*=under_;
  n=normalize(n+waves_(p)*(.03+.1*icy_)*(1.-smoothstep(12.,60.,far)));
  how=vec4(.06,20.,.18,.3);
  if(icy_<1.){
    float open_=smoothstep(.1,.6,n.y)*(1.-icy_), near_=1.-smoothstep(40.,110.,far), close_=1.-smoothstep(8.,24.,far);
    // The sun has eaten it, hollow beside hollow, each a third as wide as his wheel, sharp where two of them meet. There lies the dust, and in lines where the snow went down for a week.
    cellsAt(p*vec3(1.05,.75,1.05)+.85*waves_(p*.5),p.yzx*4.3+.5*waves_(p*1.7),(mid-.5)*9.+vec3(p.x*.8+p.z*.6,p.y*.8+p.x*.36-p.z*.48,p.z*.6+p.y*.6-p.x*.48)*21.,close_>0.?3:near_>0.?2:1,far<9e3?8:1);
    vec4 cup=cells_[0], crumb=cells_[1], grain=cells_[2];
    vec3 who=whose_[0], lump_=whose_[1], turn=whose_[2];
    // The wind of the winter has left ripples in it, steep on the one side, in fields; and somebody's sledge its two runners, and a hare its feet, weeks ago: all of it has sunk in and gone round.
    vec2 blown=vec2(.83,.56);
    float wave_=dot(P.xz,blown)*6.4+5.*wide.b+1.6*mid.r, field_=smoothstep(.4,.62,wide.g*.7+mid.b*.3)*near_*open_;
    float track_=near_*open_*trackIn(P,n);
    n=normalize(n-vec3(blown.x,0.,blown.y)*(cos(wave_)+.45*cos(2.*wave_+.7))*.13*field_);
    c*=(1.+field_*.075*sin(wave_+.5))*(1.-.2*track_);
    float ridge=1.-smoothstep(0.,.42,cup.w), runs=1.-smoothstep(.04,.2,abs(fract(p.y*.55+wide.r*1.7+mid.g*.35)-.5));
    n=normalize(n+(cup.xyz-n*dot(cup.xyz,n))*(.25+.75*who.x)*smoothstep(.3,.62,wide.r)*smoothstep(-.06,.2,cup.w)*mix(1.5,2.4,smoothstep(6.,20.,far))*near_*open_);
    float dust=clamp((.6*ridge+.1)*smoothstep(.53,.7,mid.r*.5+wide.g*.5)+runs*smoothstep(.52,.64,wide.b*.6+mid.b*.4),0.,1.)*(.35+.65*open_);
    // White on its crests; in the hollows it has more of the sky, and of itself.
    float low_=(1.-smoothstep(.05,.6,length(cup.xyz)))*near_*open_;
    c*=mix(vec3(1.15,1.125,1.08),vec3(.84,.86,.895),low_*(.3+.7*who.y))*(.9+.2*mid.b);
    // And crumbs, as large as a paw; some of them are earth, or a little stone.
    float round_=dot(crumb.xyz,crumb.xyz);
    n=normalize(n+(-crumb.xyz+n*dot(crumb.xyz,n))*(.1+.44*lump_.x)*near_*near_*(1.-icy_));
    c*=1.+near_*(.055-.2*round_+.1*(lump_.y-.5));
    c=mix(c,vec3(.36,.3,.245)*(.7+.6*lump_.y),near_*.7*step(lump_.z,.004+.2*dust*dust)*(1.-smoothstep(.07,.19,sqrt(round_)+.05*(who.x-.5))));
    // Where it has been cut one sees the winter: each fall of snow a layer, and between two of them the dust of a fine week.
    float side=(1.-smoothstep(.3,.62,abs(n.y)))*(1.-icy_), l=P.y*1.15+.6*(wide.r-.5)+.25*(mid.g-.5);
    vec3 falls=textureLod(marks,vec3(l*.21,.42,${BLOTS}.),1.).rgb;
    c*=1.-side*(.3*smoothstep(.56,.62,falls.r)*(1.-smoothstep(.64,.74,falls.r))+.1*(falls.g-.3));
    if(close_>0.){
      // Needles of a spruce that the wind has brought: two to a twig, bent, and sunk in up to the middle, for they are warmer than what they lie on.
      if(who.z<.1+.4*dust){
        vec3 x=-cup.xyz-(who-.5)*.5, d=normalize(cross(m,who-.5)+vec3(1e-4)), e=cross(m,d);
        vec2 q=vec2(dot(x,d),dot(x,e));
        float long_=.04+.075*who.x*who.x, fine=.0048+far*.0007, apart=.08+.5*fract(who.y*7.3);
        // (One in three has lost the other.)
        for(int i=0;i<(fract(who.x*13.7)<.34?1:2);i++){
          float t=q.x/long_*.5+.5, y=q.y-(who.y-.5)*.5*long_*t*t, lies=smoothstep(.0,.05,t)*(1.-smoothstep(.9,1.,t)), out_=smoothstep(.2,.55,t);
          c*=1.-.3*lies*(1.-smoothstep(0.,.03,abs(y+.008)));
          c=mix(c,vec3(.31,.165,.095)*(.8+.5*out_),close_*lies*(.35+.65*out_)*(1.-smoothstep(fine*.6,fine*1.5,abs(y))));
          q.x+=long_; q=mat2(cos(apart),-sin(apart),sin(apart),cos(apart))*q; q.x-=long_*(.7+.3*who.y);
        }
      }
      // Grain beside grain, round and half clear; here and there one of dust.
      vec3 lean=.95*(turn-.5)-.85*grain.xyz;
      vec3 fine_=allRound(p/.47,m);
      n=normalize(n+(lean-n*dot(lean,n))*.34*close_);
      c*=1.+close_*(.16*(turn.y-.5)-.13*dot(grain.xyz,grain.xyz)+.13*(fine_.g-.5)+.03);
      c=mix(c,vec3(.26,.2,.15),close_*.75*step(turn.z,dust*.13)*(1.-smoothstep(.16,.4,length(grain.xyz))));
    }
    c*=mix(vec3(1.),vec3(.8,.755,.71),dust*mix(.65,.4,close_));
  }
  if(icy_>0.){
    iceIn(p,n,wide,way,far);
    thick_=clamp(1.3*smoothstep(.22,1.02,deep+.34*(wide.r-.5))+.34*(wide.g-.5)+.3*(mid.g-.5)*(1.-.6*deep),0.,1.3);
    stands_*=1.-.55*smoothstep(10.,38.,far);
    wet_=.35+1.3*smoothstep(.35,.65,mid.r*.6+wide.b*.4);
    c=mix(c,vec3(.34,.5,.56),icy_);
    how=mix(how,vec4(0.,60.,.05,.3),icy_);
  }
}
/** And in the light: it goes in white and comes out blue, and here and there a grain turns its face to the sun. \`sky\`: what stands where it mirrors. */
vec3 firnLit(vec3 lit, vec3 c, vec3 n, vec3 P, vec3 way, float far, float sun, vec4 r, float deep, vec3 sky){
  float into=max(dot(way.xz,key.xz)/max(length(way.xz)*length(key.xz),.001),0.);
  // Inside, the light of the sun goes a hand's breadth past the edge of every shadow. And where the sun is not there is only the sky.
  lit=mix(whited(lit,c,sun*smoothstep(-.05,.3,dot(n,key))),lit,icy_);
  // Grains glitter towards the sun, and nowhere else.
  if(far<34.&&icy_<1.&&into>.1){
    vec3 q=P*21., g=floor(q), h=hash3(g);
    float spark=pow(max(dot(normalize(h-.5+n*.35),halfway(way)),0.),60.)*(1.-smoothstep(.1,.34,length(q-g-.5)));
    lit+=glow*spark*14.*smoothstep(.1,.7,into)*sun*max(1.-7.*icy_,0.)*(1.-smoothstep(14.,34.,far));
  }
  if(icy_<=0.) return lit;
  // Ice has no light but the day that comes through it: pale green where that is a hand's breadth, blue and dark where it is metres. Where it is open round it the picture from above says: whether anything still stands over him a few metres on, the way it looks.
  float thin_=1.-smoothstep(-.6,5.4,textureLod(above,((P.xz+n.xz*4.5)-overhead.xy)/overhead.z*.5+.5,3.9).a-P.y);
  vec3 dies=vec3(2.45,1.62,1.), day=(shade*.66+glow*.22)*vec3(1.,1.26,1.07);
  float t=max(thick_-.5*thin_*(1.-.6*thick_),0.);
  day*=under_;
  vec3 body=day*exp(-dies*t)+day*stands_*exp(-dies*t*.55)*vec3(.8,1.,1.05);
  // Wet: what shines in it is the open side, if that is where it mirrors.
  vec3 up=reflect(way,n);
  float e=clamp(1.+dot(way,n),0.,1.), open_=1.-smoothstep(-1.,3.,textureLod(above,((P.xz+up.xz*7.)-overhead.xy)/overhead.z*.5+.5,3.).a-P.y-up.y*7.);
  body+=(sky*open_+shade*.08)*(.05+1.05*e*e*e)*(1.-.65*smoothstep(28.,80.,far))*wet_;
  // (Of what falls on it from outside only sun and lamps: how the light comes back from all round is known every few metres, and behind something so even one saw the net of that.)
  return mix(lit,max(lit-c*(dome(n)*r.a+r.rgb),vec3(0.))*.2+c*shade*.14+body,icy_);
}
#endif
/** Clear ice: a skin of light, the world upside down, and the sun in its middle. \`shows\`: what lies in it as in a mirror. How much of what lies behind it one does not see is in \`body\`. */
vec3 iceLit(vec3 c, vec3 n, vec3 P, vec3 way, float sun, vec4 r, vec3 shows, out float body){
  float e=clamp(-dot(n,way),0.,1.), rim=pow(1.-e,2.2);
  vec3 in_=refract(way,n,.74);
  vec3 seen=mirrored(normalize(in_+vec3(0.,.12,0.)),r,.1)*vec3(.84,.98,.96);
  // The sun comes through as through a lens: a streak down the side that is turned from it.
  float hot=pow(max(dot(normalize(in_),key),0.),7.);
  vec3 lit=seen*.62+c*(shade*.16+glow*.05*sun);
  lit+=glow*vec3(.82,.95,1.)*(hot*1.5+.5*rim*(.3+.7*max(dot(way,key),0.)))*(.35+.65*sun);
  lit+=shows*(.04+.7*pow(1.-e,4.))+glow*3.*sun*pow(max(dot(n,halfway(way)),0.),190.);
  // Clear at its middle, milky where air has frozen into it, bright down both sides.
  float milk=blots(vec2(P.y*.31,P.x*1.7+P.z*1.3)).g;
  lit+=(shade*.5+glow*.12)*(.25+milk*.6);
  body=clamp(.2+.35*smoothstep(.42,.7,milk)+.95*rim+.5*hot,0.,1.);
  return lit;
}
`
