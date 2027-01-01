// A tray of little handfuls of cotton. Made once, like the relief of the cardboard, then lit in sky.ts.
import { compiled, FULL, openTexture, pass, whole, type GL } from './gpu'

const WIDTH = 512, HEIGHT = 256

// From the back to the front. Middle (up from the bottom of the tile), and the two radii.
// Six in the foreground and six on the horizon. Leave room round them for the threads that come loose.
const HEAPS = [
  [[92, 83, 54, 39], [167, 104, 64, 66], [249, 141, 85, 85], [348, 110, 60, 51],
    [409, 78, 60, 37], [307, 86, 69, 50], [203, 79, 72, 49]],
  [[82, 117, 43, 27], [145, 96, 62, 50], [331, 164, 62, 62], [412, 148, 54, 21],
    [301, 92, 81, 59], [215, 111, 68, 46], [216, 80, 73, 45]],
  [[77, 86, 42, 27], [173, 93, 82, 55], [248, 114, 46, 43], [336, 112, 71, 73],
    [417, 98, 54, 46], [285, 77, 76, 44], [141, 82, 46, 33]],
  [[94, 103, 46, 41], [154, 129, 54, 65], [219, 154, 53, 72], [290, 136, 56, 56],
    [381, 91, 74, 37], [278, 78, 74, 43], [169, 86, 70, 54]],
  [[85, 112, 49, 43], [174, 141, 70, 71], [238, 148, 55, 57], [337, 114, 68, 63],
    [414, 80, 58, 36], [268, 95, 76, 56], [132, 84, 65, 45]],
  [[96, 96, 49, 34], [175, 101, 60, 49], [271, 120, 77, 76], [399, 102, 65, 55],
    [343, 96, 52, 51], [265, 74, 58, 38], [135, 78, 62, 33]],

  [[86, 98, 44, 30], [147, 101, 48, 45], [224, 119, 72, 65], [317, 112, 55, 42],
    [419, 80, 52, 22], [349, 81, 65, 34], [212, 77, 93, 40]],
  [[91, 92, 53, 44], [180, 112, 64, 65], [277, 99, 71, 53], [393, 132, 61, 60],
    [337, 94, 76, 53], [233, 79, 57, 40], [127, 78, 53, 36]],
  [[106, 90, 52, 37], [203, 116, 78, 59], [269, 152, 64, 62], [309, 115, 64, 54],
    [402, 86, 69, 41], [286, 84, 71, 47], [158, 78, 63, 38]],
  [[82, 82, 42, 27], [156, 97, 69, 51], [236, 90, 42, 43], [300, 97, 53, 44],
    [359, 119, 61, 55], [412, 87, 50, 36], [257, 75, 86, 36]],
  [[107, 120, 59, 62], [186, 152, 65, 74], [271, 117, 62, 55], [358, 103, 68, 44],
    [433, 89, 38, 25], [243, 76, 74, 41], [129, 86, 67, 50]],
  [[94, 101, 60, 46], [209, 129, 80, 67], [328, 126, 67, 59], [404, 96, 62, 45],
    [290, 79, 74, 46], [185, 84, 69, 48], [117, 75, 48, 29]],
] as const

/** Two that look like something, and nobody says so: a hand, and a cheese somebody has bitten into. Its bites are what is gone from it: middle and radius; the small ones are holes, and do not go through. */
const HAND = [[105, 97, 21, 21], [97, 129, 19, 19], [92, 157, 18, 18], [85, 183, 16, 16], [130, 137, 21, 21], [130, 168, 20, 20], [130, 196, 18, 18], [167, 131, 20, 20], [176, 160, 19, 19], [186, 186, 16, 16],
  [201, 118, 18, 18], [218, 141, 16, 16], [234, 160, 14, 14], [58, 110, 18, 19], [78, 99, 22, 21], [119, 88, 44, 42], [162, 86, 40, 38]].map(([x, y, a, b]) => [x! + 116, y! + 4, a!, b! * (b! < 22 ? 1.18 : 1)])
const CHEESE = [[256, 133, 88, 86], [218, 101, 52, 50], [294, 99, 52, 48], [213, 164, 52, 52], [250, 186, 50, 42], [312, 146, 40, 42]]
const BITES = [[338, 200, 52], [218, 168, 20], [203, 110, 16], [268, 96, 23], [254, 144, 13], [314, 122, 14]]
/** The great ones, one at a time in a sky: a flat foot, and on it something that has grown. */
const TOWER = [[250, 58, 200, 22], [96, 76, 56, 32], [180, 82, 78, 44], [280, 84, 86, 46], [372, 80, 68, 38], [440, 70, 44, 22], [130, 112, 54, 44], [204, 130, 62, 56], [284, 134, 68, 58], [350, 116, 54, 46],
  [196, 172, 46, 42], [246, 194, 46, 38], [296, 176, 42, 38], [154, 148, 28, 26], [336, 152, 28, 26], [222, 216, 26, 18], [398, 108, 28, 24], [90, 104, 28, 24]]
const LEAN = [[262, 56, 208, 18], [70, 66, 46, 18], [140, 74, 64, 28], [216, 84, 72, 40], [300, 92, 80, 50], [384, 88, 72, 44], [446, 74, 40, 24], [262, 126, 56, 46], [332, 148, 64, 56], [394, 132, 52, 46],
  [318, 190, 48, 40], [366, 184, 42, 36], [274, 164, 34, 30], [420, 110, 34, 30], [180, 108, 38, 30], [346, 214, 28, 20]]
const TWINS = [[256, 58, 200, 20], [92, 78, 58, 34], [164, 92, 66, 48], [240, 84, 70, 38], [322, 94, 72, 48], [404, 80, 64, 36], [454, 70, 36, 18], [150, 134, 52, 44], [178, 166, 40, 34], [128, 112, 40, 34],
  [326, 142, 56, 48], [366, 122, 44, 38], [300, 112, 40, 32], [338, 180, 36, 30], [196, 140, 32, 28]]
/** The banks over the horizon. Each is two tiles long, and its wool runs on from one into the other. */
const BANK = [[300, 64, 190, 20], [620, 64, 220, 22], [840, 62, 130, 16], [60, 70, 46, 16], [130, 80, 70, 32], [215, 88, 78, 44], [300, 84, 80, 38], [385, 78, 84, 32], [470, 82, 80, 38], [560, 90, 84, 48], [650, 98, 86, 58],
  [740, 92, 84, 48], [830, 82, 78, 36], [910, 74, 64, 26], [975, 67, 34, 13], [190, 116, 44, 34], [262, 112, 40, 30], [560, 124, 48, 38], [620, 142, 46, 40], [684, 130, 48, 38], [742, 118, 38, 30], [468, 110, 36, 26], [330, 108, 34, 24]]
const REEF = [[220, 64, 180, 20], [560, 62, 220, 16], [820, 60, 160, 14], [50, 68, 36, 14], [120, 90, 70, 44], [200, 104, 76, 58], [285, 96, 76, 50], [365, 84, 74, 38], [450, 76, 80, 28], [540, 74, 84, 26], [630, 78, 80, 32],
  [720, 82, 76, 36], [800, 78, 70, 30], [880, 71, 64, 22], [958, 66, 40, 13], [150, 132, 44, 36], [212, 152, 44, 36], [272, 136, 42, 34], [330, 112, 38, 28], [700, 108, 38, 26], [756, 104, 32, 22], [90, 116, 32, 26]]
const halves = (balls: readonly (readonly number[])[]) => [0, WIDTH].map((from) => ({ from, balls: balls.filter(([x, , r]) => x! + r! > from - 40 && x! - r! < from + WIDTH + 40) }))
const TILES: readonly { readonly balls: readonly (readonly number[])[]; readonly bites?: readonly (readonly number[])[]; /** So far along its cloud it begins. */ readonly from?: number }[] =
  [...HEAPS.map((balls) => ({ balls })), { balls: HAND }, { balls: CHEESE, bites: BITES }, { balls: TOWER }, { balls: LEAN }, { balls: TWINS }, ...halves(BANK), ...halves(REEF)]
const MOST = 20
/** What the skies of the places are made of (heavens.ts): the tile, from where to where there is something on it and how high its foot lies, in its dots, and how many tiles long it is. */
export const FORMS = {
  hand: { tile: 12, from: 148, to: 368, base: 46, long: 1 }, cheese: { tile: 13, from: 162, to: 352, base: 48, long: 1 },
  tower: { tile: 14, from: 42, to: 482, base: 40, long: 1 }, lean: { tile: 15, from: 26, to: 484, base: 40, long: 1 }, twins: { tile: 16, from: 36, to: 488, base: 40, long: 1 },
  bank: { tile: 17, from: 16, to: 1008, base: 46, long: 2 }, reef: { tile: 19, from: 16, to: 998, base: 46, long: 2 },
} as const
export type Form = keyof typeof FORMS
/** From this tile on they are two tiles long. */
export const LONG = FORMS.bank.tile

/** The same outlines, without the wool, for coloured paper and the sixteen-colour machine. */
export const PATTERN = HEAPS.flat().map((ball) => `vec4(${ball.join(',')})`).join(',\n')

const FRAGMENT = `
uniform vec4 balls[${MOST}]; // middle, radii; 0: no more of them
uniform vec3 bites[6];
uniform float seed, from;
out vec4 color;
vec2 knots(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)+seed);
  a+=dot(a,a.yzx+33.33);
  return fract((a.xx+a.yz)*a.zy)*2.-1.;
}
vec2 fleece(vec2 p){
  vec2 i=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(knots(i),knots(i+vec2(1,0)),t.x),mix(knots(i+vec2(0,1)),knots(i+1.),t.x),t.y);
}
void main(){
  vec2 p=gl_FragCoord.xy+vec2(from,0.);
  vec2 bend=fleece(p/35.), nap=fleece(p/12.), fine=fleece(p/4.);
  vec2 q=p+5.*bend+2.4*nap+1.15*fine;
  float outer=1000., total=0.;
  vec3 n=vec3(0.);
  for(int i=0;i<${MOST};i++){
    vec4 ball=balls[i];
    if(ball.z<=0.) break;
    vec2 v=(q-ball.xy)/ball.zw;
    float d=(length(v)-1.)*ball.w;
    outer=min(outer,d);
    float h=sqrt(max(0.,1.-dot(v,v)));
    float weight=exp((ball.w*h+min(-d,0.)*3.+float(i)*5.)*.085);
    n+=weight*vec3(v,h);
    total+=weight;
  }
  n/=max(total,.0001);
  float hole=0.;
  for(int i=0;i<6;i++){
    vec3 bite=bites[i];
    if(bite.z<=0.) break;
    vec2 v=q-bite.xy;
    float in_=bite.z-length(v), dip=smoothstep(-4.,5.,in_);
    if(bite.z>30.){ // all the way through
      outer=max(outer,in_);
      n.xy-=v/max(length(v),1.)*.6*smoothstep(-22.,0.,in_);
    }else{
      hole=max(hole,dip);
      n.xy=mix(n.xy,-v/bite.z*.95,dip);
    }
  }
  // Wisps swept along the surface, with shorter curls crossing them. A few run on past the edge.
  vec2 comb=p+vec2(6.,10.)*fleece(p/46.+2.)+nap*1.3;
  vec2 strands=fleece(vec2((comb.x+comb.y*.4)/19.,(comb.y-comb.x*.4)*.69));
  vec2 curls=fleece(vec2((q.x-q.y*.8)*.5+bend.y*6.,(q.y+q.x*.8)/11.));
  float fibre=strands.x+curls.y*.75;
  float edge=outer+1.24*fibre;
  float cover=1.-smoothstep(-3.,3.,edge);
  cover=max(cover,.65*smoothstep(.64,1.4,fibre)*(1.-smoothstep(1.,13.,outer)));
  // A fold where two balls meet. Store the slope, the light left in the folds and the coverage.
  float fold=1.-min(length(n),1.);
  float wool=.64-.69*fold+.061*bend.x+.046*nap.y+.052*fine.x+.064*fibre-.34*hole;
  color=vec4(.5+.5*n.xy,wool,cover);
}`

const filled = (rows: readonly (readonly number[])[], n: number): number[] => { const all = rows.flat(); return [...all, ...Array<number>(n - all.length).fill(0)] }

/** Its program is asked for at once. */
export function clouds(gl: GL): Generator<unknown, WebGLTexture, void> {
  const draw = pass(gl, FULL, FRAGMENT, ['CLOUDS'])
  return function* (): Generator<unknown, WebGLTexture, void> {
    const t = gl.TEXTURE_2D_ARRAY, tex = gl.createTexture()!, frame = gl.createFramebuffer()!
    openTexture(gl, tex, t)
    gl.texStorage3D(t, Math.log2(WIDTH) + 1, gl.RGBA8, WIDTH, HEIGHT, TILES.length)
    gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    yield
    yield* compiled(gl)
    for (const [i, { balls, bites = [], from = 0 }] of TILES.entries()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
      gl.viewport(0, 0, WIDTH, HEIGHT)
      for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
      whole(gl)
      draw.use()
      gl.uniform1f(draw.at('seed'), (i + 1 - from / WIDTH) * 0.316)
      gl.uniform1f(draw.at('from'), from)
      gl.uniform4fv(draw.at('balls[0]'), filled(balls, MOST * 4))
      gl.uniform3fv(draw.at('bites[0]'), filled(bites, 18))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      yield
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(frame)
    draw.dispose()
    openTexture(gl, tex, t)
    gl.generateMipmap(t)
    return tex
  }()
}
