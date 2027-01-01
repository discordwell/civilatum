// What the hats of the alp are of (alp/hats/), as branches of the program for everybody from the workshop (toys.ts), as the island's are (stuffs.ts): what has grown, been laid, been forged or been lost. Only the alp's own program has them, the island's does not get longer by a word.
// Here colours run into one another: the second paint lies where `patch` goes from 1 down to 0, the third where `band` does. `seam` is metres to a vein, a groove, a crack. And `worn` is:
//
//   petal    how thick, 0 a breath to 1; 2 the bellflower's, -1 a flamed tulip's   greens   the same: 0 a leaf, 1 a stalk or a pea
//   nut      how polished, 0 to 1; -1 a cup, -2 a walnut (second paint: where it is gnawed, third: its furrows)    mushroom 0 its skin, 1 crumbs of what it grew in, -1 gills
//   berry    how ripe: under 0 it has no pips      silver   how black it has gone, 0 to 1; its dimples where `band` is under 1
//   brass    how black, 0 to 1                     cork     how burnt, 0 to 1
//   scale    how weathered, 0 to 1; -1 the core            shelled  0 an egg, 1 a snail's house; `band` over 15: with five bands, W.xz goes round its tube
//   felted   how rubbed, 0 to 1; -1 a ribbon                    plume    1 its barbs, -1 its shaft, -0.3 its down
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
/** Hills and hollows, 0 to 1, about one to a unit. */
float lumps_(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
/** Dimples set close: x round, y up, in dimples. How far from the middle of the nearest, 0 to about .6. */
float dimpled(vec2 q){ q.x+=.5*mod(floor(q.y),2.); return length((fract(q)-.5)*vec2(1.,.9)); }
#endif
`

/** Its names there: c the colour as light, n, open, soft, shine, tight, mirror_, napped, glint, metal_, dull, own_, relief, rough_, wavy; W, Q, M, px, fine, nap, tuft, worn, seam, A, B, C, marks_. */
export const FINERY = `
#if AS_ALP
  }else if(K>=Petal&&K<=Fluff){
    float second=sat(1.-marks_.x), third=K==Fluff?0.:sat(1.-marks_.z), vein=K==Nut?0.:exp(-sq(seam/.012));
    c=mix(mix(la_,lb_,second),lc_,third);
    if(K==Petal&&worn>1.5){
      // The bellflower: its folds, the ribs of its five lobes, veins that branch; pale at its mouth, white at its very edge. W.y goes from there, 0, to its foot, 1. (Codex)
      soft=.76; shine=.075; tight=14.; napped=.16;
      float h=W.y, b=atan(-W.z,-W.x+1e-5);
      float lobe=cos(5.*b), rib=exp(-sq(sin(2.5*b)/.095));
      float mouth=1.-smoothstep(.01,.42,h), neck=smoothstep(.56,1.,h);
      float folds=cos(15.*b+1.1*h)+.42*cos(25.*b-.8*h);
      float thread_=sin(75.*b+3.*h+1.4*tuft.r)+.4*sin(125.*b+4.*tuft.r);
      float fan=10.*b+.95*sin(5.*b)*h+.18*tuft.r;
      float vein=exp(-sq(sin(fan)/.145))*fine;
      float branch=exp(-sq(sin(2.*fan+.82*sin(5.*b)*sin(10.*h+.5)+.22*nap.r)/.121))*fine;
      c*=mix(vec3(.55,.76,1.02),vec3(1.23,1.47,1.14),mouth);
      c*=1.+.22*lobe+.078*folds+.054*thread_*fine+.19*(tuft.r-.5);
      c=mix(c,vec3(.45,.39,.85),.29*neck+.26*rib+.15*vein+.093*branch);
      c=mix(c,vec3(.58,.56,1.),.52*(1.-smoothstep(0.,.028,h+.009*(nap.r-.5))));
      relief=(.0017*folds+.00031*thread_*fine+.0014*rib+.0007*vein)*1.; rough_=.051;
      open*=1.-.32*neck*neck;
      passes=.79+.18*mouth-.2*neck;
      passed=c*vec3(1.15,.99,1.37)*(.88+.25*mouth-.2*rib);
    }else if(K==Petal){
      if(worn<0.){
        // A flamed tulip: ivory, and up the middle of each petal a crimson flame that runs out in feathers to its edge. seam is how far from that middle.
        float u=seam/(.1+.3*smoothstep(0.,.55,W.y)), v=W.y;
        float feather=lumps_(vec2(seam*34.+5.*lumps_(vec2(v*3.,seam*9.)),v*2.6-seam*5.)+float(third>.5)*3.), fine_=lumps_(vec2(seam*90.,v*3.4-seam*9.)+7.);
        float flame=smoothstep(.34,.62,(1.05-u)*.62+.55*(feather-.42)+.22*(fine_-.5)+.18*(1.-smoothstep(.2,.75,v)));
        c=mix(lb_*(.9+.14*tuft.r),la_*(.8+.45*feather),flame*(1.-.0*third));
        c=mix(c,lc_,third); vein*=.35;
      }
      // So thin that one sees the sun through it, with fine veins from its foot to its edge, and a bloom on it like velvet.
      soft=.55; shine=.12; tight=12.; napped=.4;
      vec4 along=brushed(vec2(atan(W.z,W.x+1e-5)*2.6+W.x*.3,W.y*.16),px*2.);
      c*=.86+.2*along.r*fine+.1*(1.-fine)+.1*tuft.r;
      c*=1.-.3*vein*fine;
      relief=.004*(along.g-.5)*fine-.003*vein; wavy=.06;
      passes=mix(.8,.12,worn<0.?.35:sat(worn))*(1.-.45*vein); passed=mix(deeper(c)*.62,vec3(bright(c)),.1);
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
      if(worn<-1.5){
        // A walnut, its point up: furrows that wander all over it, black at their ground (the deep ones are in its net, the fine ones here); between them it is round. And over it goes the seam of its two halves, a pale ridge with a ditch on both sides.
        vec2 w=vec2(atan(Q.z,-Q.x+1e-5)*1.9,Q.y*3.1);
        w+=.8*(vec2(lumps_(w*1.3+3.),lumps_(w*1.3+17.))-.5);
        float g1=abs(lumps_(w*vec2(1.1,1.35))*2.-1.), g2=abs(lumps_(w*vec2(1.9,2.2)+11.)*2.-1.), high=min(g1,g2*1.1+.05), s=clear(.05,px), ditch=max(.5*(1.-smoothstep(.02,.15,high)),third);
        float ridge=1.-smoothstep(.032,.05,seam), along_=smoothstep(.042,.058,seam)*(1.-smoothstep(.1,.16,seam));
        // From so far that he is small in the picture (its height where he is, in metres) furrows and seam step back: one brown nut with a point. All of them as small as a stamp it had been his hair, and with the seam alone the house of a snail (twenty strangers, 2027-01-01).
        float afar=smoothstep(4.2,7.,2.*far*tan(film.w*.5));
        ditch=max(ditch*(1.-ridge)*(1.-.85*afar),along_*(1.-.8*afar));
        relief=.02*smoothstep(0.,.5,high)*s+.03*ridge-.03*along_+.004*(tuft.r-.5)+.002*nap.g*fine;
        c=mix(la_*mix(.9,1.2,smoothstep(.2,.8,high)),lb_,.6*ridge*(1.-.75*afar))*(.82+.26*tuft.r)*(.9+.2*nap.r);
        c=mix(c,lc_*(.7+.5*nap.r),ditch*.9*max(s,max(third*(1.-.85*afar),along_))); open*=1.-.5*ditch;
        // Where it has been gnawed open: bare wood, pale, with the marks of the teeth.
        c=mix(c,lb_*(.8+.25*nap.r+.15*tuft.r),second);
        seam=9.; shine=.1*(1.-ditch)*(1.-second); tight=12.; mirror_=0.; rough_=.3; wavy=.12; napped=.03; soft=.4;
      }else if(worn<-.5){
        // The cup of an acorn: rows of small scales from the stalk to the rim, each lying over the next one down and pressed flat, grey hairs on them; seam counts the rows.
        float U=atan(W.z,W.x+1e-5)*26./6.2832, V=seam, s=1.-smoothstep(.25,.7,max(fwidth(U),fwidth(V)));
        float i=floor(V), f=V-i, x1=fract(U+.5*mod(i,2.))-.5, end_=.98-1.5*x1*x1-.5*abs(x1);
        bool over=f<end_;
        float x=over?x1:fract(U+.5*mod(i+1.,2.))-.5, e=over?end_-f:f-end_;
        float lip_=over?exp(-e/.12):0., deep_=over?0.:exp(-e/.2), ridge=1.-smoothstep(0.,.4,abs(x));
        n=normalize(n-slope((over?.55+1.2*lip_:-.8*deep_)*dFdx(V)-2.2*x*dFdx(U),(over?.55+1.2*lip_:-.8*deep_)*dFdy(V)-2.2*x*dFdy(U))*.05*s);
        c=mix(c,lb_*(.8+.3*nap.r),.55*lip_*s); c*=1.-(.62*deep_-.12*ridge)*s; open*=1.-.5*deep_*s; seam=9.;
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
      soft=1.; shine=worn<0.?.9:.62; tight=worn<0.?58.:30.; mirror_=worn<0.?.45:.2; wavy=.09;
      c*=.86+.2*tuft.r;
      if(worn>=0.){
        float r=max(length(W.xz),.03), a=atan(W.z,W.x+1e-5), v=W.y*8.2, row=floor(v), u=a*15./6.2832+.5*mod(row,2.);
        vec2 f=vec2(fract(u)-.5,fract(v)-.5), m=vec2(f.x*6.2832*r/15.,f.y/8.2); // metres from the middle of it
        float d=length(m*vec2(1.25,.95)), hollow=exp(-sq(d/.034)), s=clear(.09,px);
        relief=-.034*hollow*s;
        c*=(1.-.5*hollow*s)*(.82+.3*tuft.g); open*=1.-.35*hollow*s; c+=la_*.12*smoothstep(.03,.06,d)*s;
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
      vec3 bare=ag?vec3(.86,.85,.83):la_;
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
      // A scale of a cone, W.x across it, -1 to 1, W.y out along it, 0 to 1: dark and woody within, and at its end a shield with a keel and a knob, grey where the weather has been at it. (Codex)
      soft=.21; shine=.065; tight=17.; napped=.17;
      if(worn<0.){
        c*=.72+.38*nap.r; rough_=.33;
      }else{
        float t=W.y, x=W.x, out_=1.-smoothstep(-.3,.4,W.z);
        float line_=t-.804+.016*(nap.r-.5)+.024*(tuft.r-.5);
        float tip=smoothstep(.646,.747,t+.056*(nap.r-.5)+.065*abs(x));
        float keel=exp(-sq(line_/.026));
        float umbo=length(vec2(x*1.19,line_*6.9))+.055*(nap.r-.5);
        float boss=(1.-smoothstep(.116,.24,umbo))*out_;
        float wood=brushed(vec2(x*(.32-.11*abs(line_))+.034*sin(t*5.+worn*4.),t*.15)+worn*.7,px*2.4).r;
        float crack=smoothstep(.61,.84,wood+.19*nap.r)*fine;
        float age=sat(.19+.53*worn+.68*(tuft.r-.5)+.4*(nap.g-.49));
        c*=.31+.68*smoothstep(.23,.84,t);
        c*=.57+.52*wood+.29*nap.r;
        vec3 dry=mix(vec3(.143,.058,.024),vec3(.43,.273,.152),age);
        c=mix(c,dry*(.47+.58*wood+.38*nap.r),tip*out_*.83);
        c*=1.-.53*crack+.34*keel*out_;
        c*=.71+.29*out_;
        c=mix(c,vec3(.072,.028,.014)*(.55+nap.r),boss*.89);
        c+=vec3(.088,.062,.035)*exp(-sq((umbo-.245)/.054))*out_;
        float fray=smoothstep(.921,.994,t+.061*(nap.r-.5));
        c=mix(c,vec3(.411,.32,.229)*(.45+.86*nap.r),fray*(.37+.38*age));
        open*=.27+.73*smoothstep(.21,.77,t);
        relief=.0037*keel*out_-.0025*crack+.003*boss; rough_=.39; wavy=.16;
        glint=.5+.5*tip;
      }
    }else if(K==Shelled){
      float k=sat(worn);
      if(k<.5){
        // Chalk, a hair thick, with pores in it and freckles on it, and the sun comes through.
        soft=.7; shine=.09; tight=9.; napped=.06;
        c*=.93+.1*tuft.r;
        float pore=smoothstep(.62,.8,nap.g)*fine, spot_=0.;
        // Freckles, large and small, more of them towards the blunt end.
        for(int i=0;i<2;i++){ vec2 q=flatten(lies_,M)*(i==0?11.:24.)+float(i)*5.3, id=floor(q), h2=vec2(hash(id),hash(id+9.)); float r_=.1+.24*hash(id+4.); spot_=max(spot_,(1.-smoothstep(r_*.7,r_,length(fract(q)-.5-.5*(h2-.5))))*step(.52,hash(id+2.))*clear(i==0?.09:.04,px)); }
        c*=1.-.16*pore; c=mix(c,c*vec3(.55,.34,.22),.62*spot_*(1.-second));
        relief=-.002*pore; rough_=.06; wavy=.05;
        float crack=exp(-sq(seam/.009))*(1.-second);
        c*=1.-.78*crack; relief-=.006*crack;
        passes=.42; passed=c*vec3(1.2,.78,.45);
      }else{
        // Thin horn over chalk: it has grown, a line a week, and it shines where it has not been rubbed.
        soft=.5; shine=1.; tight=40.; mirror_=.5;
        float week=W.y*34.+2.*tuft.r, line_=.5+.5*sin(week*6.2832/3.)*.6+.4*sin(week*2.7), s=clear(.03,px);
        c*=(.9+.16*line_*s)*(.9+.16*tuft.r);
        relief=.0012*line_*s; wavy=.05;
        if(marks_.z>15.){
          // Five bands along it, dark brown, the middle ones broader; they do not quite go into the seam.
          float a=atan(W.z,W.x+1e-5), r=length(W.xz), b=0.;
          for(int i=0;i<5;i++){ float at_=-.95+.47*float(i)+(i==4?.1:0.), wide=i==2||i==3?.15:i==1?.11:.06, d=abs(a-at_), e=max(fwidth(a),.02); b=max(b,1.-smoothstep(wide-e,wide+e,d+.03*(tuft.r-.5))); }
          c=mix(c,lc_*(.8+.4*tuft.r)*(.9+.2*line_*s),b*smoothstep(.012,.05,r)); third=b;
        }
        float rub=smoothstep(.55,.8,tuft.b+.2*(nap.r-.5));
        c=mix(c,vec3(bright(c))*vec3(1.1,1.03,.9)+.06,.45*rub); glint=1.-.7*rub;
        passes=.3*(1.-.75*third); passed=c*vec3(1.2,.85,.4);
      }
    }else if(K==Felted){
      // Fleece that has been boiled, pressed and brushed, no thread in it, only hairs; and the ribbon round it. (Codex)
      if(worn<0.){
        // The ribs of grosgrain run across the ribbon. Two fine rows of backstitch.
        float a=atan(W.z,W.x+1e-5), rib=cos(302.*a)*clear(.012,px);
        float h=abs(W.y-.208), seam_=exp(-sq((h-.076)/.0042));
        float thread_=smoothstep(-.7,.05,cos(80.*a))*seam_*clear(.023,px);
        c*=.84+.26*tuft.r+.095*rib+.103*(nap.r-.5);
        c=mix(c,vec3(.46,.244,.085),.74*thread_);
        float pin=exp(-sq((cos(a)+.727)*5.)-sq((sin(a)+.686)*5.)-sq((W.y-.265)/.093));
        c*=1.-.59*pin;
        relief=.00045*rib+.0019*thread_-.0017*seam_;
        napped=.24; soft=.51; shine=.13; tight=13.; rough_=.12;
      }else{
        // Compressed wool. Pale individual hairs survive on the turned brim.
        float lie=tuft.r+.34*tuft.b-.61;
        float hair=smoothstep(.62,.91,nap.r+.13*tuft.g)*fine;
        float thin=sat(worn+.17*(tuft.g-.5));
        c*=.72+.47*nap.r+.43*lie;
        c=mix(c,c*1.38+vec3(.044,.041,.023),thin*.74+.32*hair);
        c*=.9+.23*(1.-sat(dot(n,-way)));
        float r_=length(W.xz), a=atan(W.z,W.x+1e-5);
        float bound=smoothstep(.924,.933,r_);
        float stitch=exp(-sq((r_-.946)/.0046))*smoothstep(-.48,-.08,cos(132.*a))*clear(.021,px);
        float crease=exp(-sq((r_-.927)/.006));
        c*=1.-.32*bound-.24*crease;
        c+=vec3(.075,.086,.047)*stitch;
        relief=.0017*stitch-.0027*crease;
        open*=1.-.39*exp(-sq((W.y-.096)/.046)-sq((r_-.614)/.07))-.24*exp(-sq((W.y-.302)/.028));
        napped=(.95-.47*thin)*(1.-.46*bound); soft=.58; rough_=.36; wavy=.085;
      }
    }else if(K==Hatfeather){
      // A feather of a jay's wing: barbs that hook into one another, on its outer side blue and black in bars and white where a bar ends, brown within, down at its foot. W.y is how far along it, W.x across, -1 to 1. (The second hand's: Codex, 2026-12-31.)
      if(worn<0.){
        napped=.49; soft=.52; shine=.13; tight=21.;
        c*=.76+.29*nap.r;
        if(worn>-.6) c*=vec3(.62,.53,.46);
        passes=.32; passed=c;
      }else{
        float t=W.y, x=W.x, u=abs(x);
        float blue=smoothstep(-.06,.06,x);
        float barb=sin(t*716.+2.2*u+.66*tuft.r);
        float seen=clear(.014,px), split_=smoothstep(.53,1.,barb)*seen;
        float bar=t*10.4+.13*sin(t*13.)+.125*u+.051*tuft.r+.022*nap.r+.032*barb*seen;
        float dark_=1.-smoothstep(.102,.221,abs(fract(bar)-.5));
        float pale=exp(-sq((fract(bar)-.255)/.12));
        vec3 sky_=mix(vec3(.018,.123,.248),vec3(.141,.56,.79),sat(.27+.41*u+.33*pale));
        sky_=mix(sky_,vec3(.39,.71,.81),.69*pale);
        vec3 inner=mix(vec3(.082,.057,.041),vec3(.39,.31,.22),.72*u);
        inner+=vec3(.171,.137,.094)*smoothstep(.79,.99,u+.09*(nap.r-.5));
        c=mix(inner,sky_,blue);
        c=mix(c,vec3(.012,.018,.022),dark_*(.54+.43*blue));
        c=mix(c,vec3(.031,.021,.017),smoothstep(.799,.872,t+.017*u));
        c=mix(c,vec3(.78,.68,.47),smoothstep(.914,.95,t-.034*u));
        c=mix(c,vec3(.36,.245,.139),1.-smoothstep(.09,.29,t));
        float down=1.-smoothstep(.074,.239,t+.037*(nap.r-.5));
        c=mix(c,vec3(.37,.278,.196)*(.7+.48*nap.r),down*.74);
        c*=(.86+.26*nap.r)*(1.-.26*split_+.079*barb*seen);
        relief=.00073*barb*seen; napped=.56+.42*down; soft=.58;
        shine=.19; tight=22.; mirror_=.12; rough_=.12;
        passes=.32+.28*u;
        passed=c*vec3(1.15,1.1,.96);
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
      vec3 bark_=lc_*(.6+.55*tuft.r)*(.86+.25*nap.r)*(.85+.25*cloth_*s);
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
    float into=max(dot(way,key),0.), i2=into*into;
    lit+=(glow*beyond_*(max(-l*.82+.18,0.)*(.7+2.1*i2*i2)+.1)+shade*.22*r.a)*passed*passes;
  }
  // Against the sun every bump of a walnut counted as an edge of it, and it stood there with icing on.
  if(K==Nut&&worn<-1.5) lies.x*=8.;
  if(K==Silver||K==Brass){
    // Metal is what it mirrors: the sky above, the dark line of the wood at its foot, the meadow below, and the sun as a broad stroke. In the shade of the sky alone it had looked like plaster.
    vec3 to_=reflect(way,n);
    float up_=to_.y+.12*(tuft.r-.5), s_=max(dot(to_,key),0.);
    vec3 round_=mix((glow*.13*sun+shade*.1)*vec3(.62,.72,.3),over_sky,smoothstep(-.1,.12,up_));
    round_*=1.-.72*exp(-sq((up_+.03)/.1));
    round_+=glow*(2.6*pow(s_,26.)+.5*pow(s_,5.))*(.3+.7*sun);
    lit=mix(lit*.4,c*round_*(.55+.6*r.a)*1.25,.75*glint+.1);
  }
#endif
`

