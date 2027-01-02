const ink = '#2A1410', paper = '#FBF0D2', red = '#C9212B', yolk = '#FFBF32', slate = '#508080'

const type: Record<string, string> = {
  T: 'M1 0L99 0L100 30 94 30 90 24L68 24L68 94L74 100L26 100L32 94L32 24L10 24L6 30L0 30Z',
  H: 'M0 0L42 0L38 6L38 37L62 37L62 6L58 0L100 0L96 6L96 94L100 100L58 100L62 94L62 61L38 61L38 94L42 100' +
    'L0 100L4 94L4 6Z',
  E: 'M0 0L96 0L96 28L89 22L43 22L43 39L83 39L83 60L43 60L43 78L91 78L99 70L99 100L0 100L5 93L5 7Z',
  L: 'M0 0L52 0L46 6L46 77L88 77L98 69L98 100L0 100L6 94L6 6Z',
  A: 'M0 100L27 0L73 0L100 100L63 100L60 82L38 82L35 100ZM41 63L57 63L49 24Z',
  U: 'M0 0L41 0L37 6L37 67Q37 79 50 79Q63 79 63 67L63 6L59 0L100 0L96 6L96 67Q96 102 50 102Q4 102 4 67L4 6Z',
  G: 'M99 44L99 92Q79 102 52 102C16 102 2 83 2 51Q2 -2 57 -2Q76 -2 95 4L96 32Q82 21 61 21Q37 21 37 51' +
    'Q37 84 65 79L65 63L52 63L52 44Z',
  I: 'M0 0L100 0L88 6L88 94L100 100L0 100L12 94L12 6Z',
  N: 'M0 0L39 0L68 54L68 6L63 0L100 0L96 6L96 100L65 100L32 42L32 94L37 100L0 100L4 94L4 6Z',
  M: 'M0 0L36 0L50 41L64 0L100 0L97 7L97 93L100 100L67 100L69 94L69 44L53 90L44 90L29 44L29 94L32 100' +
    'L0 100L3 93L3 7Z',
  O: 'M1 50Q1 -2 50 -2Q99 -2 99 50Q99 102 50 102Q1 102 1 50M35 50Q35 81 50 81Q65 81 65 50Q65 19 50 19' +
    'Q35 19 35 50',
  S: 'M94 6L94 34C74 19 40 16 40 27C40 39 98 37 98 69Q98 102 44 102Q20 102 4 94L4 65C23 79 61 85 61 73' +
    'C61 60 3 63 3 29Q3 -2 54 -2Q75 -2 94 6Z',
}

export function label(c: CanvasRenderingContext2D, size: number): void {
  c.save()
  c.scale(size / 1000, size / 1000)
  const cut = (color: string, d: string) => {
    c.fillStyle = color
    c.fill(new Path2D(d), 'evenodd')
  }
  const oval = (color: string, x: number, y: number, w: number, h = w, a = 0) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, a, 0, 2 * Math.PI)
    c.fill()
  }
  const disc = (color: string, r: number) => oval(color, 500, 500, r)
  disc(paper, 500)
  disc(red, 486)
  disc(paper, 474)
  disc(ink, 295)
  disc(yolk, 284)

  const words = (line: string, widths: number[], r: number, h: number, gap: number, below: boolean) => {
    const sign = below ? -1 : 1
    let x = -(widths.reduce((a, b) => a + b) + (line.length - 1) * gap) * 0.5
    for (let i = 0; i < line.length; i++) {
      const w = widths[i]
      const letter = type[line[i]]
      if (letter) {
        // Lay even the control points of each stroke along the arc.
        cut(below ? red : ink, letter.replace(/(-?\d+) (-?\d+)/g, (_, u, v) => {
          const theta = (x + w * u / 100) / r
          const radius = r + sign * h * (0.5 - v / 100)
          return [500 + radius * Math.sin(theta), 500 - sign * radius * Math.cos(theta)].join(' ')
        }))
      }
      x += w + gap
    }
  }
  // THE LAUGHING MOUSE (user, 2027-01-01)
  words('THE LAUGHING', [89, 87, 75, 22, 74, 99, 91, 91, 87, 46, 91, 93], 401, 111, 25, false)
  words('MOUSE', [146, 132, 126, 121, 110], 390, 136, 31, true)
  for (const d of [-1, 1]) {
    c.save()
    c.translate(500, 500)
    c.scale(d, 1)
    c.rotate(0.25)
    cut(red, 'M335 0Q379 -9 397 -51Q415 -10 450 0Q415 10 397 51Q379 9 335 0')
    oval(yolk, 397, 0, 12)
    c.restore()
  }

  oval(ink, 397, 337, 120, 119)
  oval(slate, 399, 337, 105, 105)
  oval(red, 403, 344, 79, 77)
  cut(ink, 'M556 396C582 211 838 241 810 437C790 565 668 589 603 539Z')
  cut(slate, 'M570 406C608 231 818 267 794 432C775 532 694 568 621 518Z')
  cut(paper, 'M595 408C622 269 800 278 777 431C756 516 693 551 622 502Z')
  cut(red, 'M600 419C646 279 809 344 748 464Q711 534 641 492C738 477 681 387 600 419')

  cut(ink, 'M296 318Q357 365 408 340Q479 305 541 325Q539 301 511 279Q561 280 593 329Q623 292 658 309' +
    'Q620 337 631 373C828 507 663 742 529 750Q407 773 351 566Q212 497 257 367Z')
  cut(slate, 'M302 344Q352 389 417 357Q492 324 567 350Q564 326 550 302Q580 318 589 358Q605 331 626 324' +
    'Q607 350 617 385C790 509 613 638 522 671L354 485Z')
  cut(paper, 'M288 347C351 442 484 507 581 470Q656 445 662 544C658 632 568 720 507 724Q410 726 369 554' +
    'Q230 471 288 347')
  cut(ink, 'M313 497C379 519 477 543 552 483C499 537 551 674 467 678Q395 678 350 553Q322 524 313 497')
  cut(red, 'M394 591Q404 546 449 591Q489 575 498 627C473 711 403 629 394 591')
  cut(paper, 'M336 485L417 506L393 564Q383 569 350 556Z')
  cut(ink, 'M402 428C439 365 525 370 559 465Q506 408 402 428M488 362Q539 351 557 405Q526 368 488 362')
  cut(ink, 'M529 474Q562 464 563 502Q553 482 529 474')

  cut(ink, 'M339 441Q241 395 179 417Q260 412 339 441M352 460Q237 425 139 496Q231 453 352 460' +
    'M364 475Q246 475 182 550Q255 498 364 475')
  oval(ink, 283, 338, 57, 48, 0.63)
  oval(paper, 273, 317, 19, 10, 0.12)
  oval(paper, 302, 327, 5)
  oval(ink, 352, 437, 6)
  oval(ink, 379, 457, 5)
  oval(ink, 373, 477, 4)

  cut(ink, 'M572 450C571 435 578 401 594 416Q608 428 572 450M588 459C621 420 638 447 623 457Q615 464 588 459')
  cut(ink, 'M677 669Q604 688 582 620C535 619 527 563 553 551C531 500 573 475 604 508' +
    'Q631 482 659 515Q686 501 703 539C743 580 729 650 677 669')
  cut(paper, 'M662 651Q615 657 595 610Q591 595 598 577Q552 539 565 519Q581 495 624 572' +
    'Q626 556 612 530Q623 491 665 564Q670 548 659 534Q675 509 695 559Q720 627 662 651')
  cut(paper, 'M579 600C542 596 555 544 581 583Z')
  cut(red, 'M319 578C243 561 271 522 292 544Q305 555 319 578M335 611C261 642 255 588 290 594Q313 598 335 611' +
    'M352 643C332 703 287 677 314 659Q329 648 352 643')
  c.restore()
}
