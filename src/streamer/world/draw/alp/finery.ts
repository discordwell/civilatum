// What the hats of the alp are of (alp/hats/), as branches of the program for everybody from the workshop (toys.ts), as the island's are (stuffs.ts): what has grown, been laid, been forged or been lost. Only the alp's own program has them, the island's does not get longer by a word.
// Here colours run into one another: the second paint lies where `patch` goes from 1 down to 0, the third where `band` does. `seam` is metres to a vein, a groove, a crack. And `worn` is:
//
//   petal    how thick, 0 a breath to 1            greens   the same: 0 a leaf, 1 a stalk or a pea
//   nut      how polished, 0 to 1; -1 a cup       mushroom 0 its skin, 1 crumbs of what it grew in, -1 gills
//   berry    how ripe: under 0 it has no pips      silver   how black it has gone, 0 to 1; its dimples where `band` is under 1
//   brass    how black, 0 to 1                     cork     how burnt, 0 to 1
//   scale    how far out on it, 0 to 1             shelled  0 an egg, 1 a snail's house; there `band` over 15 is 20 and the way round its tube
//   felted   how rubbed, 0 to 1                    plume    0 barbs, 1 its shaft
//   rind     0 the cheese, 1 its rind              down     nothing; its `band` is when it flies away, 0 to 1 (toys.ts, the vertex; Mien.lit says how many have)
//
// `passes`: so much of the sun comes through it, and `passed` is the colour it has then.
// On a leaf, a petal or a feather that is a `line` with `flat`, W.x goes across it and W.y along.

/** Before `main`. */
export const FINERY_WAYS = `
#if AS_ALP
float passes=0.;
vec3 passed=vec3(0.);
/** What a thing lets through is of its own colour, only deeper. */
vec3 deeper(vec3 c){ return c*mix(vec3(1.),c/max(max(c.r,max(c.g,c.b)),.02),.5)*1.2; }
/** Dimples set close: x round, y up, in dimples. How far from the middle of the nearest, 0 to about .6. */
float dimpled(vec2 q){ q.x+=.5*mod(floor(q.y),2.); return length((fract(q)-.5)*vec2(1.,.9)); }
#endif
`

/** Its names there: c the colour as light, n, open, soft, shine, tight, mirror_, napped, glint, metal_, dull, own_, relief, rough_, wavy; W, Q, M, px, fine, nap, tuft, worn, seam, A, B, C, marks_. */
export const FINERY = `
#if AS_ALP
  }else if(K>=Petal&&K<=Fluff){
    float second=sat(1.-marks_.x), third=K==Fluff?0.:sat(1.-marks_.z), vein=K==Nut?0.:exp(-sq(seam/.012));
    c=mix(mix(lin(A),lin(B),second),lin(C),third);
    if(K==Petal){
      // So thin that one sees the sun through it, with fine veins from its foot to its edge, and a bloom on it like velvet.
      soft=.55; shine=.12; tight=12.; napped=.4;
      vec4 along=brushed(vec2(atan(W.z,W.x+1e-5)*2.6+W.x*.3,W.y*.16),px*2.);
      c*=.86+.2*along.r*fine+.1*(1.-fine)+.1*tuft.r;
      c*=1.-.3*vein*fine;
      relief=.004*(along.g-.5)*fine-.003*vein; wavy=.06;
      passes=mix(.8,.12,sat(worn))*(1.-.45*vein); passed=deeper(c)*.8;
    }else if(K==Greens){
      // Leaf, pod, stalk: a skin with wax on it, pale where the wax is thick, and juice behind it.
      soft=.5; shine=.34; tight=22.; mirror_=.1; napped=.12;
      vec4 cells=brushed(lies_.xy*2.6+lies_.z*1.7,px*2.6);
      c*=.84+.22*tuft.r+.14*(cells.r-.5)*fine;
      c=mix(c,c*1.5+vec3(.03,.05,.02),vein*.45);
      float bloom_=smoothstep(.45,.8,tuft.g+.25*(nap.r-.5));
      c=mix(c,vec3(bright(c))*vec3(.95,1.2,1.)+.03,.2*bloom_); glint=1.-.55*bloom_;
      relief=.004*vein; rough_=.05; wavy=.09;
      float thin=1.-sat(worn);
      passes=.1+.8*thin; passed=pow(max(c,vec3(1e-4)),vec3(.76,.74,.95))*vec3(1.05,1.12,.45);
    }else if(K==Nut){
      // The shell of a nut, the cup of an acorn: wood that has never been a tree. Dull and dusty, or as if somebody had rubbed it with butter.
      float k=sat(worn);
      vec4 flame=fleece(vec3(W.x*2.1,W.y*.42,W.z*2.1)+f1.w,M);
      soft=mix(.25,.12,k); shine=mix(.05,1.25,k*k); tight=mix(9.,52.,k); mirror_=mix(.03,.62,k*k); napped=mix(.3,0.,k);
      c*=mix(.74+.36*tuft.r+.24*(nap.r-.5),.5+1.*smoothstep(.2,.75,flame.r),k);
      if(worn<-.5){
        // The cup of an acorn: rows of small scales from the stalk to the rim, each lying over the next one down and pressed flat, grey hairs on them; seam counts the rows.
        float U=atan(W.z,W.x+1e-5)*26./6.2832, V=seam, s=1.-smoothstep(.25,.7,max(fwidth(U),fwidth(V)));
        float i=floor(V), f=V-i, x1=fract(U+.5*mod(i,2.))-.5, end_=.98-1.5*x1*x1-.5*abs(x1);
        bool over=f<end_;
        float x=over?x1:fract(U+.5*mod(i+1.,2.))-.5, e=over?end_-f:f-end_;
        float lip_=over?exp(-e/.12):0., deep_=over?0.:exp(-e/.2), ridge=1.-smoothstep(0.,.4,abs(x));
        n=normalize(n-slope((over?.55+1.2*lip_:-.8*deep_)*dFdx(V)-2.2*x*dFdx(U),(over?.55+1.2*lip_:-.8*deep_)*dFdy(V)-2.2*x*dFdy(U))*.05*s);
        c=mix(c,lin(B)*(.8+.3*nap.r),.55*lip_*s); c*=1.-(.62*deep_-.12*ridge)*s; open*=1.-.5*deep_*s; seam=9.;
      }
      float groove=exp(-sq(seam/.02))+.45*exp(-sq(seam/.05));
      c*=1.-.62*min(groove,1.)*(1.-.6*k);
      rough_=.26*(1.-k); wavy=.13*(1.-.7*k);
      c=mix(c,c*vec3(.72,.55,.42),(1.-smoothstep(.2,.8,open))*.6);
    }else if(K==Mushroom){
      if(worn<-.5){
        // Gills: hundreds of leaves as thin as paper, side by side, and the light between them.
        float a=atan(W.z,W.x+1e-5)*96./6.2832, f=abs(fract(a)-.5)*2., s=1.-smoothstep(.25,.8,fwidth(a));
        soft=.9; c*=mix(.8,mix(.42,1.05,smoothstep(.1,.75,f)),s); open*=mix(1.,.6+.4*f,s);
        passes=.4; passed=c*vec3(1.1,.85,.6);
      }else if(worn>.5){
        // What it came out of the ground in: dry crumbs, white, a little yellow.
        soft=.6; napped=.3; shine=.03; rough_=.5; wavy=.4;
        c*=.8+.3*nap.r+.12*tuft.r;
      }else{
        // Its skin: satin, wet, pulled tight, fine streaks towards its edge.
        soft=.55; shine=.75; tight=34.; mirror_=.4;
        float a=atan(W.z,W.x+1e-5);
        vec4 streak=brushed(vec2(a*1.6,length(W.xz)*.35),px*1.6);
        c*=.86+.18*streak.r+.1*tuft.r;
        c=mix(c,c*vec3(1.1,1.7,1.2)+vec3(.02,.01,.0),.35*smoothstep(.55,.85,tuft.b));
        glint=.65+.6*smoothstep(.35,.7,tuft.g); wavy=.08;
        passes=.22; passed=deeper(c);
      }
    }else if(K==Berry){
      // Flesh under a wet skin; each pip sits in a hollow of its own.
      soft=1.; shine=1.15; tight=58.; mirror_=.55;
      c*=.86+.2*tuft.r;
      if(worn>=0.){
        float r=max(length(W.xz),.03), a=atan(W.z,W.x+1e-5), v=W.y*8.2, row=floor(v), u=a*15./6.2832+.5*mod(row,2.);
        vec2 f=vec2(fract(u)-.5,fract(v)-.5), m=vec2(f.x*6.2832*r/15.,f.y/8.2); // metres from the middle of it
        float d=length(m*vec2(1.25,.95)), hollow=exp(-sq(d/.034)), s=clear(.09,px);
        relief=-.02*hollow*s;
        c*=1.-.42*hollow*s; c+=lin(A)*.12*smoothstep(.03,.06,d)*s;
        float pip=1.-smoothstep(.75,1.05,length(m/vec2(.0125,.021))), side_=m.x/.0125;
        vec3 seed=mix(lin(vec3(.95,.78,.3)),lin(vec3(.62,.3,.1)),smoothstep(-.6,.9,side_+.6*(hash(vec2(floor(u),row))-.5)));
        c=mix(c,seed,pip*s); relief+=.012*pip*s; glint=mix(1.,.55,pip); soft=mix(soft,.3,pip);
        // Where the sun has not got to it, under its leaves, it is pale.
      }
      passes=.16; passed=c*vec3(1.25,.5,.35);
    }else if(K==Silver||K==Brass){
      bool ag=K==Silver;
      float black=sat(worn*1.25+.55*(tuft.r-.5)+.35*(nap.r-.5)+.75*(1.-open)-.1);
      metal_=1.; soft=0.; dull=.3; shine=2.2; tight=ag?46.:36.; mirror_=1.;
      wavy=ag?.1:.17; rough_=.07;
      relief=-.004*vein;
      if(third>.01&&ag){
        // Hundreds of dimples, each struck by hand, so that the needle does not slip.
        float around=floor(6.2832*max(length(W.xz),.05)/.05);
        around=34.;
        vec2 q=length(W.xz)<.24?W.xz/.047:vec2(atan(W.z,W.x+1e-5)*around/6.2832,W.y/.055);
        float d=dimpled(q), s=clear(.05,px)*third, pit=1.-smoothstep(.2,.42,d);
        relief-=.012*pit*s; black=sat(black+.55*pit*s*(.4+.6*(1.-worn)));
      }
      vec3 bare=ag?vec3(.86,.85,.83):lin(A);
      c=mix(bare*(.9+.16*tuft.g),ag?vec3(.075,.062,.055):vec3(.13,.075,.03),black*.82);
      if(!ag) c=mix(c,vec3(.1,.2,.15),.6*smoothstep(.62,.85,tuft.b+.35*(1.-open))*black);
      // Thin scratches, all ways, that one sees only where it shines.
      float scratch=smoothstep(.72,.95,brushed(vec2(lies_.x*1.7+lies_.z,lies_.y*7.),px*7.).r)*fine;
      glint=(1.-.75*black)*(1.-.35*scratch); mirror_*=1.-.7*black; tight*=1.-.5*black;
    }else if(K==Cork){
      // The bark of an oak, punched out: pale brown, with dark pores that run across it, and lighter where it has been squeezed.
      soft=.3; shine=.03; tight=8.; napped=.2;
      vec4 across=fleece(vec3(W.x*.8,W.y*2.3,W.z*.8),M);
      float pore=smoothstep(.56,.74,across.g*.72+nap.r*.36), small=smoothstep(.5,.72,nap.g)*fine;
      c*=(.8+.36*tuft.r)*(.88+.24*nap.r);
      c=mix(c,c*vec3(.3,.21,.16),pore*.85);
      c*=1.-.35*small;
      relief=-.02*pore-.004*small; rough_=.28; wavy=.14;
      float burnt=smoothstep(.35,.75,worn+.5*(tuft.r-.5)+.25*(nap.r-.5));
      c=mix(c,mix(c*.35,vec3(.012,.011,.013),smoothstep(.45,.9,worn+.3*(nap.b-.4))),burnt);
    }else if(K==Scale){
      // A scale of a cone: dark and woody within, and at its end a shield, grey and honey, with a knob.
      soft=.15; shine=.09; tight=10.; napped=.15;
      vec4 fibre=fleece(vec3(Q.x*2.2,Q.y*2.2,Q.z*2.2),M);
      float out_=smoothstep(.45,.95,worn);
      c=mix(lin(A)*.62,mix(lin(B),lin(C),smoothstep(.3,.75,tuft.r)),out_)*(.62+.6*fibre.r)*(.86+.28*nap.r);
      c*=1.-.35*vein; relief=.004*vein; rough_=.3; wavy=.16;
    }else if(K==Shelled){
      float k=sat(worn);
      if(k<.5){
        // Chalk, a hair thick, with pores in it and freckles on it, and the sun comes through.
        soft=.7; shine=.09; tight=9.; napped=.06;
        c*=.93+.1*tuft.r;
        float pore=smoothstep(.62,.8,nap.g)*fine, spot_=smoothstep(.63,.7,tuft.g+.22*(nap.r-.5))+smoothstep(.7,.76,nap.b+.2*(tuft.b-.5));
        c*=1.-.16*pore; c=mix(c,c*vec3(.62,.42,.28),.55*sat(spot_)*(1.-second));
        relief=-.002*pore; rough_=.06; wavy=.05;
        float crack=exp(-sq(seam/.006))*(1.-second);
        c*=1.-.6*crack; relief-=.004*crack;
        passes=.42; passed=c*vec3(1.2,.78,.45);
      }else{
        // Thin horn over chalk: it has grown, a line a week, and it shines where it has not been rubbed.
        soft=.5; shine=1.; tight=40.; mirror_=.5;
        float week=W.y*34.+2.*tuft.r, line_=.5+.5*sin(week*6.2832/3.)*.6+.4*sin(week*2.7), s=clear(.03,px);
        c*=(.9+.16*line_*s)*(.9+.16*tuft.r);
        relief=.0012*line_*s; wavy=.05;
        if(marks_.z>15.){
          // Five bands along it, dark brown, the middle ones broader; they do not quite go into the seam.
          float a=marks_.z-20., r=length(W.xz), b=0.;
          for(int i=0;i<5;i++){ float at_=-.95+.47*float(i)+(i==4?.1:0.), wide=i==2||i==3?.15:i==1?.11:.06, d=abs(a-at_), e=max(fwidth(a),.02); b=max(b,1.-smoothstep(wide-e,wide+e,d+.03*(tuft.r-.5))); }
          c=mix(c,lin(C)*(.8+.4*tuft.r)*(.9+.2*line_*s),b*smoothstep(.012,.05,r)); third=b;
        }
        float rub=smoothstep(.55,.8,tuft.b+.2*(nap.r-.5));
        c=mix(c,vec3(bright(c))*vec3(1.1,1.03,.9)+.06,.45*rub); glint=1.-.7*rub;
        passes=.3*(1.-.75*third); passed=c*vec3(1.2,.85,.4);
      }
    }else if(K==Felted){
      // Real felt: fleece that has been boiled, pressed and brushed. No thread in it, only hairs, every way; dust lies on it, and at its edges it is thin.
      soft=.45; napped=1.05; shine=.015; tight=7.;
      vec4 hair=brushed(flatten(lies_,M)*2.7,px*2.7), hair2=brushed(flatten(lies_.zxy,M.zxy)*2.1+.4,px*2.1);
      float h=max(hair.r,hair2.r);
      c*=.7+.42*tuft.r*.6+.42*h*fine+.2*(1.-fine);
      c=mix(c,c*1.8+.03,smoothstep(.78,.96,h)*.55*fine);
      vec3 g=vec3(hair.rgb+hair2.rgb-1.); n=normalize(n+(g-n*dot(g,n))*.24*(.3+.7*fine));
      float rub=sat(worn*1.3-.35+.8*(tuft.g-.4));
      c=mix(c,vec3(bright(c))*vec3(1.3,1.2,1.)+.02,.55*rub);
      c=mix(c,vec3(.36,.3,.22)*(.7+.5*nap.r),.2*smoothstep(.3,.95,M.y)*smoothstep(.4,.7,tuft.b));
      if(abs(seam)<.2){
        // Sewn round by hand, in wool.
        float l=length(vec2(atan(W.z,W.x+1e-5)*max(length(W.xz),.05),0.)), t=atan(W.z,W.x+1e-5)*max(length(W.xz),.05)/.085, u=fract(t)-.5, o=sq(u/.3)+sq(seam/.016), s=clear(.03,px);
        c=mix(c*(1.-.4*(1.-smoothstep(1.,2.2,o))*s),lin(C)*(.6+.5*sqrt(max(1.-o,0.))),(1.-smoothstep(.8,1.05,o))*s);
        relief+=.012*sqrt(max(1.-o,0.))*s;
      }
    }else if(K==Hatfeather){
      soft=.4; shine=.2; tight=10.; napped=.5;
      if(worn>.5){ c*=.85+.2*nap.r; shine=.5; tight=30.; }
      else{
        // Barbs, laid side by side from the shaft outwards and forwards, hooked into one another; where one has let go there is a slit.
        float x=abs(W.x), t=(W.y-x*.9)/.017, id=floor(t), f=abs(fract(t)-.5)*2., s=1.-smoothstep(.3,.9,fwidth(t));
        c*=mix(.86,.5+.62*(1.-f*f),s)*(.86+.28*hash(vec2(id,step(0.,W.x))));
        relief=.004*(1.-f*f)*s;
        shine=.35; passes=.5; passed=c*1.1;
      }
    }else if(K==Rind){
      float k=smoothstep(.4,.6,worn);
      // Hard cheese two winters old: dense, ivory, moist where it was cut, with grains of salt in it; and round it a rind that was washed every week.
      soft=mix(.8,.2,k); shine=mix(.22,.05,k); tight=mix(18.,8.,k); mirror_=mix(.12,0.,k);
      float crystal=smoothstep(.77,.86,nap.b)*fine;
      vec3 paste=c*(.92+.13*tuft.r); paste=mix(paste,vec3(.95,.9,.78),.55*crystal);
      paste*=1.-.2*smoothstep(.6,.8,brushed(flatten(lies_,M)*.8,px).g);
      vec2 q=flatten(lies_,M)/.05;
      float cloth_=.5+.25*sin(q.x*6.2832)+.25*sin(q.y*6.2832), s=clear(.05,px);
      vec3 bark_=lin(C)*(.6+.55*tuft.r)*(.86+.25*nap.r)*(.85+.25*cloth_*s);
      bark_=mix(bark_,vec3(.42,.38,.3),.45*smoothstep(.55,.78,tuft.b));
      c=mix(paste,bark_,k); relief=mix(-.004*vein,.003*cloth_*s,k); rough_=mix(.09,.3,k); wavy=mix(.1,.22,k);
      passes=.14*(1.-k); passed=c*vec3(1.1,.8,.4);
    }else{
      // Fluff of a dandelion, silk of a seed: next to nothing, and it takes all the light there is.
      soft=1.; shine=.3; tight=12.; napped=.7; passes=1.; passed=c*vec3(1.25,1.15,.95);
      c*=.9+.2*nap.r; open=max(open,.7);
    }
#endif
`

/** After the light has fallen on it (toys.ts): what of the sun and of the sky comes through it from behind. */
export const FINERY_LIGHT = `
#if AS_ALP
  if(passes>0.){
    // Its own back wall does not stand in the way: that is as thin as itself.
    float in_=sunbeam(P+key*.7,key), into=max(dot(way,key),0.), i2=into*into;
    lit+=(glow*in_*(max(-l*.82+.18,0.)*(.7+2.1*i2*i2)+.1)+shade*.22*r.a)*passed*passes;
  }
#endif
`

