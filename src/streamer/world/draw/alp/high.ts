import { BLOTS } from '../marks'

// Old snow and ice (ALP.snow, ALP.ice), as deep as one can look into them, for draw/surface.ts: all other stuffs are in look.ts. By places/rocks.
//
// What one can say with the paint: neutral is snow that light falls on; the more blue there is in it (blue less red), the deeper one looks into it, from .15 on into ice; and how dark it is holds for the light that comes through it, too.
// Two of each: what lies still has all of it, and what moves (the snow on his cheese, and pieces of it) keeps what it has had: one sees it for a second, and every letter more is paid for by whoever comes for the first time.

/** Asks for COMMON before it. */
export const HIGH = `
vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
/** Long soft waves in something smooth, as warm air leaves them in ice: how it leans there. */
vec3 waves_(vec3 p){ return .55*cos(p.yzx*vec3(1.9,2.3,1.7)+vec3(0.,2.1,4.4)+1.3*sin(p.zxy*.9))+.3*cos(p.zxy*vec3(4.3,3.7,5.1)+vec3(1.,3.3,.4)+sin(p.yzx*2.1)); }
/** A tile from three sides, for what has no sides of its own. */
vec3 allRound(vec3 p, vec3 m){
  vec3 a=m*m; a*=a; a/=a.x+a.y+a.z+1e-4;
  return texture(marks,vec3(p.zy,${BLOTS}.)).rgb*a.x+texture(marks,vec3(p.xz+.37,${BLOTS}.)).rgb*a.y+texture(marks,vec3(p.xy+.71,${BLOTS}.)).rgb*a.z;
}
/** A surface that is \`h\` metres higher there: its normal, from how that grows from pixel to pixel. */
vec3 embossed(vec3 n, vec3 p, float h){
  vec3 dx=dFdx(p), dy=dFdy(p), a=cross(dy,n), b=cross(n,dx);
  float det=dot(dx,a);
  vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);
  return normalize(max(abs(det),1e-9)*n-g*min(1.,abs(det)*.7/max(length(g),1e-9)));
}
#if defined(HERO) || defined(LIVE)
/** Snow of last winter: coarse as salt, grey from the dust of the whole spring, and dished by the sun. \`deep\`: how far one looks into it; */
void firn(vec3 p, vec3 m, vec3 P, float far, float deep, inout vec3 n, inout vec3 c, inout vec4 how){
  float near_=1.-smoothstep(12.,60.,far), close_=1.-smoothstep(2.,12.,far);
  vec3 wide=allRound(p/11.,m), mid=allRound(p/2.7,m);
  // Two tiles over each other, turned and never as large as each other: one alone that comes again looks knitted. (Bent instead, as it was, each grain was drawn out to a hair.)
  vec3 q=p+.22*waves_(p*.37), q2=vec3(q.x*.8+q.z*.6,q.y+.37,q.z*.8-q.x*.6), m2=vec3(m.x*.8+m.z*.6,m.y,m.z*.8-m.x*.6);
  vec3 small=mix(allRound(q/1.31,m),allRound(q.zxy/.83+.4,m.zxy),.5), grain=.5+.72*(allRound(q/.29,m)+allRound(q2/.43,m2)-1.);
  float top_=smoothstep(.25,.8,n.y)*(1.-deep);
  // Dust gathers on the ridges between the hollows.
  float dust=smoothstep(.42,.72,mid.r*.55+wide.g*.5+.12*(small.b-.5))*top_;
  c*=mix(vec3(1.),vec3(.8,.77,.72),dust*.75);
  // Where it has been cut one sees the winter: each fall of snow a layer, and between two of them the dust of a fine week.
  float side=1.-smoothstep(.3,.62,abs(n.y)), l=P.y*1.15+.6*(wide.r-.5)+.25*(mid.g-.5);
  vec3 falls=textureLod(marks,vec3(l*.21,.42,${BLOTS}.),1.).rgb;
  c*=1.-side*(1.-.93*deep)*(.34*smoothstep(.56,.62,falls.r)*(1.-smoothstep(.64,.74,falls.r))+.12*(falls.g-.3));
  c*=1.+close_*(grain.g-.5)*.16+near_*(small.r-.5)*.07;
  n=embossed(n,P,(near_*.04*(small.r-.5)+close_*.014*(grain.g-.5))*(1.-smoothstep(.12,.5,deep)));
  n=normalize(n+waves_(p)*(.05+.11*deep)*near_);
  // What has melted and frozen again has bubbles and long cracks in it.
  c=mix(c,c*mix(vec3(.72,.86,.95),vec3(1.25,1.12,1.04),smoothstep(.35,.7,mid.g*.6+wide.b*.45)),deep*.8);
  vec3 bent=p+.5*waves_(p*.45);
  float line_=min(abs(fract(dot(bent,vec3(.21,.34,.13)))-.5),abs(fract(dot(bent,vec3(-.17,.11,.29))+.3)-.5)), crack=(1.-smoothstep(.001,.006+far*.0004,line_))*smoothstep(.4,.62,wide.g);
  c=mix(c,vec3(.72,.86,.93),crack*deep*.3*near_);
  // The red of the light does not come back out of it.
  c*=mix(vec3(1.),vec3(.56,.84,1.06),deep*.8);
  how=vec4(.1+.75*deep,mix(20.,70.,deep),.18,.3);
}
/** And in the light: it goes in white and comes out blue, and here and there a grain turns its face to the sun. */
vec3 firnLit(vec3 lit, vec3 c, vec3 n, vec3 P, vec3 way, float far, float sun, vec4 r, float deep){
  float l=dot(n,key), into=max(dot(way,key),0.);
  // Inside, the light of the sun goes a hand's breadth past the edge of every shadow.
  vec3 blue=mix(vec3(.62,.8,1.12),vec3(.16,.5,.86),deep);
  lit+=c*glow*blue*(.05+.16*deep*(.35+.65*into*into));
  lit+=c*shade*mix(vec3(.02,.05,.12),vec3(.05,.17,.27),deep)*(.35+.65*r.a);
  // Whoever stands under it sees the day through it, and whatever brown the path throws at it is lost in that. It is no light that comes back from anything: as long as all of it was guessed nobody had missed it.
  float under_=alpBack.x*(1.-smoothstep(.08,.45,r.a)), thin_=0.;
  // Towards its mouth it is thinner and has more of the day behind it: as one even blue it was a painted wall (2027-01-01). Where that is the picture from above says: whether anything still stands over him a few metres on, the way it looks.
  if(under_>0.) thin_=1.-smoothstep(-.6,5.4,textureLod(above,((P.xz+n.xz*4.5)-overhead.xy)/overhead.z*.5+.5,3.9).a-P.y);
  lit=mix(lit,bright(lit)*vec3(.84,.98,1.16),.75*under_)+c*(shade*mix(vec3(.36,.54,.74),vec3(.9,1.02,1.14),thin_)+glow*mix(vec3(.08,.14,.22),vec3(.42,.46,.5),thin_))*under_;
  lit=mix(lit,lit*vec3(.8,.97,1.12),.55*(1.-sun*smoothstep(-.1,.35,l)));
  if(far<34.){
    vec3 q=P*21.;
    vec3 g=floor(q), h=hash3(g);
    float spark=pow(max(dot(normalize(h-.5+n*.35),halfway(way)),0.),70.)*(1.-smoothstep(.06,.28,length(q-g-.5)));
    lit+=glow*spark*(5.5-4.*deep)*(.05+.95*sun)*(1.-smoothstep(12.,34.,far));
  }
  return lit;
}
#else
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
    c=mix(c,vec3(.27,.22,.175)*(.6+.8*lump_.y),near_*.85*step(lump_.z,.007+.24*dust*dust)*(1.-smoothstep(.11,.2,sqrt(round_)+.05*(who.x-.5))));
    // Where it has been cut one sees the winter: each fall of snow a layer, and between two of them the dust of a fine week.
    float side=(1.-smoothstep(.3,.62,abs(n.y)))*(1.-icy_), l=P.y*1.15+.6*(wide.r-.5)+.25*(mid.g-.5);
    vec3 falls=textureLod(marks,vec3(l*.21,.42,${BLOTS}.),1.).rgb;
    c*=1.-side*(.3*smoothstep(.56,.62,falls.r)*(1.-smoothstep(.64,.74,falls.r))+.1*(falls.g-.3));
    if(close_>0.){
      // A needle that the wind has brought.
      vec3 x=-cup.xyz-(who-.5)*.5, d=normalize(cross(m,who-.5)+vec3(1e-4));
      x-=m*dot(x,m);
      float along=dot(x,d);
      c=mix(c,vec3(.22,.13,.07),close_*(1.-smoothstep(.011,.019,length(x-d*along)))*step(abs(along),.19)*step(who.z,.1+.5*dust));
      // Grain beside grain, round and half clear; here and there one of dust.
      vec3 lean=.95*(turn-.5)-.85*grain.xyz;
      vec3 fine_=allRound(p/.47,m);
      n=normalize(n+(lean-n*dot(lean,n))*.34*close_);
      c*=1.+close_*(.16*(turn.y-.5)-.13*dot(grain.xyz,grain.xyz)+.34*(fine_.g-.5)+.03);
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
  lit+=c*glow*vec3(.75,.85,1.08)*.1*(1.-icy_);
  lit=mix(lit,lit*vec3(.74,.93,1.2),(1.-icy_)*(1.-sun*smoothstep(-.05,.3,dot(n,key))));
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
  return mix(lit,max(lit-c*(dome(n)*r.a+r.rgb),vec3(0.))*.35+c*shade*.14+body,icy_);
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
