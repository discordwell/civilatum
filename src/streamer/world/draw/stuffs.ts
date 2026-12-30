// What the hats are of (hats/), as branches of the program for everybody who has been made in the workshop (toys.ts): each says what colour the stuff has at a point, how far it
// stands out there (`relief`, metres, for what is drawn in lines; `rough_` and `wavy`, how much the wool's own small and large lumps tilt it) and how it shines. No program of its own, and no texture but the wool's. Of the marks (cast/craft/figure.ts) `worn` is:
//
//   cloth    how wide a thread is, in metres      silk     the same                    leather  how rubbed, 0 to 1        card   how scuffed, 0 to 1
//   foil     how crumpled, 0 to 1                 wood     how much varnish is gone    tin      how chipped, 0 to 1       iron   how polished, 0 to 1
//   straw    how wide a braid is, in metres       cake     its radius                  gel      how deep, 0 to 1          mache  how thin the paint is, 0 to 1
//   clay     how grubby, 0 to 1                   stone    how chipped, 0 to 1         mirror   how many round it         cheese, cotton, glass, water: nothing
//
// `seam` sews cloth, silk and leather with thread; in card it is a fold, in tin, foil and stone a ridge. Wood grows along `up`, straw is braided and mirrors are set round it.

/** Before `main`. */
export const STUFFED = `
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
/** How well one sees something so wide, in metres, where a pixel is so many. */
float clear(float wide, float px){ return 1.-smoothstep(.12,.38,px/wide); }
/** The wool, smooth from afar, wherever in a branch it is asked for. */
vec4 brushed(vec2 q, float px){ return textureLod(yarn,q,clamp(log2(max(px*256.,1.)),0.,7.)); }
/** Two threads, over and under each other: q in threads. */
float weave(vec2 q){
  vec2 u=fract(q)-.5;
  float over=step(.5,fract((floor(q.x)+floor(q.y))*.5));
  return mix((1.-4.*u.y*u.y)*(.62+.38*cos(u.x*6.2832)),(1.-4.*u.x*u.x)*(.62+.38*cos(u.y*6.2832)),over);
}
`

/** Its names there: c the colour as light, n, open, soft, shine, tight, mirror_, napped, glint, bare_ metal, relief; W, Q, M, px, fine, nap, tuft, worn, seam. */
export const STUFFING = `
  }else if(K==Cloth||K==Silk){
    soft=.55; napped=K==Silk?.15:.45;
    float wide=worn>0.?worn:.014, s=clear(wide,px);
    float h=weave(flatten(lies_,M)/wide);
    relief=wide*.2*h*s;
    c*=mix(1.,.66+.5*h,s)*(.9+.2*nap.r)*(.93+.14*tuft.r);
    if(K==Silk){
      // Its threads all lie one way: it shines in bands, and each fold has one.
      float lie=.5+.5*sin(dot(n,vec3(6.,3.4,5.))+tuft.r*1.6);
      c*=.62+.75*lie*lie; shine=.75; tight=15.; mirror_=.35; glint=.35+.65*lie;
    }
  }else if(K==Leather){
    // Grained like a football, dark in its pores, and pale and red where it has been rubbed.
    soft=.15; shine=.42; tight=17.; mirror_=.4;
    rough_=.42; wavy=.12;
    c*=.72+.42*nap.g*fine+.21*(1.-fine)+.22*(tuft.r-.5);
    float rub=sat(worn*1.4-.35+.9*(tuft.b-.3)+.4*(nap.r-.5));
    c=mix(c,vec3(bright(c))*vec3(1.55,1.15,.82)+c*.5+.025,rub*.75);
    glint=1.-.6*rub;
  }else if(K==Card){
    // Brown paper over waves of brown paper: one sees them through it, and long fibres of whatever it was before.
    soft=.18; napped=.16; shine=.025; tight=7.;
    vec2 q=flatten(lies_,M);
    vec4 fibre=brushed(q*vec2(.5,2.9)+.3,px*2.9);
    float wave=q.x/.05, s=clear(.05,px);
    relief=.0009*sin(wave*6.2832)*s; rough_=.1; wavy=.07;
    c*=(.8+.3*fibre.r)*(.93+.14*tuft.r)*(1.+.075*sin(wave*6.2832+1.)*s);
    c=mix(c,c*.45,smoothstep(.76,.92,nap.r)*.5*fine);
    float scuff=sat(worn*1.5-.5+.9*(tuft.g-.45)+.5*(nap.r-.5));
    c=mix(c,vec3(bright(c))*vec3(1.25,1.08,.86)+.05,scuff*.7);
    // A fold: bent once, and pale along its edge.
    float fold_=exp(-sq(seam/.016));
    c*=1.-.42*fold_; c+=.06*(exp(-sq((abs(seam)-.026)/.012)));
    relief-=.006*fold_;
  }else if(K==Foil){
    // Gold paper: a thin mirror that somebody has had in his hands. Each crease is a line of light.
    metal_=.92; soft=0.; shine=.95; tight=24.; mirror_=.95; napped=.1;
    // Three-cornered faces, each tilted its own way.
    vec2 q=flatten(lies_,M);
    q+=.05*sin(q.yx*vec2(11.,9.)+vec2(1.,2.))+.02*sin(q.yx*27.);
    float k=.3+worn;
    vec2 p=mat2(.88,.47,-.47,.88)*q/.34, one=floor(p), f=fract(p);
    float half_=step(f.x+f.y,1.);
    vec3 fold_=vec3(hash(one+half_*.31),hash(one.yx+half_*.7+3.),hash(one+half_*.53+9.))-.5;
    // Each face runs into the next: only its middle is quite flat.
    fold_*=smoothstep(0.,.22,min(min(f.x,1.-f.x),min(f.y,1.-f.y)))*smoothstep(0.,.16,abs(f.x+f.y-1.));
    n=normalize(n+(fold_-n*dot(fold_,n))*.5*k);
    wavy=.1+.1*k;
    relief+=.004*exp(-sq(seam/.012));
  }else if(K==Wood){
    // Cut out of a trunk that stood a little beside it: its rings are flames along it and circles across it.
    soft=.12; shine=.4*(1.-.85*sat(worn)); tight=26.; mirror_=.42*(1.-.9*sat(worn)); napped=.08;
    vec2 o=W.xz+vec2(.43,.17)+.05*vec2(sin(W.y*2.3+W.x),cos(W.y*1.9));
    float r=length(o)*11.+.9*tuft.r+.35*nap.b, f=fract(r), late=smoothstep(.2,.86,f)*(1.-smoothstep(.93,1.,f)), s=clear(.09,px);
    vec4 fibre=brushed(vec2(dot(W.xz,vec2(1.9,1.5)),W.y*.17),px*1.9);
    c=mix(c,mix(vec3(bright(c)),c,.6)*1.35+.03,sat(worn)*.8);
    c*=mix(.86,1.12-.5*late,s)*(.76+.46*fibre.r);
    c=mix(c,c*vec3(1.04,.8,.62),.5*late*s);
    relief=-.0014*late*s; rough_=.09*(.5+sat(worn)); wavy=.05;
  }else if(K==Tin){
    // Paint baked onto sheet metal. Where it was hit it has chipped off in a dark bite, and in the middle of that the metal shows.
    shine=.55; tight=46.; mirror_=.72; soft=0.;
    wavy=.07;
    c*=.95+.09*tuft.r;
    float bite=worn*1.2+.55*(.53-tuft.g)+.4*(tuft.r-.5)+.16*(nap.r-.5), aa_=max(fwidth(bite)*.8,.018), chip=smoothstep(.5-aa_,.5+aa_,bite), metal=smoothstep(.6-aa_,.6+aa_,bite);
    c=mix(c,vec3(.035,.03,.04),chip*.9);
    c=mix(c,vec3(.3,.29,.3)*(.6+.7*nap.r),metal);
    float scratch=smoothstep(.8,.95,nap.r)*smoothstep(.45,.75,tuft.r)*fine;
    c=mix(c,vec3(bright(c))+.12,.22*scratch*(1.-chip));
    metal_=metal; glint=1.-.75*chip+.55*metal;
    relief=.0045*exp(-sq(seam/.014));
  }else if(K==Iron){
    // Poured into sand and never painted: pitted and nearly black, brown where water stood on it, and bright where a hammer has been for a hundred years.
    float p=sat(worn+.5*(tuft.r-.5)*step(.02,worn));
    soft=0.; metal_=mix(.45,1.,p); shine=mix(.55,1.15,p); tight=mix(9.,30.,p); mirror_=mix(.22,.85,p);
    rough_=.34*(1.-.72*p); wavy=.15*(1.-.6*p);
    c*=.62+.5*nap.g;
    float rust=smoothstep(.58,.82,.62*tuft.r+.42*tuft.b+.25*nap.r+.22*(1.-open))*(1.-p);
    c=mix(c,vec3(.2,.066,.02)*(.6+.8*nap.r),rust*.72);
    metal_*=1.-.8*rust; shine*=1.-.7*rust;
    float stroke_=brushed(vec2(W.x*.35+W.z*.1,W.z*2.6),px*2.6).r;
    c=mix(c,vec3(.34,.35,.38)*(.5+.9*stroke_),p);
  }else if(K==Straw){
    // One long plait, sewn round and round: rows of it, and in each the straws go over one another.
    soft=.4; napped=.35; shine=.22; tight=11.;
    float r=length(W.xz), a=atan(W.z,W.x+1e-5), wide=max(worn,.02), t=(r-W.y*.6)/wide, row=floor(t), v=fract(t)-.5;
    vec2 g=vec2(dFdx(t),dFdy(t)), h=vec2(dFdx(r),dFdy(r));
    float at_=r-v*dot(g,h)/max(dot(g,g),1e-9), many=max(floor(6.2832*at_/(wide*4.))*4.,8.);
    float u=a*many/6.2832+abs(v)*1.25+hash(vec2(row,3.))*9., one=floor(u), f=fract(u)-.5, s=1.-smoothstep(.2,.6,px/wide);
    vec2 du=vec2(W.x*dFdx(W.z)-W.z*dFdx(W.x),W.x*dFdy(W.z)-W.z*dFdy(W.x))/max(r*r,1e-6)*many/6.2832+1.25*sign(v)*g;
    float up=(1.-3.2*v*v)*(1.-2.6*f*f);
    vec2 rise=-6.4*v*(1.-2.6*f*f)*g-5.2*f*(1.-3.2*v*v)*du;
    n=normalize(n-slope(rise.x,rise.y)*wide*.3*s);
    c*=mix(.86,.3+.86*up,s)*mix(1.,.78+.42*hash(vec2(one,row)),s);
    // Some are greener, some burnt.
    c=mix(c,c*mix(vec3(.86,1.,.6),vec3(1.05,.78,.5),hash(vec2(row,one))),.4*s);
    c*=.88+.24*nap.r;
    open*=mix(1.,.55+.5*up,s); glint=.4+.6*up;
  }else if(K==Cake){
    // Baked in butter: brown and mottled where it lay in the pan, with a pale ring round that, and at its side the pale crumb, full of holes.
    soft=.75; napped=.3; shine=.1; tight=9.;
    float flat_=smoothstep(.35,.8,abs(M.y)), r=length(W.xz)/max(worn,.1)+.07*(tuft.r-.5)+.05*(nap.b-.3);
    float brown=flat_*(1.-smoothstep(.86,.97,r)), ring=flat_*exp(-sq((r-.84)/.05));
    vec3 crumb=lin(B);
    c=mix(crumb,c*(.7+.62*tuft.r)*(.86+.3*nap.r),sat(brown+.45*smoothstep(.45,.7,tuft.b+.3*nap.r)*flat_));
    c*=1.-.32*ring;
    // Bubbles that burst.
    float hole=(1.-smoothstep(.3,.52,tuft.g))*.9+.5*(1.-smoothstep(.3,.55,nap.g))*(1.-.4*flat_)*fine;
    c*=1.-.3*sat(hole); rough_=.3; wavy=.22;
    glint=.4+.6*brown;
  }else if(K==Gel){
    // Syrup, wine gum, honey: light goes in, comes out again more of its colour, and it is wet outside.
    soft=1.; shine=1.7; tight=130.; mirror_=1.25;
    float deep=sat(dot(n,-way));
    c=mix(c*1.35+.02,c*sqrt(max(c,0.))*.85,sat(worn+.55*deep));
    wavy=.05;
  }else if(K==Cheese){
    soft=.95; shine=.2; tight=16.; napped=.12; mirror_=.15;
    c*=.93+.13*tuft.r;
    float hole=(1.-smoothstep(.32,.5,nap.g))*fine;
    c*=1.-.2*hole; rough_=.14; wavy=.12;
    c=mix(c,c*vec3(1.04,.84,.5),(1.-smoothstep(.25,.8,open))*.7);
  }else if(K==Mache){
    // Strips of newspaper in paste, five layers of them, and one coat of paint that was not enough.
    soft=.12; napped=.2; shine=.02; tight=8.;
    vec2 q=flatten(lies_,M);
    float high=0., tone=.5, print_=0., torn=0.;
    for(int i=0;i<3;i++){
      float a=float(i)*1.15+.35, ca=cos(a), sa=sin(a);
      vec2 k=(mat2(ca,sa,-sa,ca)*q+float(i)*vec2(.37,.71))/vec2(.74,.29);
      float row=floor(k.y);
      k.x+=hash(vec2(row,float(i)))*7.;
      vec2 one=vec2(floor(k.x),row), f=fract(k);
      float in_=min(min(f.x,1.-f.x)*.74,min(f.y,1.-f.y)*.29)-.014*nap.r, on=step(.3,hash(one+float(i)*17.));
      float lies=smoothstep(0.,max(.007,px),in_)*on;
      high=mix(high,.005+float(i)*.003,lies);
      tone=mix(tone,hash(one*1.7+3.),lies);
      torn=max(torn*(1.-lies),on*(1.-smoothstep(.004,.02,abs(in_-.006))));
      // Lines of words, as grey dashes.
      // A headline, or lines of words.
      float head_=step(.55,hash(one+31.)), rows_=mix(6.,2.,head_), l=floor(f.y*rows_), w=floor(f.x*mix(26.,11.,head_));
      print_=mix(print_,step(.4,fract(f.y*rows_))*step(.3,hash(vec2(w,l+one.y*7.)))*mix(1.,step(.18,fract(f.x*11.)),head_)*step(.05,f.x)*step(f.x,.95),lies);
    }
    relief=high*clear(.05,px); rough_=.14; wavy=.1;
    c*=.8+.34*fract(tone*7.)+.14*(tuft.r-.5);
    // Whole strips of it have been forgotten.
    float thin=smoothstep(.0,.02,tone-1.+.55*worn);
    vec3 news=vec3(.66,.62,.52)*(.92+.12*nap.r)*(1.-.8*print_*clear(.05,px));
    c=mix(c,news,thin*(.9-.5*smoothstep(.62,.8,tuft.r)));
    c=mix(c,c*1.35+.05,torn*.4*clear(.05,px));
  }else if(K==Clay){
    // Rolled between two hands and dried on a radiator: thumbs, their lines, and dust.
    soft=.1; napped=.1; shine=.08; tight=9.;
    vec2 q=flatten(lies_,M)/.34, one=floor(q), f=fract(q)-.5-.3*(vec2(hash(one),hash(one+5.))-.5);
    float d=length(f*vec2(1.,.74)), thumb=1.-smoothstep(.24,.36,d);
    relief=-.014*thumb*(1.-d*2.)+.0009*sin(d*110.+2.*hash(one))*thumb*clear(.02,px); rough_=.16; wavy=.2;
    c*=(.86+.24*tuft.r)*(.95+.1*nap.r);
    c=mix(c,c*vec3(.62,.5,.42),sat(worn*(.35+1.3*(1.-open)+.7*(tuft.b-.3))));
  }else if(K==Stone){
    // Poured into a box of boards: grey, with sand in it, holes where air was, and the edges of the boards.
    soft=0.; napped=.06; shine=.03; tight=7.;
    float hole=(1.-smoothstep(.24,.4,tuft.g)), small=.6*(1.-smoothstep(.26,.4,nap.g))*fine;
    relief=.007*exp(-sq(seam/.012)); rough_=.3; wavy=.24;
    c*=(.8+.36*tuft.r)*(.93+.14*nap.a)*(1.-.32*hole)*(1.-.3*small);
    c*=1.-.2*smoothstep(.35,.7,brushed(flatten(lies_,M)*.21+.4,px*.3).b);
    c=mix(c,c*1.35+.04,sat(worn));
  }else if(K==Cotton){
    // Pulled out of a bag of cotton wool: nothing but light in it, and wisps.
    soft=1.; napped=2.6;
    // Strands that have been pulled apart: long, pale, and lying across each other.
    vec2 q=flatten(lies_,M);
    float a=brushed(mat2(.86,.5,-.5,.86)*q*vec2(.5,1.9)+.2,px*1.9).r, b=brushed(mat2(.64,-.77,.77,.64)*q*vec2(.45,1.7)+.6,px*1.7).r;
    float strand=smoothstep(.5,.72,max(a,b));
    rough_=.75; wavy=.1;
    c*=.86+.2*tuft.r;
    c=mix(c,mix(vec3(bright(c)),c,.5)*1.7+.12,strand*.75);
    open=mix(open,1.,.25);
  }else if(K==Mirror){
    // Little squares of glass, set by hand, none quite as its neighbour.
    vec3 d=W/max(length(W),1e-4);
    float step_=6.2832/worn, lat=asin(clamp(d.y,-1.,1.))/step_, row=floor(lat), mid=(row+.5)*step_, many=max(floor(cos(mid)*worn+.5),3.);
    float lon=atan(d.z,d.x+1e-5)*many/6.2832, col=floor(lon), b=(col+.5)*6.2832/many;
    vec2 f=abs(vec2(fract(lon),fract(lat))-.5);
    vec3 to_=vec3(cos(mid)*cos(b),sin(mid),cos(mid)*sin(b))+.42*(vec3(hash(vec2(col,row)),hash(vec2(row,col+7.)),hash(vec2(col+3.,row)))-.5)-d;
    // Which way that is out here: how each of the three numbers grows over the picture.
    float size_=length(dFdx(P))/max(length(dFdx(W)),1e-6);
    n=normalize(n+(to_.x*slope(dFdx(W.x),dFdy(W.x))+to_.y*slope(dFdx(W.y),dFdy(W.y))+to_.z*slope(dFdx(W.z),dFdy(W.z)))*size_*1.0);
    float gap=1.-smoothstep(.44,.47,max(f.x,f.y));
    // What each of them shows jumps from its neighbour's, and from one moment to the next as the ball turns: a dark corner, a lamp, somebody's shirt.
    vec3 sees_=reflect(way,n)*3.1+vec3(col,row,0.)*1.7;
    float one_=hash(floor(sees_.xy)+floor(sees_.z)*3.7);
    vec3 shirt=.5+.5*cos(6.2832*(hash(floor(sees_.yz)+5.)+vec3(0.,.36,.68)));
    c=mix(vec3(.8,.85,.95),lin(shirt)*1.5,step(.45,one_)*.75)*mix(.16,1.15,smoothstep(.12,.5,one_))*mix(.1,1.,gap);
    own_=vec3(.9,.95,1.)*step(.9,one_)*gap*.55;
    metal_=1.; shine=5.*gap; tight=60.; mirror_=1.35*gap; soft=0.;
  }else if(K==Glass){
    // Of a bowl one sees its edge, a window that stands in it, and what is behind it.
    shine=2.4; tight=220.; mirror_=1.6; soft=0.;
  }else if(K==Water){ soft=1.; shine=.9; tight=160.; mirror_=1.; }
  else if(K==Soap)`
