import { ALP } from '../../alp/stuff'
import { BLOTS } from '../marks'

// What lies highest on the alp, for draw/surface.ts: gneiss with its layers and its lichen (`rock`), old snow (`snow`) and ice (`ice`), each as deep as one can look into it. By places/rocks; the job `matter` has all other stuffs, and may put a better one in the place of any of these.
//
// What one can say with the paint: `rock`: how light the stone is and which way it leans, as everywhere. `snow` and `ice`: neutral is snow that light falls on; the more blue there is in it (blue less red), the deeper one looks into it.

/** Which of them a thing is of, before surface.ts has turned its number into one of the island's. Asks for COMMON before it. */
export const HIGH = `
const float ALP_ROCK=${ALP.rock}., ALP_SNOW=${ALP.snow}., ALP_ICE=${ALP.ice}., ALP_SHADE=${ALP.shade}.;
vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
/** A tile from three sides, for what has no sides of its own. */
vec3 allRound(vec3 p, vec3 m){
  vec3 a=m*m; a*=a; a/=a.x+a.y+a.z+1e-4;
  return texture(marks,vec3(p.zy,${BLOTS}.)).rgb*a.x+texture(marks,vec3(p.xz+.37,${BLOTS}.)).rgb*a.y+texture(marks,vec3(p.xy+.71,${BLOTS}.)).rgb*a.z;
}
/** Long soft waves in something smooth, as warm air leaves them in ice: how it leans there. */
vec3 waves_(vec3 p){ return .55*cos(p.yzx*vec3(1.9,2.3,1.7)+vec3(0.,2.1,4.4)+1.3*sin(p.zxy*.9))+.3*cos(p.zxy*vec3(4.3,3.7,5.1)+vec3(1.,3.3,.4)+sin(p.yzx*2.1)); }
/** A surface that is \`h\` metres higher there: its normal, from how that grows from pixel to pixel. */
vec3 embossed(vec3 n, vec3 p, float h){
  vec3 dx=dFdx(p), dy=dFdy(p), a=cross(dy,n), b=cross(n,dx);
  float det=dot(dx,a);
  vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);
  return normalize(max(abs(det),1e-9)*n-g*min(1.,abs(det)*.7/max(length(g),1e-9)));
}
/** Round patches that grow on a stone, some large and some small: how far inside one is (below 0: outside), and which. */
vec2 patches(vec3 p, float many, out vec3 who){
  vec3 i=floor(p-.5);
  float best=-9.; who=vec3(0.);
  for(int k=0;k<8;k++){
    vec3 o=i+vec3(k&1,(k>>1)&1,(k>>2)&1), h=hash3(o+17.);
    vec3 g=hash3(o*1.7+3.1);
    if(g.x>many) continue;
    float r=mix(.16,.52,g.y*g.y), d=r-length(p-o-.5-(h-.5)*.7);
    if(d>best){ best=d; who=h.zxy; }
  }
  return vec2(best,who.x);
}
/** Gneiss: it was mud once and has been folded. Light and dark layers, mica that flashes, veins of quartz, and on it what grows a millimetre in a year. */
void gneiss(vec3 p, vec3 m, vec3 P, float far, inout vec3 n, inout vec3 c, inout vec4 how){
  float near_=1.-smoothstep(9.,34.,far), close_=1.-smoothstep(2.5,11.,far);
  vec3 wide=allRound(p/6.3,m), mid=allRound(p/1.9,m), small=allRound(p/.47,m);
  float lies=dot(p,vec3(.22,.95,.19))+1.7*(wide.r-.5)+.34*(mid.g-.5);
  vec3 layer=textureLod(marks,vec3(lies*.43,.3+wide.b*.1,${BLOTS}.),clamp(far*.03,0.,4.)).rgb, leaf_=textureLod(marks,vec3(lies*1.9,.7+mid.b*.08,${BLOTS}.),clamp(1.+far*.09,0.,6.)).rgb;
  float dark=smoothstep(.53,.68,layer.r)*.6+smoothstep(.56,.7,leaf_.g)*.34*near_, vein=smoothstep(.69,.76,layer.b)*smoothstep(.35,.6,mid.r);
  vec3 paint=c;
  c*=mix(1.12,.6,dark)*(.86+.3*wide.g);
  c=mix(c,c*vec3(1.1,1.,.86),smoothstep(.45,.7,wide.b)*.7);
  c=mix(c,vec3(.78,.76,.72),vein*.72);
  // Salt and pepper, close by.
  c*=1.+close_*((small.r-.5)*.34+(allRound(p/.13,m).g-.5)*.6)+near_*(mid.b-.5)*.22;
  // Rain has run down it for ten thousand years.
  float runs=blots(vec2((P.x-P.z)*.31,P.y*.035)).r;
  c*=1.-.26*smoothstep(.5,.72,runs)*(1.-smoothstep(.2,.7,abs(n.y)));
  float up=.03*(leaf_.g-.5)*near_+.022*(small.g-.5)*close_+.09*(mid.r-.5)*near_-.04*dark*near_;
  // Lichen, where the sky can see it: the map of yellow with its black borders, mint, white, and a little orange.
  float open_=smoothstep(-.35,.45,n.y+.5*(wide.g-.5))*.85+.1;
  vec3 who, who2;
  vec3 bent=p+(small-.5)*.34+(mid-.5)*.5;
  float a=patches(bent/2.6,.62*open_,who).x*2.6, b=patches(bent/.93+9.,.55*open_,who2).x*.93;
  if(b>a){ a=b; who=who2; }
  float on_=smoothstep(-.02-far*.0012,.05+far*.003,a);
  if(on_>0.){
    float crumbs=near_*(small.b-.5);
    vec3 map_=mix(vec3(.6,.62,.17),vec3(.7,.71,.26),small.g)*(1.-.75*smoothstep(.52,.6,allRound(p/.21,m).r)*close_);
    vec3 grows=who.y<.42?mix(map_,vec3(.09,.09,.08),(1.-smoothstep(.02,.13,a))*.9):who.y<.7?mix(vec3(.55,.65,.55),vec3(.66,.73,.63),smoothstep(0.,.3,a)):who.y<.92?mix(vec3(.72,.72,.68),vec3(.5,.51,.48),smoothstep(.1,.42,a)):vec3(.76,.4,.1);
    c=mix(c,grows*(1.+.5*crumbs),on_*(.78+.2*close_));
    up+=on_*(.018+.03*crumbs)*close_;
  }
  n=embossed(n,P,up);
  how=vec4(.16+.5*(1.-on_)*smoothstep(.6,.75,small.r)*close_,18.,.16,0.);
}
/** Snow of last winter: coarse as salt, grey from the dust of the whole spring, and dished by the sun. \`deep\`: how far one looks into it. */
void firn(vec3 p, vec3 m, vec3 P, float far, float deep, inout vec3 n, inout vec3 c, inout vec4 how){
  float near_=1.-smoothstep(12.,60.,far), close_=1.-smoothstep(2.,12.,far);
  vec3 wide=allRound(p/11.,m), mid=allRound(p/2.7,m);
  // Bent by what is larger, and never the same twice: as a tile that comes again it looks knitted.
  vec3 q=p+.9*(mid-.5)+1.7*(wide-.5), small=mix(allRound(q/1.31,m),allRound(q.zxy/.83+.4,m.zxy),.5), grain=allRound(q/.29,m);
  float top_=smoothstep(.25,.8,n.y)*(1.-deep);
  // Dust gathers on the ridges between the hollows, needles and seeds lie where the wind has left them.
  float dust=smoothstep(.42,.72,mid.r*.55+wide.g*.5+.12*(small.b-.5))*top_;
  c*=mix(vec3(1.),vec3(.8,.78,.75),dust*.75);
  c*=1.-top_*close_*.5*smoothstep(.735,.77,small.g*.5+grain.r*.5);
  // Where it has been cut one sees the winter: each fall of snow a layer, and between two of them the dust of a fine week.
  float side=1.-smoothstep(.3,.62,abs(n.y)), l=P.y*1.15+.6*(wide.r-.5)+.25*(mid.g-.5);
  vec3 falls=textureLod(marks,vec3(l*.21,.42,${BLOTS}.),1.).rgb;
  c*=1.-side*(1.-.93*deep)*(.34*smoothstep(.56,.62,falls.r)*(1.-smoothstep(.64,.74,falls.r))+.12*(falls.g-.3));
  c*=1.+close_*(grain.g-.5)*.16+near_*(small.r-.5)*.07;
  n=embossed(n,P,(near_*.055*(small.r-.5)+close_*.018*(grain.g-.5))*(1.-smoothstep(.12,.5,deep)));
  n=normalize(n+waves_(p)*(.05+.11*deep)*near_);
  // What has melted and frozen again has bubbles and long cracks in it.
  c=mix(c,c*mix(vec3(.72,.86,.95),vec3(1.25,1.12,1.04),smoothstep(.35,.7,mid.g*.6+wide.b*.45)),deep*.8);
  vec3 bent=p+.5*waves_(p*.45);
  float line_=min(abs(fract(dot(bent,vec3(.21,.34,.13)))-.5),abs(fract(dot(bent,vec3(-.17,.11,.29))+.3)-.5)), crack=(1.-smoothstep(.001,.006+far*.0004,line_))*smoothstep(.4,.62,wide.g);
  c=mix(c,vec3(.72,.86,.93),crack*deep*.55*near_);
  how=vec4(.1+.75*deep,mix(20.,70.,deep),.18,.3);
}
/** And in the light: it goes in white and comes out blue, and here and there a grain turns its face to the sun. */
vec3 firnLit(vec3 lit, vec3 c, vec3 n, vec3 P, vec3 way, float far, float sun, vec4 r, float deep){
  float l=dot(n,key), into=max(dot(way,key),0.);
  // Inside, the light of the sun goes a hand's breadth past the edge of every shadow.
  vec3 blue=mix(vec3(.62,.8,1.12),vec3(.16,.5,.86),deep);
  lit+=c*glow*blue*(.05+.16*deep*(.35+.65*into*into));
  lit+=c*shade*mix(vec3(.02,.05,.12),vec3(.05,.17,.27),deep)*(.35+.65*r.a);
  lit=mix(lit,lit*vec3(.8,.97,1.12),.55*(1.-sun*smoothstep(-.1,.35,l)));
  if(far<34.){
    vec3 q=P*9.;
    vec3 g=floor(q), h=hash3(g);
    float spark=pow(max(dot(normalize(h-.5+n*.35),halfway(way)),0.),70.)*(1.-smoothstep(.1,.34,length(q-g-.5)));
    lit+=glow*spark*(5.5-4.*deep)*(.05+.95*sun)*(1.-smoothstep(12.,34.,far));
  }
  return lit;
}
/** Clear ice: a skin of light, the world upside down, and the sun in its middle. How much of what lies behind it one does not see is in \`body\`. */
vec3 iceLit(vec3 c, vec3 n, vec3 P, vec3 way, float sun, vec4 r, out float body){
  float e=clamp(-dot(n,way),0.,1.), rim=pow(1.-e,2.2);
  vec3 in_=refract(way,n,.74);
  vec3 seen=mirrored(normalize(in_+vec3(0.,.12,0.)),r,.1)*vec3(.66,.86,.97);
  // The sun comes through as through a lens: a streak down the side that is turned from it.
  float hot=pow(max(dot(normalize(in_),key),0.),7.);
  vec3 lit=seen*.62+c*(shade*.16+glow*.05*sun);
  lit+=glow*vec3(.82,.95,1.)*(hot*1.5+.5*rim*(.3+.7*max(dot(way,key),0.)))*(.35+.65*sun);
  lit+=mirrored(reflect(way,n),r,.05)*(.04+.7*pow(1.-e,4.))+glow*3.*sun*pow(max(dot(n,halfway(way)),0.),190.);
  body=clamp(.34+.7*rim+.5*hot,0.,1.);
  return lit;
}
`
