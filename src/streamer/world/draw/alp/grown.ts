// How whatever has grown looks from as near as a mouse is (alp/grown.ts): the net of its veins with the skin pressed up between them, the drops on it, and the light that comes through it. A branch of the program for everything that stands still (surface.ts), with which it
// shares sun, shade and air. Metres are true: `size` is how large one of its kind is.
import { KINDS, type Kind } from '../../alp/grown'
import { BLOTS } from '../marks'

/** Before `main` of a vertex: how it goes to and fro where it may sway a metre, and gives way to him as he passes. */
export const SWAYED = `
vec3 swayed(vec3 p){
  float t=time, a=p.x*.31+p.z*.17, b=p.z*.29-p.x*.13;
  vec3 w=vec3(sin(t*1.13+a)+.5*sin(t*2.71+b*2.3+p.y*.4),.5*sin(t*1.71+a*1.7),sin(t*.93+b)+.5*sin(t*2.33+a*2.1+p.y*.5))*.5*keyWind.w;
  vec3 d=p-foot.xyz-vec3(0.,1.7,0.);
  float far=length(d);
  return w+d/max(far,.3)*1.5*max(1.-far/4.2,0.)*(1.-.5*max(1.-far/2.,0.));
}`

const names = Object.keys(KINDS) as Kind[]
/** What each lets through, how waxy it is, how much of it is wet, and how rough it is seen from the side (hairs). */
const HOW: Readonly<Record<Kind, readonly [thin: number, wax: number, wet: number, hairy: number]>> = {
  lettuce: [1, 0.3, 0.5, 0], cabbage: [0.4, 0.22, 0.42, 0], pumpkin: [0.85, 0.06, 0.14, 0.9], bean: [0.95, 0.1, 0.16, 0.2], jagged: [0.75, 0.16, 0.16, 0.5], broad: [0.8, 0.06, 0.12, 0.8], feather: [0.9, 0.1, 0.2, 0.2], blade: [0.8, 0.14, 0.14, 0.1],
  petal: [0.95, 0.1, 0.1, 0], blossom: [0.9, 0.14, 0.05, 0.1], trumpet: [0.95, 0.12, 0.2, 0.3],
  stalk: [0.3, 0.1, 0.12, 1], berry: [0.35, 1, 0.34, 0], gourd: [0.06, 0.5, 0.2, 0], root: [0.12, 0.3, 0.2, 0], heart: [0, 0.03, 0, 0.3], pod: [0.6, 0.2, 0.12, 0.5], drop: [1, 1, 0, 0], husk: [0.5, 0.5, 0.05, 0.1], earth: [0, 0.03, 0, 0],
  felt: [0.12, 0.02, 0, 1], sacking: [0.25, 0.03, 0, 0.7], plume: [0.1, 0.42, 0, 0.35], tin: [0, 1, 0.3, 0], vane: [0.8, 0.05, 0, 0.5], bur: [0.85, 0.08, 0.06, 0.5],
}
const table = (of: (k: Kind) => readonly number[], wide: number): string => `vec${wide}[${names.length}](${names.map((k) => `vec${wide}(${of(k).map((v) => v.toFixed(3)).join()})`).join()})`

export const GROWN = `
${names.map((k, i) => `const int ${k.toUpperCase()}_=${i};`).join('\n')}
const vec4 GROWS[${names.length}]=${table((k) => HOW[k], 4)};
const vec2 LARGE[${names.length}]=${table((k) => [KINDS[k][0] / 2, KINDS[k][1]], 2)};
vec4 rolled(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
vec3 blotted(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
/** Where a net runs: its threads are the heights at which soft hills are half as high as they can be. */
float thread(float hill, float wide){ return 1.-smoothstep(0.,wide,abs(hill-.5)); }
/** Soft hills with their slope: xy how steep in both directions, by the metres the pattern is given in; z how high. \`which_\` says of which of the three. */
vec3 hilly(vec2 p, vec3 which_){
  const float e=.012;
  float h=dot(blotted(p),which_);
  return vec3(dot(blotted(p+vec2(e,0.)),which_)-h,dot(blotted(p+vec2(0.,e)),which_)-h,h*e)/e;
}
/** Side veins that leave the rib at even steps, on one side between those of the other, and bend towards the tip. x: how near one is, 0 to 1; y: how high the skin stands between two of them; zw: how it slopes there, for each u and v. */
vec4 veined(vec2 uv, float many, float slant, float bow, float wide){
  float a=abs(uv.x), s=(uv.y-a*slant+bow*a*a)*many+(uv.x<0.?.5:0.), f=fract(s), w=fwidth(s), near_=1.-smoothstep(.16,.5,w), t=2.*f-1., t2=t*t;
  float vein=1.-smoothstep(wide*(1.15-.8*a)*.5,wide*(1.15-.8*a)+w,.5-abs(f-.5));
  return vec4(vein,1.-t2*abs(t),-6.*t*abs(t)*many*vec2(sign(uv.x)*(2.*bow*a-slant),1.))*near_;
}
/** The same for a leaf whose veins come out of one point like the fingers of a hand; q is where one is from there, in halves of its size. */
vec4 fingered(vec2 q, float many, float open_, float wide, out float along){
  float r=length(q), k=(many-1.)*.5, a=atan(q.x,q.y)/open_*k, i=clamp(floor(a+.5),-k,k), off=(a-i)*open_/k;
  float side=abs(sin(off))*r, w=wide*(1.2-r)+.001;
  along=r;
  float main_=1.-smoothstep(w*.5,w+fwidth(side),side);
  // And from each finger smaller ones to both sides.
  float s=(r-side*1.1)*7.5+(off<0.?.5:0.), f=fract(s), fw=fwidth(s), n2=(1.-smoothstep(.16,.5,fw))*smoothstep(.05,.25,r), t=2.*f-1.;
  float small=(1.-smoothstep(.05,.13+fw,.5-abs(f-.5)))*n2;
  // Out from the point, and across.
  vec2 o=q/max(r,.01), c=vec2(o.y,-o.x)*sign(off);
  vec2 slope=-6.*t*abs(t)*7.5*(o-c*1.1)*n2+c*7.*(1.-smoothstep(.02,.16,side));
  return vec4(max(main_,small*.62),(1.-t*t*abs(t))*n2*smoothstep(0.,.05,side),slope);
}
/** Drops on it, in squares of \`cell\` metres, in so many of them one. Which way it lies there, from its middle, in radii: xy; how much of one there is: z; how large it is: w. */
vec4 dropped_(vec2 q, float cell, float many, float px){
  vec2 g=floor(q/cell), f=q/cell-g-.5;
  vec4 h=rolled(g+vec2(17.,5.));
  if(h.x>many) return vec4(0.);
  float R=.1+.32*h.y*h.y;
  vec2 o=(f-(h.zw-.5)*(1.-2.2*R))/R;
  // None is quite round.
  float d=length(o)*(1.+.1*sin(atan(o.y,o.x)*2.+h.z*6.)), e=px/(R*cell);
  return vec4(o,(1.-smoothstep(1.-e,1.+e*.6,d))*(1.-smoothstep(.35,.9,e)),R*cell);
}
/** The light a drop gathers behind it is that of the leaf it lies on. */
vec3 gathered(vec3 l){ return pow(max(l,vec3(1e-4)),vec3(.8))*vec3(1.05,1.1,.6); }
/** Lit, but for the lamps, his shadow and the air, which are the same for everybody (kin.ts). Out come its paint as light, which way it looks, and how much sun it has. */
vec3 grown(inout vec3 c, inout vec3 n, inout float sun){
  int kind=int(on.z+.5);
  vec2 uv=vec2(on.x/16380.-1.,on.y/32760.);
  vec4 how=GROWS[kind];
  vec2 large=LARGE[kind], q=uv*large;
  vec3 way=P-eye;
  float far=length(way), px=sizes.z*far, thin=how.x, wax=how.y, wet=how.z, dark=1., own_=fract(dot(O.x<1e5?O.xz:vec2(0.),vec2(.137,.291)));
  way/=max(far,.001);
  bool under_=dot(n,way)>0.;
  if(under_) n=-n;
  vec3 n0_=n;
  float near_=1.-smoothstep(.02,.09,px), fine_=1.-smoothstep(.004,.02,px);
  float lift=under_?-1.:1.; // what is a furrow above is a ridge below
  // The way its own axes lie in the world, for whatever is drawn round and lies towards the sun.
  vec2 ux=dFdx(q), uy=dFdy(q);
  float det=ux.x*uy.y-ux.y*uy.x;
  vec3 Tu=dFdx(P)*uy.y-dFdy(P)*ux.y, Tv=dFdy(P)*ux.x-dFdx(P)*uy.x;
  Tu*=sign(det)/max(length(Tu),1e-9); Tv*=sign(det)/max(length(Tv),1e-9);
  vec3 a=blotted(q/7.3+own_*3.7), b=blotted(q/1.9+own_*5.1), d_=blotted(q/.61+own_);
  float vein=0.;
  vec2 tilt=vec2(0.); // how its skin slopes, metres up for a metre along both of its axes
  vec3 ground_=vec3(0.); // the same for earth, on the map
  if(kind==LETTUCE_){
    // Blistered between its veins, the thick white rib running out half way up.
    vec4 k=veined(uv+vec2((b.r-.5)*.1,(a.g-.5)*.1),5.,.9,.25,.075);
    float rib=1.-smoothstep(.02,.055,abs(uv.x)*(.35+uv.y)/max(1.15-uv.y,.12));
    vein=max(rib,k.x*.8);
    float net=thread(b.g,.075)*.5+thread(d_.r,.09)*.3*fine_;
    vec3 h1=hilly(q/1.5+own_*5.1,vec3(1.,0.,0.)), h2=hilly(q/.53+own_,vec3(0.,1.,0.));
    tilt=(.05*k.zw/large+h1.xy/1.5*.11+h2.xy/.53*.03*fine_)*lift;
    c=mix(c,vec3(.8,.86,.6),vein*(.62-.3*uv.y));
    c=mix(c,c*vec3(1.2,1.16,.9),net*.55*near_);
    c*=.9+.22*a.r;
    thin*=1.-.45*rib;
  }else if(kind==CABBAGE_){
    vec4 k=veined(uv+vec2(0.,(a.g-.5)*.12),5.5,.62,.2,.1);
    float rib=1.-smoothstep(.03,.075,abs(uv.x)/max(1.15-uv.y,.15));
    vein=max(rib,k.x*.85);
    float net=thread(b.g,.085)+.6*thread(d_.g,.1)*fine_;
    vec3 h1=hilly(q/1.9+own_*5.1,vec3(0.,1.,0.));
    // (Its skin is as smooth as wax between the veins: with more in it than this it had been marble, and crumpled.)
    tilt=(.09*k.zw/large+h1.xy/1.9*.055)*lift;
    c=mix(c,vec3(.72,.79,.58),vein*.8);
    c=mix(c,vec3(.62,.72,.6),min(net,1.)*.17*near_);
    // Its bloom of wax: pale, rubbed off here and there.
    float bloom_=smoothstep(.28,.62,a.r*.7+b.b*.3);
    c=mix(c*.92,mix(c,vec3(.6,.7,.72),.18),bloom_);
    wax*=1.4-.9*bloom_;
    thin*=1.-.6*vein;
  }else if(kind==PUMPKIN_||kind==BUR_){
    // Of both the veins run out from where the stalk is, like the fingers of a hand: of butterbur nearly all the way round.
    bool bur_=kind==BUR_;
    float r; vec4 k=fingered(vec2(uv.x,uv.y*2.-(bur_?1.:.62))+vec2(b.r-.5,b.g-.5)*(bur_?.018:.05),7.,bur_?2.83:2.35,bur_?.038:.045,r);
    vein=k.x;
    float net=thread(b.b,.07)*.6+thread(d_.r,.08)*.4*fine_;
    vec3 h1=hilly(q/1.9+own_*5.1,vec3(0.,0.,1.));
    tilt=((bur_?.07:.045)*k.zw/large+h1.xy/1.9*(bur_?.05:.09))*lift;
    // (Of butterbur only the seven great ribs are pale; the others one sees by how the skin stands up between them. All of one strength they had been cracks in paint: an art director, 2027-01-02.)
    float great_=smoothstep(.6,.95,vein);
    c=bur_?mix(c,vec3(.56,.63,.35),.23*vein+.45*great_):mix(c,vec3(.6,.7,.38),vein*.8);
    c=mix(c,c*1.2,net*(bur_?.2:.4)*near_);
    // And towards its rim it is thin.
    if(bur_) thin*=mix(.7,1.25,smoothstep(.3,1.,r));
    // White flecks where the veins fork, as they all have.
    if(!bur_) c=mix(c,vec3(.62,.68,.52),smoothstep(.6,.72,a.b)*smoothstep(.45,.6,b.r)*.22*(1.-vein));
    else if(under_){ c=mix(c,vec3(bright(c))*vec3(1.,1.06,.84),.25)*1.06; wax*=.2; }
    c*=.88+.26*a.r;
    // Its edge has gone dry a little.
    c=mix(c,vec3(.55,.42,.2),smoothstep(.93,1.,r)*smoothstep(.5,.7,a.g)*.8);
    thin*=1.-.35*vein;
  }else if(kind==BEAN_||kind==JAGGED_||kind==BROAD_){
    bool jag=kind==JAGGED_, wide_=kind==BROAD_;
    vec4 k=veined(uv,jag?9.:wide_?7.:6.,jag?.5:.62,.12,jag?.1:.085);
    float rib=1.-smoothstep(.018,.045,abs(uv.x)/max(1.2-uv.y,.15)), net=thread(b.g,.08)*.6+thread(d_.g,.09)*.4*fine_;
    vein=max(rib,k.x*.8);
    vec3 h1=hilly(q/1.9+own_*5.1,vec3(0.,1.,0.));
    tilt=((jag?.03:.024)*k.zw/large+h1.xy/1.9*.1)*lift;
    c=mix(c,vec3(.6,.7,.36),vein*.5);
    c=mix(c,c*1.18,net*.35*near_);
    c*=.86+.3*a.r;
    c=mix(c,vec3(.52,.42,.16),smoothstep(.86,.96,a.g+.25*b.b)*.55);
    // From below it is paler, and matt.
    if(under_){ c=mix(c,vec3(bright(c))*vec3(.98,1.06,.86),.3)*1.08; wax*=.2; }
  }else if(kind==BLADE_){
    // Grass: a rib, and beside it veins from its foot to its tip. Nothing lies across it: a net of them had made foil of it.
    float rib=1.-smoothstep(.04,.16,abs(uv.x));
    tilt.x=-.16*sin(uv.x*25.)*fine_;
    c*=1.+near_*(.16*rib-.05*(1.-cos(uv.x*25.))*(1.-rib));
    c*=.92+.16*a.r;
  }else if(kind==PETAL_){
    float f=cos(uv.x*17.)*.5+cos(uv.x*31.+1.)*.3;
    tilt.x=-(.3*sin(uv.x*17.)+.3*sin(uv.x*31.+1.))*near_;
    c*=1.+.07*f*near_;
    c*=mix(.8,1.06,smoothstep(0.,.45,uv.y));
    c=mix(c,c*vec3(1.05,.72,.5),(1.-smoothstep(0.,.3,uv.y))*.7);
  }else if(kind==BLOSSOM_){
    float f=cos(uv.x*9.)*.5;
    c*=1.+.08*f*near_;
    c*=.8+.3*uv.y;
  }else if(kind==TRUMPET_){
    float s=cos(uv.x*15.7), rib=smoothstep(.86,.99,s);
    tilt.x=-.35*sin(uv.x*15.7)*near_;
    c=mix(c*(1.+.06*cos(uv.x*78.)*near_),vec3(.62,.6,.16),rib*.5*(1.-uv.y*.6));
    c=mix(c,vec3(.5,.56,.14),(1.-smoothstep(0.,.3,uv.y))*.7);
  }else if(kind==STALK_){
    // Round, with furrows along it.
    float s=cos(uv.x*22.)*.5+.5;
    tilt.x=-.4*sin(uv.x*22.)*near_;
    c*=.84+.2*s+.12*(a.r-.5);
  }else if(kind==BERRY_){
    // Seeds in rows, each in a dimple of its own.
    vec2 g=vec2((uv.x*.5+.5)*15.,uv.y*12.);
    float row=floor(g.y);
    g.x+=mod(row,2.)*.5;
    float squeeze=max(sin(3.1416*clamp(uv.y*.92+.05,0.,1.)),.2);
    vec2 f=fract(g)-.5;
    vec4 r=rolled(vec2(mod(floor(g.x),15.),row));
    f=(f+(r.xy-.5)*.2)*vec2(.55+.75*squeeze,.8);
    float r1=length(f*vec2(1.6,1.)), seed=1.-smoothstep(.13,.19,r1), dimple=1.-smoothstep(.14,.44,r1);
    float s=(1.-smoothstep(.05,.16,px/large.y))*smoothstep(.02,.08,uv.y)*(1.-smoothstep(.93,.99,uv.y));
    // Into the dimple on one side and out on the other, and the seed stands in it like a grain of rice.
    vec2 o=f*vec2(1.6,1.)/max(r1,.01);
    tilt=o*(.95*smoothstep(.16,.3,r1)*(1.-smoothstep(.3,.44,r1))-1.5*smoothstep(.02,.12,r1)*(1.-smoothstep(.14,.18,r1)))*s;
    c=mix(c,c*vec3(.8,.5,.45),dimple*(1.-seed)*.5*s);
    c=mix(c,vec3(.78,.56,.17),seed*s);
    wax*=1.-.6*seed*s;
    thin*=1.-.8*seed*s;
  }else if(kind==GOURD_){
    float net=thread(b.g,.05)*.5;
    c*=.88+.24*a.r+.1*(b.b-.5);
    c=mix(c,vec3(.72,.5,.26),net*.35*near_);
    c=mix(c,vec3(.45,.36,.12),smoothstep(.68,.8,a.b)*.5);
    tilt=hilly(q/1.9+own_*5.1,vec3(1.,0.,0.)).xy/1.9*.06;
  }else if(kind==ROOT_){
    // Rings, and small scars across it.
    float s=blotted(vec2(uv.x*.5,uv.y*7.)).r, t=thread(blotted(vec2(uv.x*1.1,uv.y*5.)).g,.05);
    tilt.y=hilly(vec2(uv.x*.5,uv.y*7.),vec3(1.,0.,0.)).y*.12;
    c*=.84+.26*s;
    c=mix(c,c*vec3(.55,.5,.5),t*.6);
  }else if(kind==HEART_){
    // Hundreds of small flowers in the two spirals they stand in: the outer ones are open, the inner ones not yet.
    float an=uv.x*3.14159, r=sqrt(max(uv.y,0.))*17.;
    vec2 w=vec2(an*21./6.2832+r,an*34./6.2832-r), o=fract(w)-.5;
    float l=length(o), bud=1.-smoothstep(.1,.52,l), s=1.-smoothstep(.12,.4,fwidth(w.x));
    vec2 lies_=o/max(l,.02)*smoothstep(.08,.5,l)*s*.9;
    // Along the spirals, and back onto round and out.
    tilt=vec2(lies_.x+lies_.y,lies_.x-lies_.y)*.7;
    c*=mix(1.,.42+.95*bud,s);
    c=mix(c,vec3(.6,.36,.07),smoothstep(.55,.72,uv.y)*bud*.7);
    dark=mix(1.,.55+.45*bud,s);
  }else if(kind==POD_){
    float s=1.-pow(abs(2.*fract(uv.y*6.)-1.),2.);
    tilt.y=(2.*fract(uv.y*6.)-1.)*-.5*(1.-abs(uv.x));
    c*=.9+.16*s;
  }else if(kind==HUSK_){
    float s=cos(uv.x*37.+2.*b.r)*.5+.5;
    tilt.x=-.08*sin(uv.x*37.+2.*b.r)*near_;
    c*=.9+.12*s*near_+.26*(a.r-.5)+.16*(blotted(vec2(uv.x*1.7,uv.y*.6)+own_).g-.5);
  }else if(kind==EARTH_){
    // Dug earth: crumbs of every size, damp and dark between them, dry and pale on their backs. Here the points are metres of the ground.
    // And on the side of a clod they go on down it.
    vec2 g=P.xz-(O.x<1e5?n0_.xz*(P.y-O.y):vec2(0.)), g2=mat2(.8,.6,-.6,.8)*g;
    vec3 e0=blotted(g/19.), e1=hilly(g2/3.1,vec3(.6,.4,0.)), e2=hilly(g/1.13+.3,vec3(0.,.5,.5)), e3=hilly(g2/.37,vec3(.5,0.,.5));
    float crumb=smoothstep(.34,.66,e2.z), grit=smoothstep(.36,.64,e3.z)*fine_, mid_=1.-smoothstep(.012,.05,px);
    ground_=vec3(e1.x*.8+e1.y*-.6,0.,e1.x*.6+e1.y*.8)/3.1*.3+vec3(e2.x,0.,e2.y)/1.13*.13*mid_+vec3(e3.x*.8+e3.y*-.6,0.,e3.x*.6+e3.y*.8)/.37*.022*fine_;
    float back_=mix(.28,crumb*.55,mid_)+mix(.15,grit*.3,fine_)+(e1.z-.4)*.6;
    c*=mix(vec3(.7,.67,.65),vec3(1.2,1.17,1.12),clamp(back_*.9+.35*uv.y+.22*(e0.g-.5),0.,1.));
    dark=mix(.66,1.,smoothstep(0.,.55,back_+.15));
    // Straw, roots and small stones in it.
    vec4 bits=rolled(floor(g*2.3)); vec2 bo=fract(g*2.3)-.5-(bits.xy-.5)*.6;
    float ang=bits.z*6.3, along_=dot(bo,vec2(cos(ang),sin(ang))), off_=dot(bo,vec2(-sin(ang),cos(ang)));
    float bit=step(.86,bits.w)*(1.-smoothstep(.012,.03+px*2.,abs(off_+.12*along_*along_)))*(1.-smoothstep(.16,.24,abs(along_)))*near_;
    c=mix(c,vec3(.6,.49,.3),bit*.8);
    float stone_=step(.9,bits.z)*(1.-smoothstep(.07,.085+px*2.,length(bo*vec2(1.,1.3))))*near_;
    c=mix(c,mix(c,vec3(.44,.39,.33),.55)*(.8+.4*bits.x),stone_);
  }
  if(kind==FELT_){
    // An old coat: threads over and under each other, worn thin and pale where it is rubbed, with fluff on it.
    vec2 w=q*vec2(41.,38.); float s=1.-smoothstep(.2,.5,max(fwidth(w.x),fwidth(w.y)));
    vec2 f=fract(w)-.5; float over=step(.5,fract((floor(w.x)+floor(w.y))*.5));
    float h=mix(1.-3.6*f.y*f.y,1.-3.6*f.x*f.x,over);
    c*=mix(1.,.72+.4*h,s);
    tilt=(over>.5?vec2(-f.x,0.):vec2(0.,-f.y))*.7*s+hilly(q/1.3,vec3(1.,0.,0.)).xy/1.3*.1;
    c*=.82+.36*a.r;
    c=mix(c,vec3(bright(c))*vec3(1.5,1.4,1.2)+.02,smoothstep(.5,.75,a.g*.7+b.b*.4)*.6);
  }else if(kind==SACKING_){
    vec2 w=q*4.2; float s=1.-smoothstep(.2,.5,max(fwidth(w.x),fwidth(w.y)));
    vec2 f=fract(w+vec2((b.r-.5)*.3,(b.g-.5)*.3))-.5; float over=step(.5,fract((floor(w.x)+floor(w.y))*.5)), gap=smoothstep(.36,.48,max(abs(f.x),abs(f.y))*step(.36,min(abs(f.x),abs(f.y))));
    c*=mix(1.,(.75+.35*(over>.5?1.-3.*f.x*f.x:1.-3.*f.y*f.y))*(1.-.6*gap),s);
    tilt=(over>.5?vec2(-f.x,0.):vec2(0.,-f.y))*1.3*s;
    c*=.8+.4*a.g;
  }else if(kind==PLUME_){
    // A feather: its shaft, and the barbs that leave it, with a gap here and there; blue and green lie on its black.
    float a_=abs(uv.x), s=(uv.y*2.4-a_*.55)*26., w=fwidth(s), f=cos(s*6.2832)*(1.-smoothstep(.2,.6,w));
    float shaft=1.-smoothstep(.02,.07,a_);
    c*=1.+.22*f;
    c=mix(c,c*2.2+.015,shaft*.7);
    c+=vec3(.02,.05,.13)*pow(1.-max(dot(-way,n),0.),2.);
    tilt.y=.12*sin(s*6.2832)*(1.-smoothstep(.2,.6,w));
  }else if(kind==VANE_){
    // What a hen has lost: barbs side by side, each row of its net one of them, and lighter and darker ones among them.
    float s=uv.y*44., w=fwidth(s), barbs=cos(s*6.2832)*(1.-smoothstep(.2,.6,w));
    c*=1.+(.07*barbs+.1*(blotted(vec2(uv.y*5.3,uv.x*.12)+own_).g-.5))*near_;
    tilt.y=.1*sin(s*6.2832)*(1.-smoothstep(.2,.6,w))*near_;
    thin*=mix(.55,1.,smoothstep(.02,.2,abs(uv.x)));
  }else if(kind==TIN_){
    // Zinc that has stood in the rain for thirty years: flowers of crystal, white bloom, and rust that has begun at the seams.
    vec4 z0=rolled(floor(q*1.7+vec2(a.r,a.g)*2.4));
    c*=.86+.26*z0.x*(1.-smoothstep(.1,.4,px*1.7))+.1*(b.r-.5);
    float bloom_=smoothstep(.52,.72,a.b+.2*(b.g-.5)), rust=smoothstep(.6,.74,.55*a.g+.45*b.b+.42*pow(abs(uv.y*2.-1.),9.)+.1*(d_.r-.5));
    c=mix(c,vec3(.62,.63,.62),bloom_*.5);
    c=mix(c,mix(vec3(.36,.17,.07),vec3(.52,.29,.12),d_.g),rust);
    wax*=(1.-.8*rust)*(1.-.5*bloom_);
    tilt=hilly(q/2.7+own_*3.,vec3(0.,1.,0.)).xy/2.7*.16+hilly(q/.31,vec3(1.,0.,0.)).xy/.31*.02*rust*near_;
  }
  bool drop_=kind==DROP_;
  // What comes through goes by how the leaf lies and not by its wrinkles: with the sun so low each of them had been a black hole in it.
  vec3 n0=n;
  float lies0=dot(n0,key);
  if(near_>0.&&!drop_) n=normalize(n-(Tu*tilt.x+Tv*tilt.y+ground_)*near_);
  vec3 l=lin(c);
  // It is lit from the side the sun is on, and that is where one has to ask for shade.
  float face=dot(n,key);
  vec4 r=roundHere;
  float open_=r.a*dark, into=max(dot(way,key),0.), i2=into*into, e=1.-max(dot(-way,n),0.);
  // Dew on it: in the largest of the drops that lie here, if one does.
  vec4 z=vec4(0.);
  if(wet>0.&&far<34.){
    float much=wet*smoothstep(.2,.55,a.g+.3*(b.r-.5));
    z=dropped_(q,.52,much*.85,px);
    if(z.z<=0.) z=dropped_(q+3.1,.21,much*.9,px);
    if(z.z<=0.&&fine_>0.) z=dropped_(q+7.7,.085,much*.9,px);
  }
  float d2=min(dot(z.xy,z.xy),1.);
  // What of the sky lies in it, and what in the drop.
  vec3 up_=reflect(way,n), sky_=airAt(vec3(up_.x,max(up_.y,0.),up_.z)), in_=drop_?refract(way,n,.75)*vec3(1.,-1.,1.):reflect(way,normalize(n*sqrt(max(1.-d2*.8,.05))+(Tu*z.x+Tv*z.y)*.9)), within=vec3(0.);
  if(drop_||z.z>0.) within=airAt(vec3(in_.x,max(in_.y,0.),in_.z));
  vec3 lit;
  if(drop_){
    // A drop as large as his head: the world stands in it on its head, and the sun comes to a point on its far side.
    // (Through it one sees the leaf it lies on: of nothing but sky it was a blue pill by day and a black hole by night.)
    vec3 thru=mix(mix(vec3(.1,.16,.06),l,.75)*(glow*sun+shade),within*.8,.42*smoothstep(-.2,.5,in_.y));
    float hot=pow(max(dot(-n,key),0.),6.);
    lit=thru*mix(1.,.62,pow(max(face,0.),2.))+glow*sun*hot*vec3(1.2,1.1,.8);
    lit=mix(lit,mirrors(up_.y,sky_,r,.05),.04+.9*pow(e,5.));
    lit+=glow*sun*24.*pow(max(dot(n,halfway(way)),0.),900.);
  }else if(kind==EARTH_){
    // The sun stands so low that each crumb would be half black: in truth the others throw light into its shade.
    vec3 m=normalize(n0+n*1.1);
    lit=painted(l,m,sun,vec4(r.rgb,open_),.7)+l*glow*sun*.1;
  }else{
    // What is green lets yellow green through, whatever else its own colour, only deeper.
    vec3 gone=C.g>C.r*.98?pow(max(l,vec3(1e-4)),vec3(.72,.7,.95))*vec3(1.06,1.14,.5):l*mix(vec3(1.),l/max(max(l.r,max(l.g,l.b)),.02),.5)*1.25;
    vec3 front=l*max(face,0.)*(1.-.35*thin);
    vec3 back=gone*max(-mix(lies0,face,.25)*.82+.18,0.)*thin*(.75+2.2*i2*i2);
    vec3 half_=halfway(way);
    float hn=max(dot(n,half_),0.), fresnel=.04+.96*pow(e,5.);
    lit=glow*sun*(front+back+vec3(wax*(.55*pow(hn,26.)+1.6*pow(hn,160.)*fine_)*(.3+.7*fresnel)));
    vec3 sky=shade*(.62+.38*n.y)*open_+r.rgb;
    float leafy_=step(.5,thin);
    lit+=l*(sky*mix(vec3(1.),vec3(1.5,1.22,.95),leafy_)+(glow*.16*sun+shade*.32)*vec3(.66,.62,.24)*open_*leafy_)+gone*thin*shade*vec3(.5,.42,.3)*open_;
    lit+=mirrors(up_.y,sky_,r,.25)*wax*(kind==TIN_?.42+.5*fresnel:.5*fresnel)*(kind==TIN_?l*1.5:vec3(1.))*open_;
    // Hairs along its edge hold the light, most of all against the sun.
    lit+=(l*.6+(kind==FELT_||kind==SACKING_?.11:.05))*how.w*pow(e,3.)*(shade*.5*open_+glow*sun*(.25+1.9*i2*i2));
    if(kind==BERRY_||kind==ROOT_||kind==GOURD_){
      // Juice: at its edge, where it is thin, the sun behind it comes through.
      float past=sunbeam(P+key*1.6,key);
      lit+=gone*vec3(1.5,.55,.35)*glow*past*max(-face,0.)*pow(e,1.6)*(.5+2.6*i2)*thin*2.4;
    }
  }
  // What the night or the rain has left on it.
  if(z.z>0.){
    vec2 to=normalize(vec2(dot(key,Tu),dot(key,Tv))+1e-4), g=z.xy-to*.52;
    vec3 wet_=mix(lit*.62,lit*1.3+gathered(l)*glow*sun*.5,1.-smoothstep(-.8,.5,dot(z.xy,to)));
    wet_=mix(wet_,mirrors(in_.y,within,r,.1),.05+.6*pow(d2,3.))+glow*sun*9.*exp(-dot(g,g)*42.);
    lit=mix(lit,wet_,z.z*(1.-smoothstep(20.,34.,far)));
  }
  // By the moon nobody sees green.
  lit=mix(lit,vec3(bright(lit))*vec3(.8,.95,1.22),.62*discNight.w)*(1.-.34*discNight.w);
  c=l;
  return lit;
}`
