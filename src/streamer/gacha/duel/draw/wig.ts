import type { Wear } from '../wear'
import { shape, spot, stroke, wash, type Pen } from './paint'

// Both bunches are too heavy for their bows. The tips take another beat to catch up.
function bunch(c: Pen, swing: number): void {
  c.save()
  c.translate(0.818, -0.774)
  c.scale(0.694, 0.97)
  c.rotate(0.044 + swing)
  const curls = 'M-.123 .04 C-.055 -.324 .313 -.349 .416 -.093 ' +
    'C.608 .253 .203 .665 .463 .942 Q.578 1.042 .613 .924 ' +
    'C.675 1.205 .284 1.368 .11 1.03 C-.195 .632 .236 .189 -.123 .04Z'
  shape(c, curls, wash(c, -0.22, 1.17, '#ff95de', '#ff48ad', '#ec2285', '#a62182'), 0.062)
  shape(c, 'M.029 .149 C.32 .188 .011 .864 .43 .978 Q.482 1.132 .215 1.053 ' +
    'C-.118 .867 .172 .358 .029 .149Z', '#b71d79', 0)
  stroke(c, 'M.15 -.093 Q.341 -.116 .359 .117 M.328 .221 L.315 .268', 0.066, '#fff0fc')
  stroke(c, 'M.168 .982 Q.301 1.197 .514 1.088', 0.041, '#ff77c2')
  stroke(c, 'M.211 .36 C.188 .539 .115 .761 .334 .856', 0.032, '#ad155f')
  c.restore()
}

function bow(c: Pen): void {
  c.save()
  c.translate(0.778, -0.76)
  c.rotate(-0.656)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(1, s)
    shape(c, 'M0 .03 Q-.237 .36 .023 .351 Q.258 .327 .074 .05Z',
      wash(c, 0.04, 0.35, '#17a0b3', '#4aeee2', '#8ffff4'), 0.048)
    stroke(c, 'M.023 .074 L.044 .18', 0.026, '#1675a3')
    c.restore()
  }
  const knot = new Path2D()
  knot.roundRect(-0.084, -0.089, 0.2, 0.178, 0.07)
  shape(c, knot, '#37dcd0', 0.044)
  spot(c, -0.018, -0.025, 0.029, 0.021, '#fff')
  c.restore()
}

// The back of it: a parting that does not quite meet the one in front, and hair down to the collar he does not have.
function behindHair(c: Pen): void {
  const all = 'M-.83 .02 C-1.06 -.255 -.99 -.891 -.643 -1.036 Q-.306 -1.154 .119 -1.086 Q.451 -1.195 .822 -.861 Q1.06 -.48 .83 .04 ' +
    'Q.84 .27 .74 .38 L.67 .24 L.57 .43 L.47 .27 L.33 .47 L.22 .29 L.06 .48 L-.05 .3 L-.21 .47 L-.32 .28 L-.47 .44 L-.58 .26 L-.69 .4 Q-.83 .27 -.83 .02Z'
  shape(c, all, wash(c, -1.16, 0.46, '#ff9ee9', '#ff56bb', '#ff3291', '#be2078'), 0.065)
  // The parting, and his own head in it.
  shape(c, 'M-.03 -1.08 L.05 -1.09 L.035 -.82 L.07 -.6 L.02 -.62 L-.025 -.84Z', '#ffc93f', 0.03, '#ae195e')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    // Combed to the bows from there, and what was too short for them.
    stroke(c, 'M.13 -.99 Q.42 -.98 .66 -.82 M.13 -.76 Q.42 -.86 .64 -.72 M.16 -.5 Q.44 -.7 .67 -.62', 0.031, '#ae195e')
    stroke(c, 'M.7 -.45 Q.79 -.18 .72 .13 M.55 -.4 Q.66 -.1 .58 .19 M.33 -.28 Q.42 0 .35 .2 M.12 -.3 Q.17 0 .1 .22', 0.031, '#ae195e')
    stroke(c, 'M.24 -.885 Q.42 -.925 .55 -.845', 0.05, '#ffecfd')
    stroke(c, 'M.84 -.36 Q.86 -.2 .81 -.06', 0.045, '#ffb3ea')
    c.restore()
  }
}

export const wig: Wear['wig'] = (c, { hop, t, behind }) => {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.translate(-0.012 * hop, -0.053 * hop)
  c.rotate(0.017 + 0.034 * hop)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    bunch(c, (-0.119 + 0.052 * s) * hop + 0.059 * Math.sin(5 * t - 1.2 + s * 0.3))
    c.restore()
  }
  if (behind) behindHair(c)
  else front(c)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    bow(c)
    c.restore()
  }
  c.restore()
}

// A big swoop with a heart-shaped part.
function front(c: Pen): void {
  const cap = 'M-.852 .08 C-1.128 -.105 -.99 -.891 -.643 -1.036 Q-.306 -1.154 .119 -1.086 ' +
    'Q.451 -1.195 .822 -.861 Q1.109 -.433 .855 .104 Q.637 -.155 .691 -.541 ' +
    'Q.726 -.798 .337 -.947 Q.164 -.673 -.213 -.701 Q-.116 -.742 -.084 -.84 ' +
    'Q-.75 -.691 -.703 -.465 Q-.657 -.161 -.852 .08Z'
  shape(c, cap, wash(c, -1.16, 0.12, '#ff9ee9', '#ff56bb', '#ff3291', '#be2078'), 0.065)
  stroke(c, 'M-.693 -.375 Q-.92 -.716 -.155 -.94 M.325 -.938 Q.404 -1.052 .539 -.972', 0.031, '#ae195e')
  stroke(c, 'M-.573 -.878 Q-.374 -.979 -.121 -.985 M.658 -.876 Q.78 -.754 .807 -.635',
    0.066, '#ffecfd')
  spot(c, 0.002, -0.982, 0.042, 0.031, '#fff')
}
