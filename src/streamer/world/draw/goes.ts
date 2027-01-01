// How far whoever moves by himself has gone since the picture before: he, his cheese, everybody with bones, and whatever is drawn anew. Each is drawn once more for that, coarse and a little swollen, so that his hair and
// what sticks to his cheese go along with him; and only where the picture shows him, which is where something lies as deep in it as he is (steady.ts, went.ts).
import { NEAR, type View } from './eye'
import { bindTexture, pass, type GL, type Pass, type Target } from './gpu'
import { fitted, vary } from './fit'
import { AIR } from './light'
import { TOY_VERTEX } from './toys'
import { NOWHERE } from './went'

/**
 * How near what the picture shows has to be to somebody who is swollen by so much, to be he: before him a hand, for what sticks out of him; behind him farther, for at his outline the swollen one bulges towards the eye, by more than he
 * is swollen: where he is as round as `r` it is the root of twice the one times the other. (With a hand on both sides the whole rim of his cheese had been left out, and had steps, 2027-01-01.)
 */
export const slackOf = (swollen: number, r: number): readonly [before: number, behind: number] => [0.14, 0.1 + Math.sqrt(2 * r * swollen)]

/** What every vertex hands on: where it is, and where it was, both from the eye. */
const ENDS = 'now_=P-eye; then_=was_-eye;'
/** How many numbers of the picture of bones one bone has. */
export const ROWS = 3

const SKIN = fitted({
  lean: true, ports: vary, grows: '', bare: '  q+=normalize(n)*swells_;\n',
  knows: 'uniform highp sampler2D since; // for each of his bones what brings a point back to where it was (skin.ts)\nuniform float swells_;\nout vec3 now_, then_;\n',
  ends: `  { vec4 p_=vec4(P,1.); int o_=b*${ROWS}; vec3 was_=vec3(dot(texelFetch(since,ivec2(o_,0),0),p_),dot(texelFetch(since,ivec2(o_+1,0),0),p_),dot(texelFetch(since,ivec2(o_+2,0),0),p_)); ${ENDS} }\n`,
})
const LIVE = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 was_;
uniform mat4 vp;
out vec3 now_, then_;
void main(){ vec3 P=pos; ${ENDS} gl_Position=vp*vec4(P,1.); }`
const COPY = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=4) in uint which;
uniform highp sampler2D frames, frames0;
uniform mat4 vp;
out vec3 now_, then_;
vec3 laid(highp sampler2D t){
  int i=int(which);
  ivec2 q=ivec2((i&255)*4,i>>8);
  vec4 a=texelFetch(t,q,0), b=texelFetch(t,q+ivec2(1,0),0), c=texelFetch(t,q+ivec2(2,0),0);
  return a.xyz+vec3(a.w,b.xy)*pos.x+vec3(b.zw,c.x)*pos.y+c.yzw*pos.z;
}
void main(){ vec3 P=laid(frames), was_=laid(frames0); ${ENDS} gl_Position=vp*vec4(P,1.); }`
/** For whoever brings a first half of his own (alp/snowed.ts): that says `now_` and `then_`. */
export const GOES = `
in vec3 now_, then_;
uniform highp sampler2D depth;
uniform mat4 is, was;    // from a point, as seen from this eye, to where it is in this picture and where that was in the one before
uniform vec2 slack;      // so many metres before him and behind him it is still he
out vec2 color;
void main(){
  vec4 a=is*vec4(now_,1.), b=was*vec4(then_,1.);
  float behind_=${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,2e-6)-a.w;
  if(behind_<-slack.x||behind_>slack.y) discard;
  color=b.w<${NEAR}?vec2(${NOWHERE}.):(a.xy/a.w-b.xy/b.w)*.5;
}`

/** Makes a program ready for whoever draws himself with it next. */
export type Begin = (p: Pass, slack: readonly [number, number]) => void
interface Programs { skin: Pass; toy: Pass; live: Pass; copy: Pass }
export type Movers = ReturnType<typeof movers>
export function movers(gl: GL) {
  let made: Programs | null = null
  const all = () => (made ??= { skin: pass(gl, SKIN, GOES, ['GOES']), toy: pass(gl, TOY_VERTEX, GOES, ['GOES']), live: pass(gl, LIVE, GOES), copy: pass(gl, COPY, GOES) })
  return {
    /** Asks for the programs, so that they are there when the first picture wants them. */
    ready(): void { all() },
    /** Opens the picture of it, as large as `screen`, with nobody in it; each of `who` draws himself with one of the programs, which `begin` has told where the eye is and was. */
    draw(to: Target, screen: Target, view: View, is: Float32Array, was: Float32Array, who: (p: Programs, begin: Begin) => void): void {
      to.begin(screen.w, screen.h)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      gl.clearColor(NOWHERE, NOWHERE, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      who(all(), (p, slack) => {
        p.use()
        gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
        gl.uniformMatrix4fv(p.at('is'), false, is)
        gl.uniformMatrix4fv(p.at('was'), false, was)
        gl.uniform2f(p.at('slack'), ...slack)
        bindTexture(gl, 2, screen.depth)
        p.int('depth', 2)
      })
      gl.bindVertexArray(null)
    },
    dispose(): void {
      for (const p of Object.values(made ?? {})) p.dispose()
      made = null
    },
  }
}
