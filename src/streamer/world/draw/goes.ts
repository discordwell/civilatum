// How far whoever moves by himself has gone since the picture before: he, his cheese, everybody with bones, and whatever is drawn anew. Each is drawn once more for that, coarse and a little swollen, so that his hair and
// what sticks to his cheese go along with him; and only where the picture shows him, which is where something lies as deep in it as he is (steady.ts, went.ts).
import { NEAR, type View } from './eye'
import { bindTexture, pass, type GL, type Pass, type Target } from './gpu'
import { fitted, vary } from './fit'
import { AIR } from './light'
import { TOY_VERTEX } from './toys'
import { NOWHERE } from './went'

/** What every vertex hands on: where it is, and where it was, both from the eye. */
const ENDS = 'now_=P-eye; then_=was_-eye;'
/** How many numbers of the picture of bones one bone has. */
export const ROWS = 3

const SKIN = fitted({
  ports: vary, grows: '', bare: '  q+=normalize(n)*swells_;\n',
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
const FRAGMENT = `
in vec3 now_, then_;
uniform highp sampler2D depth;
uniform mat4 is, was;    // from a point, as seen from this eye, to where it is in this picture and where that was in the one before
uniform float slack;     // so many metres before or behind him it is still he
out vec2 color;
void main(){
  vec4 a=is*vec4(now_,1.), b=was*vec4(then_,1.);
  if(abs(${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,2e-6)-a.w)>slack) discard;
  color=b.w<${NEAR}?vec2(${NOWHERE}.):(a.xy/a.w-b.xy/b.w)*.5;
}`

export type Movers = ReturnType<typeof movers>
export function movers(gl: GL) {
  let made: { skin: Pass; toy: Pass; live: Pass } | null = null
  const all = () => (made ??= { skin: pass(gl, SKIN, FRAGMENT, ['GOES']), toy: pass(gl, TOY_VERTEX, FRAGMENT, ['GOES']), live: pass(gl, LIVE, FRAGMENT) })
  return {
    /** Asks for the programs, so that they are there when the first picture wants them. */
    ready(): void { all() },
    /** Opens the picture of it, as large as `screen`, with nobody in it; each of `who` draws himself with one of the programs, which `begin` has told where the eye is and was. */
    draw(to: Target, screen: Target, view: View, is: Float32Array, was: Float32Array, who: (p: { skin: Pass; toy: Pass; live: Pass }, begin: (p: Pass, slack: number) => void) => void): void {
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
        gl.uniform1f(p.at('slack'), slack)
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
