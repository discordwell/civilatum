// What things in the wood of the alp are made of, for draw/surface.ts and for the wood's own painter: the bark of a spruce with what grows on it, moss, needles. All of it is lit here, in the wood's own light (light.ts).
import { ALP } from '../../../alp/stuff'
import { LONG, ROUND } from '../../../alp/places/wood/bark'
import { KNOT, LOG, LOGBED, LOGWAY, SHAFTS } from '../../../alp/places/wood/plan'
import { METRES, TILE, TO_CRACK } from './tiles'

/** The middle of the patch of sun in the fallen trunk. */
const KNOT_LIES = SHAFTS[KNOT.nth]!.slice(0, 3)

/** It asks for COMMON before it, and for \`woody\`, the tiles. Only in a fragment. */
export const WOODEN = `
uniform sampler2DArray woody; // tiles.ts
vec4 tiled(vec2 p, float which, float metres){ return texture(woody,vec3(p/metres,which),again.w); }
/** A side that is as flat as its triangle, with what its tile says: \`uv\` is how the tile lies on it. */
vec3 carved(vec3 n, vec3 p, vec2 uv, vec2 slope){
  vec3 px=dFdx(p), py=dFdy(p);
  vec2 ux=dFdx(uv), uy=dFdy(uv);
  vec3 a=cross(py,n), b=cross(n,px), T=a*ux.x+b*uy.x, B=a*ux.y+b*uy.y;
  float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-14));
  vec3 q=n+(T*slope.x+B*slope.y)*m;
  return q/max(length(q),1e-4);
}
/** The greens of moss: \`own\` is a number of the star it belongs to, \`high\` how far up in it, \`big\` where on the map one is. */
vec3 mossy(float own, float high, vec3 big){
  vec3 deep=vec3(.07,.12,.025), fresh=mix(vec3(.23,.36,.055),vec3(.43,.52,.10),smoothstep(.3,.75,big.g+.35*(own-.5)));
  // One kind is blue in its green, and one goes to gold.
  fresh=mix(fresh,vec3(.24,.37,.17),smoothstep(.56,.72,big.r));
  // (Softly: where its foot is steep that had run down it as yellow stripes.)
  fresh=mix(fresh,vec3(.43,.45,.13),smoothstep(.55,.9,big.b)*.6);
  return mix(deep,fresh*(.86+.5*own),smoothstep(.05,.75,high));
}
/** Soft things in the light: it goes into them, and against it their tips burn. */
vec3 softlit(vec3 c, vec3 n, vec3 way, float sun, vec4 r, float soft){
  float l=dot(n,key), into=max(dot(way,key),0.), e=1.-max(dot(n,-way),0.);
  c=moonseen(c,MOON_TAKES);
  vec3 gone=pow(max(c,vec3(1e-4)),vec3(.75,.72,.95))*vec3(1.,1.1,.5);
  vec3 lit=glow*sun*(c*mix(max(l,0.),.5+.5*l,.45*soft)+gone*soft*(.10+.9*into*into*into)*(.35+.65*e));
  return lit+c*(dome(n)*r.a+r.rgb)+gone*soft*e*e*(shade*.22*r.a+r.rgb*.5);
}
/** Resin: here and there a trunk has been hurt, and from there it has run down in two or three lines, each as far as it came, with a bead at its end, and dried. How much of it is there, and how it is round across. */
vec2 resin(vec2 p){
  vec2 q=p/vec2(${(ROUND / 5).toFixed(2)},${(LONG / 5).toFixed(2)}), cell=floor(q), o=vec2(0.);
  float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  if(h>.3) return o;
  p=(q-cell)*vec2(${(ROUND / 5).toFixed(2)},${(LONG / 5).toFixed(2)});
  for(int i=0;i<3;i++){
    float k=fract(h*(37.+float(i)*19.)+float(i)*.37), hurt=9.6+h*6.-.35*k, far=1.1+3.6*k*k, s=(hurt-p.y)/far;
    if(s<0.||s>1.) continue;
    float wide=(.07+.06*k)*(.7+.3*smoothstep(0.,.1,s)+.75*smoothstep(1.-.5/far,1.-.2/far,s))*sqrt(1.-pow(max((s-1.)*far/.16+1.,0.),2.));
    float x=(p.x-2.2-h*5.-(float(i)-1.)*(.26+.2*k)-.05*sin(p.y*2.3+k*9.))/max(wide,.004);
    if(abs(x)<1.) o=vec2(1.-smoothstep(.7,1.,abs(x)),x);
  }
  return o;
}
/** The tile of moss on whatever side of a thing this is, in the metres of the world: what is painted on a root is longer than it is, and moss had run down it in streaks. */
vec4 mossed(vec3 P, vec3 n){
  vec3 a=abs(n), x=dFdx(P), y=dFdy(P);
  // (How fine it is has to be said: from one side to the next the place on the tile jumps.)
  float k=.97*exp2(again.w)/${METRES.moss.toFixed(1)};
  bool lies=a.y>.52, east=a.x>a.z;
  vec2 q=lies?P.xz:east?P.zy:P.xy, qx=lies?x.xz:east?x.zy:x.xy, qy=lies?y.xz:east?y.zy:y.xy;
  return textureGrad(woody,vec3(q*.97/${METRES.moss.toFixed(1)}+.3,${TILE.moss}.),qx*k,qy*k);
}
/**
 * Bark: \`p\` is where on the trunk, round it and along it in metres, \`moss\` how green it is there. Plates as high as his wheel, with cracks between them (tiles.ts, \`platesAt\`), and on each of them lie small scales: of their tile each plate has a piece of its own, so that comes back nowhere.
 * (Those scales alone, twenty times round the trunk, had been one stamp set in rows: two art directors, 2027-01-02.)
 */
vec3 sprucebark(vec3 P, vec3 n, vec2 p, float moss, vec3 way, float far, float px){
  vec3 big=blots(P.xz/5.3+P.y*.13), mid=blots(vec2(P.x+P.z,P.y)/2.1);
  vec4 plate=tiled(p,${TILE.plates}.,${METRES.plates}.), g=mossed(P,n);
  // (Each has its own; in a crack, where two numbers run into one another, it is dark.)
  vec2 from_=floor(plate.a*24.+.5)*vec2(.37,.61);
  vec2 q=p*.83+from_, qx=dFdx(p)*.83, qy=dFdy(p)*.83;
  vec4 t=textureGrad(woody,vec3(q/${METRES.bark.toFixed(4)},${TILE.bark}.),qx*.63*exp2(again.w),qy*.63*exp2(again.w));
  vec3 fibres=blots(p*vec2(2.7,.61)+from_*.4);
  float fine=1.-smoothstep(.016,.10,px), plain=1.-smoothstep(.09,.34,px), toCrack=plate.b*${TO_CRACK.toFixed(2)}+(t.b-.45)*.05*fine;
  float crack=(1.-smoothstep(.008,.07,toCrack+(fibres.g-.5)*.05))*plain, foot=(1.-smoothstep(.04,.19,toCrack))*plain;
  // Grey scales, brown where one has come off; no plate is quite as its neighbour is.
  vec3 c=mix(vec3(.35,.27,.215),vec3(.52,.44,.37),smoothstep(.15,.85,t.b+.14*(t.a-.5)+.4*(plate.a-.5)+.5*(fibres.g-.5)));
  c=mix(c,vec3(.47,.335,.25),smoothstep(.55,.95,t.a)*.25+.3*smoothstep(.5,.75,fibres.r));
  c*=1.+.28*(fibres.b-.5)*fine;
  c*=mix(.95,mix(.62,1.1,smoothstep(.02,.42,t.b)),fine)*(.93+.14*big.r)*(1.+.22*(plate.a-.5)*plain);
  // Down in a crack it is red and dark, and up its sides younger bark shows.
  c=mix(c,vec3(.43,.28,.20),foot*.42);
  c=mix(c,vec3(.175,.115,.08),crack*.8);
  // Farther off one sees no scales but how the rain has run down it for a hundred years.
  vec3 runs_=blots(vec2(p.x/16.,p.y/190.)), broad=blots(vec2(p.x/32.+.4,p.y/260.));
  c*=mix(vec3(.64,.62,.62),vec3(1.2,1.12,1.02),smoothstep(.28,.72,runs_.r*.6+broad.g*.4));
  // Lichen, in pale rounds.
  float spots=smoothstep(.62,.7,mid.g*.7+t.a*.2+.12*big.b)*(1.-foot);
  c=mix(c,vec3(.53,.58,.48)*(.8+.4*t.b),spots*.26*fine);
  // On the side that never sees the sun there is moss as far up as one sees, in tongues; it fills the cracks first.
  float north=smoothstep(.1,.8,-n.z)*(1.-smoothstep(28.,62.,p.y))*smoothstep(.42,.6,blots(vec2(p.x/15.,p.y/46.)+.2).g+.12*(big.b-.5));
  float green=smoothstep(.36,.62,max(moss,north*.62)+(g.b-.45)*.34-(t.b-.4)*.2+(mid.r-.5)*.5+.22*(foot-.3)*plain);
  vec2 slope=mix((t.rg*2.-1.)*.9*fine+(plate.rg*2.-1.)*1.15*plain,(g.rg*2.-1.)*1.2*fine+(plate.rg*2.-1.)*.5*plain,green);
  vec3 m=carved(n,P,p,slope);
  float sun=sunHere;
  vec4 r=roundHere;
  float hole=mix(1.,smoothstep(0.,.4,t.b)*.5+.5,fine)*(1.-.5*crack)*(1.-.14*foot);
  // The shade under trees is no blue one: what light there is has been on needles and bark before. And it comes from where the wood is open: there every scale has an edge that catches it.
  vec3 open_=normalize(vec3(key.x,.35,key.z)), dim=dome(m)*r.a;
  float edge=max(dot(m,open_)-dot(n,open_),0.), side=max(dot(m,open_),0.), in_=roofed_(P.xz);
  dim=mix(dim,bright(dim)*vec3(1.2,1.,.78),max(.72*max(in_,.55),foot*.9));
  vec3 lit=lin(c)*(glow*max(dot(m,key),0.)*sun+(dim+r.rgb*vec3(1.1,.97,.85))*hole+glow*vec3(1.,.86,.66)*in_*(.03*side+.2*edge*fine));
  vec2 ran=fine>0.?resin(p)*vec2((1.-green)*fine,1.):vec2(0.);
  if(ran.x>0.){
    vec3 wax=carved(n,P,p,vec2(ran.y*.9,0.));
    float shine=pow(max(dot(wax,normalize(open_-way)),0.),60.);
    lit=mix(lit,lin(vec3(.80,.40,.09))*(glow*sun*(.25+.9*max(dot(wax,key),0.))+dim*1.25+r.rgb+glow*vec3(1.,.8,.5)*in_*.05)+glow*vec3(1.,.86,.62)*shine*(.06*in_+1.1*sun),ran.x*.9);
  }
  // What is smooth of it takes a little of the sky, seen from the side.
  float e=1.-max(dot(m,-way),0.);
  lit+=(shade*r.a+r.rgb)*.10*e*e*e*(1.-green)*(1.-foot);
  if(green>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big))*mix(.45,1.,smoothstep(.1,.5,g.b))*mix(.72,1.,green),m,way,sun,r,1.),green);
  return lit;
}
/** How much of it stands behind everything, and not round whoever is in the wood: 0 near by, and everywhere for an eye under its crowns. */
float behind(vec3 P){ return smoothstep(90.,140.,length(P.xz-eye.xz))*(1.-roofed_(eye.xz)); }
/**
 * The same bark from across the pasture: plates, each as long as he is tall, and cracks between them. They go into one brown before they are finer than the picture. What stands in the paint of a trunk ends at ${LONG} m: above that it had been stripes, so how far up one is the height itself says.
 */
vec3 barkfar(vec3 P, vec3 n, vec2 p, float px){
  vec2 q=vec2(p.x,P.y)/${METRES.plates}.;
  vec4 t=tiled(q,${TILE.plates}.,1.);
  vec3 big=blots(vec2(p.x/${ROUND}.,P.y/71.)), broad=blots(P.xz/37.+P.y/190.);
  float fine=1.-smoothstep(.16,.5,px), in_=roofed_(P.xz);
  // (Seen from so far a crack is narrower than a point of its picture: what is left of it has to do.)
  vec3 c=mix(vec3(.345,.285,.245),mix(vec3(.225,.18,.15),vec3(.415,.345,.29)*(.86+.28*t.a),smoothstep(.1,.62,t.b)),fine)*(.8+.4*big.r);
  // Lichen, on the side the weather comes from, in patches as large as a door.
  float side=smoothstep(.1,.85,dot(n,vec3(-.78,0.,-.62)));
  c=mix(c,vec3(.45,.47,.37)*(.85+.3*t.b),side*smoothstep(.36,.62,big.g+.2*(broad.r-.5))*.6);
  vec3 m=carved(n,P,q,(t.rg*2.-1.)*1.6*fine);
  // Under the crowns the sun comes to it from one side only, and the deeper it stands the less.
  float l=dot(m,key), sun=mix(.95,.3,in_)*mix(sunHere,1.,.6);
  vec3 dim=dome(m);
  dim=mix(dim,bright(dim)*vec3(1.12,1.,.86),.45);
  // Towards its crown it stands in the shade of that.
  return lin(c)*(glow*vec3(1.,.97,.9)*smoothstep(-.1,.95,l)*sun+dim*mix(1.3,.95,in_))*(1.-.5*smoothstep(20.,${LONG},p.y));
}
/** The skin of a mushroom: moist, a little wax on it, and the light goes a finger deep. */
vec3 flesh(vec3 P, vec3 n, vec3 paint, vec3 way, float px){
  if(dot(n,way)>.05) n=-n;
  vec3 q=blots(P.xz*.9+P.y*.6), q2=blots(vec2(P.x-P.z,P.y)*2.7);
  float fine=1.-smoothstep(.01,.06,px), red=smoothstep(1.8,3.,paint.r/max(paint.g,.02));
  n=normalize(n+fine*vec3(q2.r-.5,q2.b-.5,q2.g-.5)*.22);
  vec3 c=lin(paint)*(.86+.28*q.g);
  // The red is thinner here and there, and orange shows.
  c=mix(c,c*vec3(1.05,2.6,1.4),red*smoothstep(.45,.75,q.r)*.6);
  float sun=sunHere, l=dot(n,key), e=1.-max(dot(n,-way),0.);
  vec4 r=roundHere;
  vec3 lit=glow*sun*(c*mix(max(l,0.),.5+.5*l,.35)+c*vec3(1.,.55,.35)*.16*max(.4-l,0.));
  lit+=c*(dome(n)*r.a+r.rgb*1.2);
  float wet=mix(.35,1.,red);
  lit+=glow*sun*wet*(pow(max(dot(n,halfway(way)),0.),90.)*1.6+pow(max(dot(n,halfway(way)),0.),14.)*.10);
  lit+=mirrored(reflect(way,n),r,.2)*wet*(.03+.30*pow(e,4.));
  return lit;
}
/** The leaves under its cap: the sun that falls on the cap from above comes through it, red and gold, most of all near the rim. */
vec3 gilled(vec3 P, vec3 n, vec3 paint, vec3 way){
  if(dot(n,way)>0.) n=-n;
  float rim=paint.b, sun=sunHere, into=max(dot(way,key),0.);
  vec3 c=lin(vec3(paint.rg,paint.g*.82));
  vec4 r=roundHere;
  vec3 through=mix(vec3(.55,.17,.05),vec3(1.,.52,.22),rim*rim)*(.10+.42*rim*rim*rim)*(.8+1.6*into*into);
  return c*(glow*sun*through+dome(vec3(n.x,-.4,n.z))*r.a*1.2+r.rgb*2.2+(glow*sun*.05+shade*.03)*vec3(.9,1.,.6));
}
/**
 * The fallen trunk from inside (alp/places/wood/log.ts), and the torn wood at its ends. Its fibres run along it, and it has gone soft in stripes: brown, ochre, here and there a crack across. Its paint says how freshly it is torn there, and how deep: grey where it has stood in the rain, honey where the bark lay over it until last winter.
 * At its foot lies the earth that has been carried in, and rises into the walls; no line says where the one ends and the other begins. (The land had looked through the bottom of it there, a stone plank cut out with scissors: two art directors, 2027-01-02.) What light there is comes from its two mouths, so whatever stands out of the wall has a side towards
 * the day; and from the patch of sun that falls through its knot-hole. The darkest place is brown.
 */
vec3 rotten(vec3 P, vec3 n, vec3 paint, vec3 way, float px){
  vec3 L=inLog_(P);
  const vec3 AX=vec3(${LOGWAY.dx.toFixed(4)},${(-(LOGBED[0] - LOGBED[1]) / LOGWAY.l).toFixed(4)},${LOGWAY.dz.toFixed(4)});
  float fresh=paint.r, deep_=paint.g, day=paint.b, r_=length(L.xy), fine=1.-smoothstep(.02,.12,px);
  // Round it, and along it; over its torn end that goes on towards its heart.
  vec2 p=vec2(atan(L.x,L.y)*${(ROUND / (2 * Math.PI)).toFixed(4)},L.z+r_);
  vec3 big=blots(p/vec2(7.,13.)), mid=blots(p/vec2(1.3,5.)+.3);
  vec4 t=tiled(p*(fresh>.5?vec2(3.1,.55):vec2(1.5,.3)),${TILE.grain}.,${METRES.grain.toFixed(1)}), t2=tiled(p*vec2(.55,.09)+.37,${TILE.grain}.,${METRES.grain.toFixed(1)}), g=mossed(P,n);
  float fibre=mix(t.b,t2.b,.35);
  // Stripes of it are harder than others: those stand out as ridges, each as long as he is, and between them it is dark. (Longer than that they were the lines round somebody who goes very fast.)
  float ridge=blots(vec2(p.x*.62,p.y*.13)+.17).g*.5+blots(vec2(p.x*.8,p.y*.47)+.6).b*.5;
  vec3 c=mix(vec3(.24,.195,.145),vec3(.56,.47,.345),smoothstep(.05,.95,.5*fibre+.5*(ridge-.5)+.45*(big.g-.5)+.27));
  c*=mix(.76,1.08,smoothstep(.22,.66,ridge))*(.88+.24*mid.b);
  // A crack across it now and then, where it falls apart into cubes.
  float at_=p.y/1.3+(mid.b-.5)*1.3+floor(p.x/.8+mid.r)*.37, crack=smoothstep(.44,.5,abs(fract(at_)-.5))*smoothstep(.42,.56,big.r+.4*(mid.g-.5))*(1.-fresh);
  c*=mix(1.,.45,crack*fine);
  // Torn: silver outside, honey within, and dark between two fibres. Who looks at its end sees its years, each broken a little higher or lower than the next, and along it the fibres themselves.
  float end_=fresh*smoothstep(.45,.85,abs(dot(n,AX))), years=(r_+.05*sin(p.x*1.1)+.035*(mid.b-.5))*9.5, late=smoothstep(.4,.95,fract(years)), step_=blots(vec2(floor(years)*.37,p.x*.21)).g;
  vec3 broken_=mix(vec3(.575,.55,.50),vec3(.63,.47,.31),smoothstep(.05,.75,deep_+.5*(mid.g-.5)))*mix(.55+.75*smoothstep(.15,.75,fibre),(1.08-.42*late)*(.62+.62*step_),end_);
  c=mix(c,broken_,fresh);
  vec3 m=carved(n,P,p,(vec2(t.r*2.-1.,0.)+.7*vec2(t2.r*2.-1.,0.)+vec2(0.,(fract(at_)-.5)*crack))*fine*mix(.9,1.2,fresh)*(1.-.75*end_));
  m=normalize(m+end_*fine*(blots(vec2(P.x-P.z,P.y)*1.3)-.5)*.8);
  // The earth on its floor: what lies lower than a hand over that is earth, and more where somebody has come near the wall.
  float over=L.y+${LOG.up.toFixed(2)}-.09*L.x*L.x, earth=1.-smoothstep(.12,.8,over+.8*(big.b-.5)+.35*(mid.b-.5)+.3*(g.b-.5)*fine);
  if(earth>0.){
    vec4 e=tiled(P.xz,${TILE.needles}.,${METRES.needles.toFixed(1)});
    vec3 wide=blots(P.xz/4.3+.4), own=mix(vec3(.395,.31,.225),vec3(.57,.465,.345),smoothstep(.3,.7,wide.g*.6+big.r*.4))*(1.+.75*(g.b-.45)*fine+.3*(e.b-.5)*fine);
    // Needles lie in it, fewer and fewer the farther in; and where he rolls it is trodden hard, and paler.
    own=mix(own,mix(vec3(.36,.27,.2),vec3(.6,.37,.2),e.a),smoothstep(.62,.75,e.b+.25*(day-.6))*fine*.8);
    own=mix(own,vec3(.60,.47,.34)*(.85+.3*g.b),.5*(1.-smoothstep(.5,1.5,abs(L.x)+.5*(wide.r-.5))));
    c=mix(c,own,earth);
    m=normalize(mix(m,n+vec3(e.r*2.-1.+g.r-.5,0.,e.g*2.-1.+g.g-.5)*.55*fine,earth));
  }
  float sun=sunHere, knot_=exp(-(L.z-${(LOG.hole - 1).toFixed(1)})*(L.z-${(LOG.hole - 1).toFixed(1)})/9.), damp=smoothstep(.5,.74,max(day*.72*smoothstep(-1.1,.35,n.y+1.1*(mid.r-.5)),.78*knot_)+.3*(g.b-.4)+(big.r-.5)*.8-.3*(ridge-.5))*(1.-earth)*(1.-.85*fresh);
  // How much of the day comes in to here from each of its two mouths, and how much of it falls on this side of whatever stands out.
  float d0=exp(-max(L.z+.5,0.)/5.5), d1=exp(-max(${(LOGWAY.l + 0.5).toFixed(2)}-L.z,0.)/6.5);
  float from_=d0*(.26+1.7*max(-dot(m,AX),0.))+d1*(.26+1.7*max(dot(m,AX),0.));
  // (And what of the sky looks in through the hole lies round it, where the moss has come for it.)
  vec3 pool=vec3(${KNOT_LIES.map((v) => v.toFixed(2)).join()})-P;
  float warm=exp(-dot(pool,pool)/27.)*(.3+.7*max(dot(m,pool/max(length(pool),.1)),0.));
  vec4 r=vec4((shade*vec3(.56,.6,.48)+glow*vec3(.29,.23,.125))*from_+glow*vec3(.35,.275,.165)*warm*(.35+.65*smoothstep(-.05,.1,discNight.y))+(shade*vec3(.5,.56,.44)+glow*vec3(.13,.115,.06))*knot_*(.3+.5*max(-dot(m,vec3(L.x*${LOGWAY.dz.toFixed(3)},L.y,-L.x*${LOGWAY.dx.toFixed(3)})/max(r_,.1)),0.))+(shade+glow)*vec3(.0265,.0235,.0175),0.);
  // Where it is torn, or ends, one is out of it again: there it has the light of the whole sky.
  r=mix(r,roundHere,max(.85*fresh,1.-smoothstep(-.6,.4,min(L.z,${LOGWAY.l.toFixed(2)}-L.z))));
  vec3 lit=softlit(lin(c),m,way,sun,r,mix(.12,.2,fresh));
  if(damp>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big)),m,way,sun,r,1.),damp*.85);
  // It is damp: the round light at its end lies along the floor and the walls.
  lit+=(shade*.5+glow*.5)*(d0+d1)*.05*pow(1.-max(dot(m,-way),0.),4.)*(1.-damp)*(1.-fresh);
  return lit;
}
/** The end of a trunk: a ring for every summer, dark where it grew slowly; paler outside, red at the heart, cracks that run to it, and the marks of the saw. */
vec3 ringed(vec3 P, vec3 n, vec3 paint, vec3 way, float px){
  float R=paint.b*8.;
  vec2 p=(paint.rg*2.-1.)*R;
  float seed=fract(R*37.7)*9., a=atan(p.y,p.x), r=length(p), grain=blots(p*1.7+seed).g;
  // No trunk is round, and none grew the same every year.
  float q=r*(1.+.05*sin(a*2.+seed)+.03*sin(a*3.-seed*2.))+.05*(blots(p*.6+seed).r-.5)*r, k=q/max(R,.2);
  float many=R*8.5, at_=k*many+.8*sin(k*9.+seed), f=fract(at_), w=fwidth(at_);
  float late=smoothstep(.45,.93,f)*(1.-smoothstep(.95,1.,f)), show=1.-smoothstep(.25,.7,w);
  vec3 c=mix(vec3(.80,.60,.38),vec3(.66,.43,.25),1.-smoothstep(.42,.62,k));
  c=mix(c,vec3(.58,.36,.20),1.-smoothstep(0.,.12,k));
  c*=1.-.42*mix(.35,late,show);
  // It has stood in the rain: grey comes in from the edge.
  c=mix(c,vec3(.62,.57,.50)*(.8+.4*grain),smoothstep(.45,1.,k*.75+.5*(blots(p*.35+seed+4.).b-.3))*.5);
  // The saw went across it, a little askew each time.
  float cut=blots(vec2(dot(p,vec2(.9,.43))*1.9,dot(p,vec2(-.43,.9))*.05)+seed).r;
  c*=.9+.2*cut;
  float crack=1.;
  for(int i=0;i<3;i++){
    float b=seed*(1.3+float(i))+float(i)*2.1, d=abs(sin(a-b+.12*sin(q*3.+seed)))*r, along_=step(0.,cos(a-b));
    crack=min(crack,mix(1.,smoothstep(.0,.035+.05*k,d-.03*k),along_*smoothstep(.05,.2,k)*step(k,.55+.2*float(i))));
  }
  c*=mix(.18,1.,crack);
  c*=(1.-smoothstep(.985,1.03,k))*.35+.65;
  n=normalize(n+vec3(cut-.5,late*.4-.1,grain-.5)*.12*show);
  float sun=sunHere;
  vec4 r_=roundHere;
  return softlit(lin(c),n,way,sun,r_,.22)+glow*sun*.10*pow(max(dot(n,halfway(way)),0.),18.);
}
/** Wood along its grain: honey where it is new, silver where it has been out for years. \`p\`: metres along it and across. */
vec3 splits(vec3 P, vec3 n, vec2 p, vec3 paint, float own_, vec3 way, float px){
  vec2 q=vec2(p.y+own_*3.7,p.x*.5+own_*1.9);
  vec4 t=tiled(q*1.4,${TILE.grain}.,${METRES.grain.toFixed(1)});
  float fine=1.-smoothstep(.015,.1,px);
  // Now and then a knot, and the grain goes round it.
  vec3 c=paint*(.80+.42*t.b)*(.92+.16*t.a);
  c=mix(c,c*vec3(.62,.5,.42),smoothstep(.62,.9,1.-t.b)*.7*fine);
  c*=.88+.24*blots(P.xz/3.7+P.y*.2).g;
  n=carved(n,P,q,(t.rg*2.-1.)*vec2(.8,0.)*fine);
  float sun=sunHere;
  vec4 r=roundHere;
  return softlit(lin(c),n,way,sun,r,.12)+glow*sun*.16*pow(max(dot(n,halfway(way)),0.),20.);
}
/** Sawdust: crumbs, each with a bright side, and light goes a finger deep into the heap. */
vec3 sawdust(vec3 P, vec3 n, vec3 paint, vec3 way, float px){
  vec2 w=mat2(.79,.61,-.61,.79)*P.xz;
  vec3 a=blots(w*.53+P.y*.37), b=blots(P.zx*.19-P.y*.23), big=blots(w/6.3);
  float fine=1.-smoothstep(.01,.08,px);
  // Crumbs and curls in two sizes, never two alike and never in rows.
  float h=0., crumb=0.;
  for(int i=0;i<2;i++){
    vec2 g=(i==0?w*5.3:mat2(.36,.93,-.93,.36)*w*11.7)+vec2(P.y*2.1,-P.y*1.3)+(a.rb-.5)*2.6, cell=floor(g), f=fract(g)-.5;
    vec3 r_=fract(sin(vec3(dot(cell,vec2(12.9898,78.233)),dot(cell,vec2(39.346,11.135)),dot(cell,vec2(73.156,52.235))))*43758.5453);
    float turn=r_.x*6.28, thin=mix(.35,1.,r_.y);
    f+=(r_.yz-.5)*.55;
    f=vec2(cos(turn)*f.x+sin(turn)*f.y,(cos(turn)*f.y-sin(turn)*f.x)/thin);
    float here=step(.42,r_.z)*(1.-smoothstep(.16,.16+.24*r_.y,length(f)));
    if(here>crumb){ crumb=here; h=r_.x; }
  }
  vec3 c=paint*(.82+.26*big.g+.16*(b.g-.5));
  c=mix(c,mix(c*.74,c*1.24,h),crumb*fine*.7);
  n=normalize(n+fine*vec3((a.r-.5)*.6+(h-.5)*crumb,0.,(a.b-.5)*.6+(fract(h*13.)-.5)*crumb)*.9);
  float sun=sunHere;
  vec4 r=roundHere;
  return softlit(lin(c),n,way,sun,r,.55);
}
/** Needles on a heap, seen from three sides at once: where it is steep they hang down it. */
vec3 piled(vec3 P, vec3 n, vec3 paint, vec3 way, float px){
  float up_=smoothstep(.75,.95,n.y), fine=1.-smoothstep(.015,.12,px);
  vec4 a=tiled(P.xz*1.7,${TILE.needles}.,${METRES.needles.toFixed(1)}), b=tiled(vec2(P.x-P.z,P.y*1.3)*1.25+.2,${TILE.needles}.,${METRES.needles.toFixed(1)});
  vec4 t=a.b*up_+.1>b.b*(1.-up_)+.12*blots(P.xz/3.).g?a:b;
  vec3 c=mix(vec3(.33,.245,.18),vec3(.55,.37,.225),smoothstep(.1,.85,t.a+.35*(blots(P.xz/4.+P.y*.1).r-.5)));
  c=mix(c,vec3(.68,.55,.37),step(.8,t.a)*.8);
  c*=paint*2.7*mix(.9,mix(.2,1.2,smoothstep(.05,.8,t.b)),fine);
  n=normalize(n+fine*1.1*vec3(t.r*2.-1.,.25*(t.b-.5),t.g*2.-1.));
  float sun=sunHere;
  vec4 r=roundHere;
  return softlit(lin(c),n,way,sun,r,.3);
}
/** The air before what stands behind everything: up in the crowns half as much of it as before anything else, for a tree is darker than all of that and had been paler in the evening than the mountain behind it; and blue. What the sunrise puts into it had made every wood purple. */
vec3 woodfar(vec3 c, float far, vec3 way, float y){
  float lost=1.-exp(-max(far-glowFrom.w*.25,0.)/shadeTo.w*(1.6-.6*smoothstep(20.,120.,y)));
  vec3 air=alpSky(normalize(vec3(way.x,max(way.y,0.)*.35+.02,way.z)));
  // What hangs between the trunks is thin for whoever stands far off, or the crowns would be paler than the mountain behind them. At the foot of a trunk it is as thick as on the ground there: with less of it than that they had hung in the air.
  float clear_=smoothstep(130.,280.,far)*smoothstep(88.,135.,y);
  return mix(mix(c,woodmist(c,far,way,y),1.-.8*clear_),mix(air,bright(air)*vec3(.72,1.,1.3),.65),clamp(lost*(1.-.45*clear_),0.,.95));
}
/**
 * The rim of a bough from afar, where it frays into tufts that lean towards its tip: \`u\` is how far out from its stem one is, \`v\` how far out from the trunk, \`along\` the same in metres. How much of a pixel it fills, soft as the picture is fine; how much light gets to it, for it is
 * dark between two tufts and under the bough above; and whether it is a cone that hangs there. A tuft is two and a half metres, and whatever is finer goes before it is as fine as a pixel. \`needles\`: how far those stand out here, about 0, for whoever is near enough to see them.
 */
vec3 frayed(float u, float v, float along, float px, float own, float needles){
  // (At no even spaces: that had been a comb.)
  float s=(along+.8*sin(along*.71+own*33.)+.2*sin(along*1.9+own*17.))/2.5-u*1.5+own*7., f=fract(s), h=fract(sin(floor(s)*12.9898+own*78.2)*43758.5453), calm=smoothstep(.45,1.2,px), fine=1.-smoothstep(.09,.24,px);
  float tuft=mix(1.-pow(abs(2.*f-1.),1.7),.6,calm), twig=abs(2.*fract(s*3.4+u*1.3+.35*sin(s*5.1+own*40.))-1.)*(.45+.55*h);
  // No two boughs have the same outline, and none an even one: here it is broad, and there something has broken off.
  float ends=(.56+.44*tuft*mix(.45,1.,h))*(.8+.2*sin(along*.83+own*51.)*sin(along*.31+own*29.))-.13*twig*fine+.42*needles, out_=u/max(ends,.05);
  float open_=clamp(.25+.5*v+.35*out_,0.,1.)*mix(.45,1.,tuft*(1.-.18*twig*fine))*(1.+1.3*needles);
  return vec3(clamp((ends-u)/max(fwidth(u),.004)+.5,0.,1.),open_,smoothstep(.62,.7,h)*smoothstep(.45,.7,out_)*(1.-calm));
}
/** The same for the dark middle of a crown: it hangs in layers of tufts, each in the shade of the one above. Whoever looks at a spruce from the height of a roof sees more of that than of boughs. \`u\` goes round it, \`v\` up. */
float layered(float u, float v, float own){
  float h=v*26.+.5*sin(u*9.4248+own*9.)+.3*sin(u*21.9911+own*31.), k=floor(h), under=h-k, f=fract((u*.5+.5)*(floor(34.*(1.-k/26.))+5.)+k*.37+own*3.);
  return .6*(1.-smoothstep(.05,.8,under))*(1.-.75*pow(abs(2.*f-1.),1.7));
}
/** A crown from afar, without one look at a picture: one thing with a side in the light and one in the shade. \`open_\`: how much of either gets to this point; the farther off it stands the less one sees of that. */
vec3 crowned(vec3 c, vec3 n, vec3 P, vec3 way, float far, float px, float open_){
  // Whoever looks up at it sees more of what hangs than of what lies.
  n.y-=max(way.y,0.)*.7;
  n=normalize(n);
  open_=mix(open_,.42,.55*smoothstep(.12,.6,px));
  return woodfar(lin(c)*(glow*smoothstep(-.25,.9,dot(n,key))*open_*2.1+dome(n)*vec3(1.04,1.,.78)*mix(.5,1.25,open_)),far,way,P.y);
}
/** A drop of resin: the sun is in it. */
vec3 amber(vec3 P, vec3 n, vec3 paint, vec3 way){
  float e=1.-max(dot(n,-way),0.), sun=sunHere;
  vec4 r=roundHere;
  vec3 c=lin(paint), in_=refract(way,n,.66);
  float through=pow(max(dot(in_,key),0.),2.), low_=max(dot(n,-key),0.);
  vec3 deep=c*mix(vec3(1.),c,.35);
  vec3 lit=deep*(glow*sun*(.3+1.5*through+1.3*low_)+shade*r.a+r.rgb*1.5);
  return lit+mirrored(reflect(way,n),r,.03)*(.05+.7*e*e*e*e*e)+glow*sun*3.5*pow(max(dot(n,halfway(way)),0.),180.);
}
`
/** In draw/surface.ts: one of the wood's own stuffs, lit, but for the lamps, his shadow and the air (kin.ts). Out come what paint the lamps fall on, which way it looks, and how much of it stands behind everything (`behind`). */
export const WOODSTUFF = `
vec3 wooden(inout vec3 c, inout vec3 n_, vec3 way, float far, out float back){
  vec3 n=N/max(length(N),1e-5), lit;
  float px=sizes.z*far;
  vec2 on_=vec2(C.r*${ROUND.toFixed(1)},C.g*${LONG.toFixed(2)});
  back=S==${ALP.spruce}.?behind(P):0.;
  if(S==${ALP.spruce}.){ lit=back<1.?sprucebark(P,n,on_,C.b,way,far,px):vec3(0.); if(back>0.) lit=mix(lit,barkfar(P,n,on_,px),back); }
  else if(S==${ALP.fungus}.) lit=flesh(P,n,C,way,px);
  else if(S==${ALP.gill}.) lit=gilled(P,n,C,way);
#ifndef LIVE
  // (None of these is drawn anew in every picture: that are a larch that falls, its chips and its needles, and mushrooms.)
  else if(S==${ALP.rot}.) lit=rotten(P,n,C,way,px);
  else if(S==${ALP.sawn}.) lit=ringed(P,n,C,way,px);
#endif
  else if(S==${ALP.split}.) lit=splits(P,n,on.z>.01?on.xy:flatten(Q,M),C,own,way,px);
  else if(S==${ALP.resin}.) lit=amber(P,n,C,way); // (and what of the honey hangs on his wheel)
#ifndef LIVE
  else if(S==${ALP.dust}.) lit=sawdust(P,n,C,way,px);
  else if(S==${ALP.duff}.) lit=piled(P,n,C,way,px);
#endif
  else {
    if(dot(n,way)>0.) n=-n;
    lit=softlit(lin(C),n,way,sunHere,roundHere,.9);
  }
  // (Bark, a fungus and rot bring their own light along: by the moon nobody sees what is brown in it, either.)
  bool amber_=S==${ALP.resin}.;
  lit=mix(lit,bright(lit)*(amber_?vec3(1.05,.85,.6):vec3(.82,.97,1.2)),.85*moonlight);
  c=amber_?lin(C):vec3(.12,.1,.07);
  n_=N;
  return lit;
}
`
