// 1985: the finished picture, small, in the sixteen colours the machine has, and then blown up to big square pixels.
import { hex } from '../../deadwatch/ending/mesh'

/** About how many rows of pixels it has; upright, how many columns: with 83 of those nobody could read anything on a phone. */
export const ROWS = 150

// A home computer that nobody ever built: gold and green enough for a prairie, and one red for the cheese.
export const COLOURS = [0x17111f, 0xfdf6e0, 0x2c2f8c, 0x4a7ee0, 0x9ad8f2, 0x1d6a3c, 0x58ac3e, 0xbfdd58, 0xf8da4e, 0xeb8c30, 0xb0532a, 0x4b2a2d,
  0xd23a36, 0xf19c97, 0x5f5a80, 0x9a94a2].map(hex)
const float = (n: number) => n.toFixed(4)

/**
 * For each pixel the two colours that mix to it best, in quarters, and of the two the one that the pattern says here. The
 * pattern belongs to the screen: it stands still and the world goes by behind it. He is hardly mixed at all: a sprite.
 */
export const OLD_COLOURS = `
in vec2 uv;
uniform sampler2D layer;
out vec4 color;
const vec3 PAINT[16]=vec3[16](${COLOURS.map((c) => `vec3(${c.map(float).join()})`).join()});
float off(vec3 d){ float l=dot(d,vec3(.3,.59,.11)); return dot(d*d,vec3(.3,.42,.28))+l*l*1.1; }
/** Its hue alone, however dark it is. */
vec3 hue(vec3 c){ return c/max(length(c),.08); }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec4 all_=texelFetch(layer,p,0);
  vec3 c=all_.rgb;
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16);
  c=clamp((c-.5)*1.08+.5,0.,1.);
  float best=9., part=0.;
  vec3 his=hue(c);
  int a=0,b=0;
  for(int i=0;i<16;i++) for(int j=i;j<16;j++){
    vec3 d=PAINT[j]-PAINT[i];
    float l=dot(d,d), t=l>0.?clamp(dot(c-PAINT[i],d)/l,0.,1.):0.;
    t=floor(t*4.+.5)*.25;
    float mixed=t*(1.-t)*(1.+all_.a*7.);
    // Two that are far apart make a pattern one sees before one sees the colour.
    // In the shade a brown mouse is still brown, and not as red as his cheese.
    vec3 turn=his-hue(PAINT[i]+d*t);
    float e=off(c-PAINT[i]-d*t)+mixed*(off(d)*.22+.006)+dot(turn,turn)*.09;
    if(e<best){ best=e; part=t; a=i; b=j; }
  }
  int q=(p.x&1)+(p.y&1)*2;
  float level=q==0?.125:q==1?.625:q==2?.875:.375;
  color=vec4(part>level?PAINT[b]:PAINT[a],1.);
}`

/** One pixel of it is \`pixel\` of the canvas's to a side; the tube leaves a thin gap from row to row. */
export const OLD_SCREEN = `
in vec2 uv;
uniform sampler2D layer;
uniform float pixel;
out vec4 color;
void main(){
  vec2 p=gl_FragCoord.xy/pixel;
  vec3 c=texelFetch(layer,ivec2(p),0).rgb;
  float gap=pixel>2.5?1.-.1*step(fract(p.y),1.01/pixel):1.;
  color=vec4(c*gap,1.);
}`
