import { BLOTS } from '../marks'

// Old snow and ice (ALP.snow, ALP.ice), as deep as one can look into them, for draw/surface.ts: all other stuffs are in look.ts. By places/rocks.
//
// What one can say with the paint: neutral is snow that light falls on; the more blue there is in it (blue less red), the deeper one looks into it; and the more red there is over the blue, the less of it is left: at .3 it is a skin of ice on the grass.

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
/** Snow of last winter: coarse as salt, grey from the dust of the whole spring, and dished by the sun. \`deep\`: how far one looks into it; \`gone\`: how little of it is left. Out comes how much of it hides what lies under it. */
float firn(vec3 p, vec3 m, vec3 P, float far, float deep, float gone, inout vec3 n, inout vec3 c, inout vec4 how){
  if(gone>0.) c=vec3(.8,.82,.84)*(c.g/.82);
  float near_=1.-smoothstep(12.,60.,far), close_=1.-smoothstep(2.,12.,far);
  vec3 wide=allRound(p/11.,m), mid=allRound(p/2.7,m);
  // Two tiles over each other, turned and never as large as each other: one alone that comes again looks knitted. (Bent instead, as it was, each grain was drawn out to a hair.)
  vec3 q=p+.22*waves_(p*.37), q2=vec3(q.x*.8+q.z*.6,q.y+.37,q.z*.8-q.x*.6), m2=vec3(m.x*.8+m.z*.6,m.y,m.z*.8-m.x*.6);
  vec3 small=mix(allRound(q/1.31,m),allRound(q.zxy/.83+.4,m.zxy),.5), grain=.5+.72*(allRound(q/.29,m)+allRound(q2/.43,m2)-1.);
  float top_=smoothstep(.25,.8,n.y)*(1.-deep);
  // Dust gathers on the ridges between the hollows.
  float dust=smoothstep(.42,.72,mid.r*.55+wide.g*.5+.12*(small.b-.5))*top_;
#if !defined(HERO) && !defined(LIVE)
  // The sun has dished it, hollow beside hollow, each as large as his wheel or half of it, and sharp where two of them meet.
  if(top_>0.&&far<90.&&gone<.9){
    vec2 a=p.xz+.3*waves_(p*.3).xz, ax=dFdx(a), ay=dFdy(a);
    vec4 cup=alps(T_PEBBLES,a,ax,ay,5.2);
    float dished=top_*(1.-gone)*(1.-smoothstep(40.,90.,far)), ridge=1.-smoothstep(.02,.34,cup.a);
    n=normalize(mix(n,tilted(n,-leans(cup,T_PEBBLES)*.23,ax,ay,dFdx(P),dFdy(P)),dished));
    c*=1.-dished*(.14*ridge*(.5+mid.r)-.025);
    dust=max(dust*.8,.55*ridge*dished*smoothstep(.35,.65,mid.r));
  }
#endif
  c*=mix(vec3(1.),vec3(.8,.77,.72),dust*.75);
  // Where it has been cut one sees the winter: each fall of snow a layer, and between two of them the dust of a fine week.
  float side=1.-smoothstep(.3,.62,abs(n.y)), l=P.y*1.15+.6*(wide.r-.5)+.25*(mid.g-.5);
  vec3 falls=textureLod(marks,vec3(l*.21,.42,${BLOTS}.),1.).rgb;
  c*=1.-side*(1.-.93*deep)*(.34*smoothstep(.56,.62,falls.r)*(1.-smoothstep(.64,.74,falls.r))+.12*(falls.g-.3));
  c*=1.+close_*(grain.g-.5)*.16+near_*(small.r-.5)*.07;
#if defined(HERO) || defined(LIVE)
  n=embossed(n,P,(near_*.04*(small.r-.5)+close_*.014*(grain.g-.5))*(1.-smoothstep(.12,.5,deep)));
#else
  // Coarse as salt, and frozen into crumbs: off tiles that know their slopes, for worked out from pixel to pixel it was a weave, and without it a sheet.
  float coarse=(1.-smoothstep(8.,30.,far))*(1.-smoothstep(.12,.5,deep));
  if(coarse>0.){
    vec2 a=p.xz+p.y*vec2(.6,-.4), ax=dFdx(a), ay=dFdy(a);
    vec4 salt=alps(T_GRIT,a,ax,ay,1.7), crumbs=alps(T_SOIL,a.yx,ax.yx,ay.yx,.62);
    n=tilted(n,(leans(salt,T_GRIT)*1.1+leans(crumbs,T_SOIL).yx*.42)*coarse,ax,ay,dFdx(P),dFdy(P));
    c*=1.+coarse*(.55*(salt.b-.5)+.3*(min(crumbs.a,.8)-.42));
  }
#endif
  n=normalize(n+waves_(p)*(.05+.11*deep)*near_);
  // What has melted and frozen again has bubbles and long cracks in it.
  c=mix(c,c*mix(vec3(.72,.86,.95),vec3(1.25,1.12,1.04),smoothstep(.35,.7,mid.g*.6+wide.b*.45)),deep*.8);
  vec3 bent=p+.5*waves_(p*.45);
  float line_=min(abs(fract(dot(bent,vec3(.21,.34,.13)))-.5),abs(fract(dot(bent,vec3(-.17,.11,.29))+.3)-.5)), crack=(1.-smoothstep(.001,.006+far*.0004,line_))*smoothstep(.4,.62,wide.g);
  c=mix(c,vec3(.72,.86,.93),crack*deep*.3*near_);
  // The red of the light does not come back out of it.
  c*=mix(vec3(1.),vec3(.56,.84,1.06),deep*.8);
  how=vec4(.1+.75*deep,mix(20.,70.,deep),.18,.3);
  if(gone<=0.) return 1.;
  // Where it melts it is no longer white: coarse and grey first, then wet, like glass with sand in it, and its hem is eaten into by what lies under it.
  float eaten=gone+.34*(mid.r-.5)+.3*(small.g-.5)+.24*(grain.b-.5), grey_=smoothstep(.2,.85,eaten), wet_=smoothstep(.45,.95,eaten);
  c*=mix(vec3(1.),vec3(.8,.81,.8),grey_)*(1.-.24*grey_*smoothstep(.46,.66,small.r*.6+grain.r*.4));
  c=mix(c,vec3(.5,.47,.42)*(.75+.6*grain.g),.5*smoothstep(.6,.95,eaten));
  how=mix(how,vec4(.8,60.,.1,.3),wet_);
  return 1.-.5*smoothstep(.74,.95,eaten)-.56*smoothstep(.92,1.1,eaten);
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
/** Clear ice: a skin of light, the world upside down, and the sun in its middle. \`shows\`: what lies in it as in a mirror. How much of what lies behind it one does not see is in \`body\`. */
vec3 iceLit(vec3 c, vec3 n, vec3 P, vec3 way, float sun, vec4 r, vec3 shows, out float body){
  float e=clamp(-dot(n,way),0.,1.), rim=pow(1.-e,2.2);
  vec3 in_=refract(way,n,.74);
  vec3 seen=mirrored(normalize(in_+vec3(0.,.12,0.)),r,.1)*vec3(.66,.86,.97);
  // The sun comes through as through a lens: a streak down the side that is turned from it.
  float hot=pow(max(dot(normalize(in_),key),0.),7.);
  vec3 lit=seen*.62+c*(shade*.16+glow*.05*sun);
  lit+=glow*vec3(.82,.95,1.)*(hot*1.5+.5*rim*(.3+.7*max(dot(way,key),0.)))*(.35+.65*sun);
  lit+=shows*(.04+.7*pow(1.-e,4.))+glow*3.*sun*pow(max(dot(n,halfway(way)),0.),190.);
  body=clamp(.34+.7*rim+.5*hot,0.,1.);
  return lit;
}
`
