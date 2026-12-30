// A face catches the light along a rolled edge. In the middle the little things show up:
// a fibre in the paper, a scuff, the join of the two halves of a mould.
import { FIBRE, NAP } from './marks'

export const MATTER = `
vec3 nap(vec2 q){ return texture(marks,vec3(q,${NAP}.)).rgb-.5; }
vec3 threads(vec2 q){ return texture(marks,vec3(q,${FIBRE}.)).rgb; }
vec3 relief(vec3 n, vec2 bump){
  vec3 a=abs(n);
  vec3 v=a.y>.62?vec3(bump.x,0.,bump.y):a.x>a.z?vec3(0.,-bump.y,bump.x):vec3(bump.x,-bump.y,0.);
  return unit(n+v-n*dot(v,n));
}
void textureOf(float k, vec2 q, vec3 p, float edge, vec3 across, float px,
               inout vec3 c, inout vec3 n, inout float gloss){
  float close=1.-smoothstep(.017,.082,px);
  if(k==GLASS||k==STUDS||k==METAL) gloss=k==STUDS?.32:1.;
  if(k==MATT) gloss=.065;
  if(k==WOOD) gloss=.14;
  if(k==ROAD) {
    gloss=.05;
    float blue=smoothstep(.015,.09,c.b-c.r);
    c=mix(c,vec3(dot(c,GREY3))*vec3(1.07,1.,.969),blue);
  }
  if(k==STUDS) c*=vec3(.974,.864,.743);
  if(k==CHEESE) gloss=.18;
  if(k==LEAVES) c*=vec3(.89,.94,.95);
  if(lens.w<.5||close<.01) return;
  vec3 speck=nap(q/2.7);
  vec3 stain=blots(q/4.8)-.5;
  vec3 hair=threads(q/1.64);
  float fibre=hair.g-hair.r;
  float fine=1.-smoothstep(.005,.024,px);
  float rough=.048, grain=.12, dust=.085;
  bool plastic=k==GLOSS||k==STUDS;
  if(k==LEAVES||k==GRASS){
    vec3 tufts=nap(q/6.7+stain.xy*.025);
    if(k==LEAVES){
      speck=mix(speck,nap(p.xy/2.7),.54);
      tufts=mix(tufts,nap(p.yz/6.7),.55);
    }
    speck=speck*.7+tufts*.65;
    grain=.28;
    dust=.34;
    rough=k==LEAVES?.66:.29;
    c*=mix(vec3(.91,.95,1.),vec3(1.12,1.04,.93),smoothstep(-.32,.29,stain.x+speck.b));
  }else if(k==WOOD){
    float ring=sin(133.*q.y+7.*stain.x+2.2*stain.z)*fine;
    float grain_=blots(q*vec2(.37,3.9)).g-.5;
    c*=1.+(.08*ring+.29*grain_+.13*stain.x)*close;
    speck.y+=ring*.5;
    rough=.14;
    grain=.15;
  }else if(k==CARD||k==PAPER){
    float flute=sin(q.y*105.8+stain.y*.53);
    speck.y+=k==CARD?flute*(1.-smoothstep(.012,.035,px))*.65:0.;
    c*=1.+close*(.31*fibre+.15*stain.y+.14*hair.b);
    grain=.16;
    rough=.14;
  }else if(k==CLOTH||k==FUR){
    vec2 weave=sin(q*224.);
    speck.xy+=weave.yx*weave*vec2(1.,-1.)*fine*.62;
    c*=1.+(.14*fibre+.115*weave.x*weave.y*fine)*close;
    grain=.24;
    rough=.25;
  }else if(k==ROAD||k==DIRT||k==STONE||k==SAND){
    speck+=nap(q/6.1)*.42;
    float sand=k==SAND?1.:0.;
    c*=1.+(.14*stain.y+.06*fibre)*close;
    grain=.32-sand*.12;
    rough=.37-sand*.21;
    gloss+=sand*1.5*smoothstep(.26,.52,speck.b)*fine;
  }else if(k==METAL){
    float brush=nap(q*vec2(.35,3.4)).b;
    c*=1.+.27*brush*close;
    speck.y+=brush;
    rough=.09;
  }else if(plastic||k==MATT||k==GLASS){
    float scratch=hair.b+.3*hair.r;
    c*=1.+(.072*fibre+.15*scratch+.112*stain.y)*close;
    gloss*=1.+(.35*stain.r-.72*scratch)*close;
    if(plastic){
      float seam=(1.-smoothstep(.002,.009+px,abs(fract(q.y*.5+.17)-.5)))*fine;
      c*=1.-seam*.065;
      speck.y+=seam;
    }
  }else if(k==CHEESE){
    speck+=nap(q/.96)*.72;
    grain=.11;
    dust=.06;
    rough=.072;
  }
  c*=1.+close*(grain*(speck.b+.055)+dust*stain.r);
  if(k==LEAVES) n=unit(n+vec3(speck.xy,speck.z-.1)*rough*close);
  else n=relief(n,speck.xy*rough*close);
  if(k==STUDS){
    vec2 at=fract(q)-.5;
    float r=length(at);
    float edge=(1.-smoothstep(.004,.038+px,abs(r-.292)))*(1.-smoothstep(.048,.19,fwidth(r)));
    n=relief(n,at*edge*close*3.4);
    c*=1.-.23*close*exp(-abs(r-.335)*24.);
  }
  if(edge<.12){
    float width=k==CARD||k==PAPER?.022:.042;
    float roll=1.-smoothstep(0.,width+px*.52,edge);
    n=unit(n+across*roll*close*.86);
    if(k==CARD||k==WOOD) c=mix(c,vec3(1.,.82,.57),roll*close*(.44+.55*speck.b));
    gloss+=roll*.46*close;
  }
}
// The bright window of the room reflected across a curved surface.
vec3 polish(float k, vec3 c, vec3 n, vec3 way, float gloss, float sun){
  float e=clamp(abs(dot(n,way)),0.,1.);
  float rim=pow(max(1.-e,0.),3.);
  float l=dot(n,key);
  vec3 sky=linear(low)*(.34+.28*n.y);
  vec3 beam=sunshine()*sun;
  vec3 back=vec3(0.);
  if(k==LEAVES||k==FUR||k==CLOTH){
    float through=max(0.,dot(way,key));
    back+=linear(c)*sunshine()*(.07+.24*through)*max(0.,-l);
    back+=rim*rim*(sky*.15+beam*.32)*vec3(.93,1.,.72);
  }
  if(gloss<=0.) return back;
  vec3 r=reflect(way,n);
  vec3 h=unit(key-way);
  float spec=max(0.,dot(n,h));
  float bright=pow(max(spec,0.),k==METAL?48.:134.);
  float soft=pow(max(spec,0.),18.);
  float box=smoothstep(.16,.34,r.y)*(1.-smoothstep(.49,.66,r.y));
  vec3 strip=linear(low)*(.05+.12*box+.047*r.y);
  if(k==METAL||k==GLASS){
    strip*=1.9;
    back+=mix(linear(c),linear(low),.64)*(.1+.27*r.y*r.y);
  }
  if(k==GLOSS&&c.r>.7&&c.b>.32&&c.g<.5) back+=linear(c)*vec3(.45,.08,.18)*max(0.,-l);
  return back+gloss*(beam*(.072*soft+1.79*bright)+strip*(rim+.035)+beam*box*max(l,0.)*.036);
}
`
