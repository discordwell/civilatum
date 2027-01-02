// How a point of whatever stands or moves on the alp comes to its colour, written down by itself. What the island's way through (../surface.ts) can do beside that (cardboard and studs, chalk, panes, screens, plans, the storm)
// nobody asks for up here, and every visitor's machine had been a second at it (2027-01-01). Three ways, each a page:
//
//   KIN    wood, stone, earth or a leaf: one knows beforehand that it is one of the alp's own stuffs, whole, and standing still (families.ts).
//   KITH   the rest: every stuff there is but what is of the wood, for what goes from before him, for crowds, for what has holes or is glass; and, as LIVE, whatever is drawn anew in every picture, where also the wood has some.
//   HIS    what he has with him and no bones in it: a tear, whiskers, crumbs.
//
// The same numbers come out of KIN and KITH; whoever changes how the light falls on such a thing in one of them does it in the other too.
import { ALP } from '../../alp/stuff'
import { STUFF } from '../../types'
import { HATCH } from '../marks'
import { IS } from '../said'
import { FLOOR, THINS } from '../strip'
import { EARTH_SHADE } from './floor'
import { cellarAt } from './look'
import { REDWAX } from './wax'

/** Stones stand on earth and roots lie in it, and when the sun has gone they are lit as that is: beside a brown way they had been lumps of tar and cables of rubber (three art directors, 2027-01-02). By day, and by the moon, they are as they were. But earth that somebody has dug up is earth all day long: the far side of a mole's hill had been a stain of tar on the path (another, 2027-01-02). */
const EVENING = `
${EARTH_SHADE}
/**
 * Old wood where no sun gets to. It is silver, and under a blue sky silver in the shade was ink: a post before the lens or the wall of the hut had been a quarter of the picture at 25 of 255 (two art directors, 2027-01-02). In the open half of what there is down there
 * has come off grass and earth, in the colour of the hour; an eye gets used to it, so it does not go below what shows its grain, by night either; and it comes from the side of the sun, so a fibre, a nail and the edge of a board have a light side there too.
 * \`r\`: what stands round it; \`open_\`: how open this point of its relief is: in the cracks it stays dark. \`sun\`: how much of the sun it has; in that it stays as it was; \`high_\`: metres over what lies beside it, for towards its foot every wall is darker. \`much\`: 1 for beams and bark, which are dark themselves; less for boards, of which there is a whole wall at once; and what stone has of it, so that the foot of a house is no navy blue under brown boards.
 */
vec3 woodLight(vec3 even, vec3 n, vec4 r, float open_, float sun, float much, float high_){
  vec3 sky=dome(n)*r.a+r.rgb, was=sky*open_;
  sun*=smoothstep(-.1,.3,dot(n,key));
  if(sun>=1.) return was;
  float day=1.-moonlight, b=max(bright(sky),1e-4), down=.5-.5*even.y;
  // (What looks up sees the sky, and his shadow on a deck stays blue: as warm as a wall it had been gone.)
  sky=mix(sky,b*mix(vec3(1.),glow/max(bright(glow),1e-4)*vec3(1.08,1.,.74),.9),min(.18+.98*down,.8)*day*much);
  // (What is darker than its surroundings stays so: it is lifted most where there was least, and never to one tone.)
  float least=mix((.21*bright(shade)+.44*bright(glow))*(1.-.35*smoothstep(.02,.1,discNight.w)),.17,moonlight)*much, k=b/least;
  // Stone in an ordinary shade stays as it was.
  if(much<.7) sun=max(sun,smoothstep(.5,1.1,k));
  sky*=max(1.,mix(.94,1.,smoothstep(0.,1.,k))*mix(.88,1.,smoothstep(0.,5.,high_))/max(k,1e-3));
  return mix(sky*mix(1.,open_,.7)*(1.+1.3*clamp(dot(n-even,normalize(vec3(key.x,.3,key.z))),-.45,.6)),was,sun);
}
/** What stands round a point (\`r\`), as \`painted\` wants it, for what is not lit there as everything else is: old wood in the shade, and in the evening stone. */
vec4 shaded_(int k, vec3 even, vec3 n, vec4 r, float open_, float sun, float high_){
  bool stone_=MAY_STONE&&(k==${ALP.rock}||k==${ALP.cobble}||k==${ALP.wall}||k==${ALP.flag});
  float has_=MAY_TIMBER&&k>=${ALP.beam}&&k<=${ALP.bark}?k==${ALP.board}?.86:1.:stone_?.62:0., much=stone_||(MAY_TIMBER&&k==${ALP.bark})?smoothstep(.02,.1,discNight.w)*(1.-moonlight):MAY_EARTH&&k==${ALP.soil}?.85*(1.-moonlight):0.;
  vec4 own_=r;
  if(has_>0.) r=mix(r,vec4(woodLight(even,n,r/max(open_,.05),open_,sun,has_,high_),0.),1.-${cellarAt('P')});
  // (Dug earth is dark itself: an eye looks longer into that.)
  return much<=0.?r:vec4(mix(dome(n)*r.a+r.rgb,earthLight(even,n,own_,.7,MAY_EARTH&&k==${ALP.soil}?1.7:.8),much),0.);
}
`

export const KIN = `
${REDWAX}
${EVENING}
void kin(vec3 by_){
  int k=int(S+.5);
  vec3 n=by_, c=C, way=P-eye, gleam=vec3(1.);
  float far=length(way), openA=1., beamA=1.;
  vec4 how;
  way/=max(far,.001);
  // A petal and a leaf have a back.
  if(MAY_LEAFY&&dot(n,way)>0.&&(k==${ALP.petal}||k==${ALP.leaf})) n=-n;
  alpineLook(k,Q,M,on,own,P,way,far,n,c,how,openA,beamA,gleam);
  // Rain makes everything that lies open shine.
  if(WET>0.) { how.x=max(how.x,1.1*WET*smoothstep(.3,.9,n.y)); how.y=mix(how.y,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
  c=lin(c);
  // No paint is quite black, and none quite pure.
  c=yields(mix(c,vec3(bright(c)),.05)+.008,P);
  float sun=sunHere*beamA;
  vec4 r=roundHere;
  // What its neighbours throw at it has some of their colour, and not all.
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
  r*=openA;
  float e=clamp(dot(n,-way),0.,1.), l=dot(n,key);
  vec3 lit=painted(c,n,sun,shaded_(k,by_,n,r,openA,sun,footUp_),how.w)+lamplight(c,P,n)+lamped(c,P,n);
  if(lamps_>0.&&how.x>0.) lit+=lampshine(n,way,max(how.y*.5,8.))*gleam*how.x*.3;
#if OF==2
  if(k==A_LIME) lit+=c*spills_(P,n)*openA;
#endif
  c=moonseen(c,MOON_TAKES);
  // Light that comes through.
  if(how.w>.4){
    vec3 through=MAY_LEAFY&&k==${ALP.leaf}?mix(c,vec3(1.5,1.4,.24)*bright(c),.6)*2.1:MAY_LEAFY&&k==${ALP.petal}?c*1.25:c*.6;
    lit+=through*glow*(how.w-.3)*1.5*(.35+.65*sun)*max(-l*.7+.3,0.)*(.4+.6*pow(max(dot(way,key),0.),3.));
  }
  // (Of what is in red wax, and not of the paper on it.)
  if(MAY_STONE&&k==${ALP.wax}) lit=mix(lit,redwax(lit.r,.07*(.3+.7*r.a)/film.x),smoothstep(.55,.8,1.-max(c.g,c.b)/max(c.r,1e-4))*(1.-.7*sun*smoothstep(-.1,.45,l)));
  // The nap at the edge of things holds the light: of the sun when it stands behind them, else of the sky.
  float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
  lit+=(c*.7+.05)*edge*how.z*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
  if(how.x>0.){
    float shine=pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25), fresnel=.04+.96*pow(1.-e,5.);
    lit+=glow*gleam*shine*how.x*sun*.3+mirrored(reflect(way,n),r,.5/how.y*10.)*gleam*how.x*fresnel*.8;
  }
  lit=beamed(lit*besideHisFeet(P,sun),c,P,n)*underHim(P);
  color=vec4(packed(hazy(lit,W<0.?far:mix(far,W,.8),way,P.y)),SOLID);
}
`

/** What of the island's stuffs each of them knows: KITH for what stands still, for what moves, and HIS. Any other is painted like something matt (alp/stuffs.check.ts says who brings one). */
export const KNOWS = {
  rest: [STUFF.matt, STUFF.gloss, STUFF.flat, STUFF.water, STUFF.cloth, STUFF.glow, STUFF.window],
  live: [STUFF.matt, STUFF.gloss, STUFF.flat, STUFF.water, STUFF.cloth, STUFF.glow],
  his: [STUFF.matt, STUFF.gloss, STUFF.flat, STUFF.cheese, STUFF.cloth, STUFF.glow],
  /** And of the alp's own what is never drawn anew in every picture, and not known there: what has grown in the garden, and most of the wood. */
  neverLive: [ALP.grown, ALP.rot, ALP.sawn, ALP.dust, ALP.resin, ALP.duff],
} as const
/** A question for a stuff by its number. */
const is = (...of: number[]): string => of.map((n) => `k==${n}`).join('||')

export const KITH = `
${EVENING}
void kith(vec3 by_){
  int k=int(S+.5);
  vec3 n=by_, c=C, way=P-eye, lit, gleam=vec3(1.);
  float far=length(way), sun=sunHere, cover=1., openA=1., beamA=1., high_=9.;
  way/=max(far,.001);
  // What has grown in the garden and what is of the wood bring their own light along. (Nothing that has grown is drawn anew in every picture, and what is of the wood only there.)
#ifdef LIVE
  bool own_=k>=${ALP.spruce}&&k<=${ALP.duff};
  float far_=0.;
  if(own_) lit=wooden(c,n,way,far,far_)*underHim(P)+lamplight(c,P,n);
#else
  bool own_=OF==0&&${is(ALP.grown)};
  if(own_){
#if !OF
    lit=grown(c,n,sun); lit=(lit*besideHisFeet(P,sun)+lamplight(c,P,n))*underHim(P);
#endif
  }
#endif
  else{
    // Of the island's stuffs, and how each of them takes the light; the alp's say it themselves (look.ts).
    bool isle=k<50, glossy=${is(STUFF.gloss, STUFF.window)}, woven=${is(STUFF.cloth)}, water=${is(STUFF.water)}, plain=${is(STUFF.flat)}, glows=${is(STUFF.glow, ALP.glow)}, metal=${is(ALP.brass, ALP.iron, ALP.tin)}, snow=${is(ALP.snow)};
    // A petal and a leaf have a back, and a cloth too.
    if(dot(n,way)>0.&&(woven||${is(ALP.petal, ALP.leaf, ALP.ice)})) n=-n;
#ifdef LIVE
    // The paper on which somebody says or wants something.
    bool said=plain&&${IS.paper};
    if(said) c.b=-C.b;
#endif
    vec2 q=flatten(Q,M);
    vec4 how=FEEL[glossy?${STUFF.gloss}:isle?k:${STUFF.matt}];
#ifdef LIVE
    if(!isle) alpineLive(k,c,how,gleam);
    if(woven&&C.r>.85&&C.b<.28&&abs(M.y)>.5) how=vec4(.34,32.,.1,.1);
    matter(woven?CLOTH:FLAT,q,vec4(0.),0.,P,far,n,c,how);
#else
    // No big face is one colour: whoever painted it mixed anew now and then, and one sees the brush close by.
    if(water||${is(ALP.glass)}){
      vec3 a=blots(q/23.+S*.13), b=blots(q.yx/2.7), brush=texture(marks,vec3((q+q.yx*vec2(.31,-.31))/3.7,${HATCH}.)).rgb;
      float much=water?.3:.45, close_=1.-smoothstep(12.,46.,far);
      c*=1.+much*(.16*(a.r-.5)+.09*(a.g-.5)+.05*(b.g-.5)*close_-.018*(brush.r-.35)*close_);
      c*=mix(vec3(1.),mix(vec3(.95,.99,1.05),vec3(1.05,1.01,.93),smoothstep(.25,.75,a.g)),much);
      how.x*=.7+.6*b.b;
    }
    matter(glossy?GLOSS:isle?S:FLAT,q,isle?on:vec4(0.),own,P,far,n,c,how);
    if(!isle&&!snow&&!glows&&!(${is(ALP.ice)})) { alpineLook(k,Q,M,on,own,P,way,far,n,c,how,openA,beamA,gleam); high_=footUp_; }
#endif
    float deep=clamp((C.b-C.r)*2.4,0.,1.);
#ifndef LIVE
    if(snow) firn(Q,M,P,way,far,deep,n,c,how);
#endif
    // Rain makes everything that lies open shine.
    if(WET>0.) { how.x=max(how.x,1.1*WET*smoothstep(.3,.9,n.y)); how.y=mix(how.y,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
    if(water){
      // A film of it, a trough: it has ripples, and the sky in them.
      vec3 u=blots(P.xz/2.3+time*vec2(.03,.018)), v=blots(P.zx/1.1-time*vec2(.05,.03));
      if(n.y>.7&&C.r>C.b){
        // What runs over wood, a finger deep: one sees the wood, wet and dark, and the sky lies on it only in the long wrinkles in which it runs. (As one even sheet of sky it was a strip of blue paint: an art director, 2027-01-02.)
        // (Along the one there is: the gutter over the round, alp/places/alp/underfoot.ts.)
        const vec2 along_=vec2(.495,-.869);
        vec2 run_=vec2(dot(P.xz,along_),dot(P.xz,vec2(.869,.495)));
        float w_=blots(run_*vec2(.16,1.3)-vec2(time*.5,0.)).r, x_=blots(run_.yx*vec2(.9,.3)+vec2(.3,-time*.34)).g;
        n=normalize(n+vec3(w_-.5,0.,x_-.5)*.5);
        c*=.62+.4*w_;
        how=vec4(4.*smoothstep(.52,.69,w_*.62+x_*.42),90.,0.,0.);
      }else if(n.y>.7){
        // What stands in a pan hardly moves: one looks into the dark of it, and at its far side into the sky. (With the ripples of a brook it was blue noise: an art director, 2027-01-02.)
        n=normalize(n+vec3(u.b+v.g-1.,0.,u.g+v.b-1.)*.016);
        c*=.34;
      }else c=mix(c,vec3(.9,1,1),smoothstep(1.3,1.7,sin(P.x*7.+P.z*12.+P.y+time*4.)*.3+sin(P.z*9.-P.x*5.+P.y*2.+time*8.)*.45+sin(P.x*4.+P.z*4.+P.y*1.5+time*6.))*.95);
    }
    c=lin(c);
    // No paint is quite black, and none quite pure.
    c=glossy?c+.003:mix(c,vec3(bright(c)),.05)+.008;
    if(!plain) c=yields(c,P);
    sun*=beamA;
    vec4 r=roundHere;
    // What its neighbours throw at it has some of their colour, and not all; less of it where that is only guessed.
    r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
    r*=openA;
    float e=clamp(dot(n,-way),0.,1.), l=dot(n,key);
    lit=painted(c,n,sun,shaded_(k,by_,n,r,openA,sun,high_),how.w)+lamplight(c,P,n);
    if(lamps_>0.&&how.x>0.) lit+=lampshine(n,way,max(how.y*.5,8.))*gleam*how.x*(metal?.55:.3);
    if(k==A_LIME) lit+=c*spills_(P,n)*openA;
    if(!glows&&!plain) c=moonseen(c,MOON_TAKES);
    // Light that comes through.
    if(how.w>.4){
      vec3 through=${is(ALP.leaf)}?mix(c,vec3(1.5,1.4,.24)*bright(c),.6)*2.1:${is(ALP.petal)}?c*1.25:isle?c*c:c*.6;
      lit+=through*glow*(how.w-.3)*1.5*(.35+.65*sun)*max(-l*.7+.3,0.)*(.4+.6*pow(max(dot(way,key),0.),3.));
    }
    // The nap at the edge of things holds the light: of the sun when it stands behind them, else of the sky.
    float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
    lit+=(c*.7+.05)*edge*how.z*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
    // What of the sky lies in it.
    vec3 up_=reflect(way,n), sky_=airAt(vec3(up_.x,max(up_.y,0.),up_.z));
    // Brass that mirrors a blue sky is green and grey, and a bell by day had been one of glass (a stranger, 2027-01-02): of the sky it keeps how bright it is, and little of the blue.
    if(${is(ALP.brass)}) sky_=mix(vec3(bright(sky_))*vec3(1.1,1.,.82),sky_,.2);
    // In the cellar the morning stands in it, as narrow as the gap of the door: that is what makes it metal.
    if(metal){ float gap_=out_(P,up_); r=mix(r,vec4(glow*.3+shade*.3,1.),gap_); }
    if(how.x>0.){
      float shine=pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25), fresnel=.04+.96*pow(1.-e,5.);
      // The colour of the resin shows straight through. Only a grazing view picks up the sky.
      if(glossy) fresnel=.24*pow(max(1.-e,0.),7.);
      lit+=glow*gleam*shine*how.x*sun*(metal?.55:.3);
      lit+=mirrors(up_.y,sky_,r,.5/how.y*10.)*gleam*how.x*(metal?.45:fresnel*.8);
    }
#ifndef LIVE
    if(snow) lit=firnLit(lit,c,n,P,way,far,sun,r,deep,sky_);
#endif
#if !OF
    if(${is(ALP.ice)}){
      // Of a brown path it shows how bright that is, and not how brown; and it hangs before the open sky, however little of that falls on it.
      r=mix(r,vec4(bright(r.rgb)*vec3(.7,.98,1.24),max(r.a,.75)),.85*alpBack.x);
      float body; lit=iceLit(c,n,P,way,sun,r,mirrors(up_.y,sky_,r,.05),body);
      if(film.y>.5) cover=again.z>.5?max(body,.1):max(floor(body*4.+grainy()*.9),1.)*.25;
    }
#endif
    // All of it, or what is smooth would shine under him too.
    lit=beamed(lit*besideHisFeet(P,sun),c,P,n)*underHim(P);
#ifdef LIVE
    // Paper stands in the light as everything does; but whoever says something in the shade or at night is to be read there too.
    if(said) lit=mix(lit,byTheLight(c),.58); else
#endif
    if(plain) lit=c/film.x;
    // No lamp outshines him while he is under it.
    if(glows) lit=yields(c,P)/film.x*1.9*mix(.62,1.,smoothstep(6.,10.,length(P-foot.xyz)));
    if(${is(STUFF.window)}){
      // One after the other they go on, and here and there nobody is at home.
      float who=fract(sin(dot(floor(P*.31),vec3(12.9898,78.233,37.719)))*43758.5453);
      // (A lamp stands somewhere behind it: here it is lighter and there less, or it is a yellow board.)
      lit=mix(lit,vec3(1.9,1.02,.36)/film.x*(.3+1.1*smoothstep(.25,.75,blots(q/5.5).r)),smoothstep(who*.05+.02,who*.05+.06,discNight.w)*step(who,.84));
      // At night somebody is at home: a lamp stands on the table behind the curtains, to the left and low, and they hang in folds to both sides of it. (In the gable one window is shut, and there is one to the east: alp/places/hut/walls.ts.)
      if(moonlight>0.){
      vec2 w=vec2(abs(M.x)>.5?(P.z-14.)/8.:(P.x-24.1)/9.6,abs(M.x)>.5?(P.y-54.)/9.:(P.y-59.4)/11.);
      float fold_=.5+.5*cos(w.x*74.+2.2*sin(w.x*19.)), hangs_=smoothstep(.2,.27,abs(w.x-.5)+.035*sin(w.y*7.)*(1.-w.y));
      vec2 at=(w-vec2(.43,.3))*vec2(1.,1.15);
      float lamp=.2+1.25*exp(-dot(at,at)*7.);
      vec3 in_=vec3(2.3,1.12,.34)*lamp*mix(1.,.34+.34*fold_,hangs_)*(.9+.2*blots(q/3.).r);
      lit=mix(lit,in_/film.x,moonlight);
      }
    }
  }
#if defined(COPY) && !OF
  // What goes from before him does so in four steps, for each pixel has four samples, and never between two of them: that would be dots.
  float gone=own_||${is(STUFF.cloth)}?max(gone_,atLens(P)):gone_;
  if(gone>0.){
    if(film.y<.5){ if(gone>.5) discard; }
    else { cover=min(cover,fourth(1.-gone)); if(cover<=0.) discard; }
  }
#endif
#if defined(LIVE) && !defined(HERO)
  // The bell of the ox from within, when he falls off his neck (toys.ts).
  cover*=smoothstep(.9,2.6,far);
#endif
  // What is far away on purpose is a pale picture of itself.
  vec3 air=hazy(lit,own_||W<0.?far:mix(far,W,.8),way,P.y);
#ifdef LIVE
  if(far_>0.) air=mix(air,woodfar(lit,far,way,P.y),far_);
#endif
#if OF
  color=vec4(packed(${is(STUFF.glow, ALP.glow)}?mix(lit,air,.25):air),cover);
#else
  color=vec4(packed(${is(STUFF.glow, ALP.glow)}?mix(lit,air,.25):air),paned(cover));
#endif
}
`

export const HIS = `
void his(vec3 by_){
  int k=int(S+.5);
  // A crumb of his cheese between his paws is of one colour: no hole of a wheel lies there.
  vec3 n=by_, c=${is(STUFF.cheese)}?vec3(1.,.6672,.0955):C, way=P-eye;
  float far=length(way), sun=sunHere;
  way/=max(far,.001);
  if(dot(n,way)>0.&&(${is(STUFF.cloth, ALP.petal, ALP.leaf)})) n=-n;
  bool plain=${is(STUFF.flat)}, said=plain&&${IS.paper}, glows=${is(STUFF.glow, ALP.glow)};
  if(said) c.b=-C.b;
  vec4 how=FEEL[k<50?k:${is(ALP.brass, ALP.iron, ALP.tin)}?${STUFF.metal}:${is(ALP.glass)}?${STUFF.glass}:${STUFF.matt}];
  if(WET>0.) { how.x=max(how.x,1.1*WET*smoothstep(.3,.9,n.y)); how.y=mix(how.y,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
  c=lin(c);
  c=mix(c,vec3(bright(c)),.05)+.008;
  vec4 r=roundHere;
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
  // Whatever colour the roof over him has, he keeps his own.
  r.rgb=mix(r.rgb,vec3(bright(r.rgb)),.45)*.75;
  vec3 toEye=-way, to=sunward(n,toEye);
  float e=clamp(dot(n,toEye),0.,1.), l=dot(n,key);
  vec2 lies=inwards(e);
  // Wherever he goes somebody holds a soft lamp for him, a little above the eye: in the shade one still sees his face.
  vec3 lit=painted(c,n,sun,r,how.w)*1.1+c*(glow*.42+shade*.65)*(1.-alpOwn[0].w)*(1.-.8*sun*smoothstep(-.05,.4,l))*(.35+.65*max(dot(n,normalize(toEye+vec3(0.,.55,0.))),0.))+lamplight(c,P,n);
  // (From the last of the sun on it is the light that is meant for him, own.ts.)
  if(alpOwn[0].w>0.) lit+=c*ownLight(n)*.8*alpOwn[0].w;
  if(how.w>.4) lit+=c*c*glow*(how.w-.3)*1.5*(.35+.65*sun)*max(-l*.7+.3,0.)*(.4+.6*pow(max(dot(way,key),0.),3.));
  float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
  lit+=(c*.7+.05)*edge*how.z*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
  if(how.x>0.){
    float shine=pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25), fresnel=.04+.96*pow(1.-e,5.);
    lit+=glow*shine*how.x*sun*.3+mirrored(reflect(way,n),r,.5/how.y*10.)*how.x*fresnel*.8;
  }
  // The sky at his edges; and the side he turns from the sun, and the edge of light he has from it (shade.ts).
  lit+=(c*1.1+vec3(.05,.03,.012))*pow(1.-e,2.6)*(glow*(.18+.75*max(dot(way,key),0.)*(1.-worn_()))+shade*.6)*(.55+.45*n.y)*.7;
  if(!plain&&!glows) lit=turnedAway(lit,n,to,r,.8)+edgeOfLight(lies,to,sun,7.)+skyOver(e,lies,to,sun);
  if(said) lit=mix(lit,byTheLight(c),.58);
  else if(plain||glows) lit=c/film.x*(glows?1.9:1.);
  // What of him is in the water looks like it, with a white line round him where it begins.
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1), dived=smoothstep(0.,.12,under);
  lit=mix(lit,mix(vec3(.06,.45,.5),top,.35)*(shade+glow*.3),dived*.62);
  lit=mix(lit,(glow+shade)*.9,(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  // The picture knows where he is by its fourth number: nothing here, and 1 everywhere else. (Nobody sees him through a thing up here, it goes: strip.ts.)
  color=vec4(packed(lit),0.);
}
`

/** And where each of them begins. What stands still and is of no family has to give way before him, too (../strip.ts, ../rims.ts); and so has what is of the wood, in a program of its own for that (WAY, ../kit.ts). */
export const ALPS_OWN = `
#if (!OF || defined(WAY)) && !defined(LIVE) && !defined(HERO)
${THINS}
void looks();
void main(){
  if(glass>2.5){
    float far=1./gl_FragCoord.w;
    bool floor_=over_(far)<${FLOOR};
    if(gone_>.98||(glass>3.5?!floor_:floor_||thins(far,0.)<.004)) discard;
  }
  looks();
  if(glass>2.5&&glass<3.5) color.a=there_;
}
void looks(){
#else
void main(){
#endif
  // Asked where the thing itself is, and not where each of its fibres looks: those lay in shadows of their own, as dark flecks. What is thin, a leaf or a petal, has its other side not in its own shadow; and a hat lets the
  // sun that falls on it through to what hangs under it.
  vec3 by_=N/max(length(N),.00001);
  flamesAt(P);
  bool thin_=MAY_GROWN&&S==${ALP.grown}.||MAY_LEAFY&&(S==${ALP.leaf}.||S==${ALP.petal}.);
  bool under_=MAY_WOODS&&S==${ALP.gill}.;
  sunHere=sunbeam(under_?P+vec3(key.x,max(key.y,.3),key.z)*2.6:thin_?P+key*.12:P,under_?vec3(0.,1.,0.):thin_&&dot(by_,key)<0.?-by_:by_);
  // (Some shapes look away from whoever stands before them, as the vault of the cellar does. What comes back is asked on the side one sees.)
  roundHere=about(P,dot(by_,P-eye)>.05*length(P-eye)?-by_:by_);
#ifdef HERO
  his(by_);
#elif ANY_OTHER
  kith(by_);
#elif OF<5
  kin(by_);
#else
  vec3 c=C, n=by_, way=P-eye;
  float far=length(way), sun=sunHere;
  way/=max(far,.001);
#if OF==5
  vec3 lit=grown(c,n,sun);
  lit=hazy((lit*besideHisFeet(P,sun)+lamplight(c,P,n))*underHim(P),far,way,P.y);
#else
  float back_;
  vec3 lit=wooden(c,n,way,far,back_);
  lit=lit*underHim(P)+lamplight(c,P,n);
  lit=back_<1.?mix(hazy(lit,far,way,P.y),woodfar(lit,far,way,P.y),back_):woodfar(lit,far,way,P.y);
#endif
  color=vec4(packed(lit),SOLID);
#endif
}
`
