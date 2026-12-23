/** A drawn dog for the sample posts, as an SVG. Flat shapes, so nobody takes it for a photo. */

const EARS = {
  floppy: 'M250 300 C150 260 110 400 150 560 C170 620 240 600 262 520 Z',
  folded: 'M262 300 L190 190 C160 260 150 330 190 400 L280 380 Z',
  pointed: 'M262 340 L222 120 L400 250 Z',
};

/**
 * @param {{ coat: string, ear: string, ears: keyof typeof EARS, muzzle: string, wall: string, patch?: string, collar?: string, eye?: string }} dog
 */
export function dogPicture({ coat, ear, ears, muzzle, wall, patch, collar, eye = '#2a1a10' }) {
  const shape = `<path d="${EARS[ears]}" fill="${ear}"/>`;
  // An ear that differs from its twin is what people remember about a dog.
  const other = ears === 'folded' ? `<path d="${EARS.pointed}" fill="${ear}"/>` : shape;
  const eyeAt = (x) =>
    `<circle cx="${x}" cy="425" r="30" fill="${eye}"/><circle cx="${x}" cy="425" r="15" fill="#0d0907"/><circle cx="${x + 9}" cy="414" r="8" fill="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 800 800">
    <rect width="800" height="800" fill="${wall}"/>
    <path d="M0 640 H800 V800 H0 Z" fill="#000" opacity=".16"/>
    <path d="M210 800 C200 660 270 600 400 600 S600 660 590 800 Z" fill="${coat}"/>
    ${ears === 'floppy' ? '' : `${shape}<g transform="matrix(-1 0 0 1 800 0)">${other}</g>`}
    <path d="M400 220 C250 220 215 340 225 440 C240 600 320 660 400 660 S560 600 575 440 C585 340 550 220 400 220 Z" fill="${coat}"/>
    ${patch ? `<path d="M420 222 C545 225 585 340 575 440 C560 520 490 520 455 450 C425 390 400 290 420 222 Z" fill="${patch}"/>` : ''}
    ${ears === 'floppy' ? `${shape}<g transform="matrix(-1 0 0 1 800 0)">${other}</g>` : ''}
    <path d="M400 450 C320 450 290 510 296 560 C304 630 350 655 400 655 S496 630 504 560 C510 510 480 450 400 450 Z" fill="${muzzle}"/>
    ${eyeAt(318)}${eyeAt(482)}
    <path d="M352 492 C352 468 448 468 448 492 C448 522 418 542 400 542 S352 522 352 492 Z" fill="#17110d"/>
    <path d="M400 542 V575 M400 575 C385 604 350 604 338 586 M400 575 C415 604 450 604 462 586" fill="none" stroke="#17110d" stroke-width="9" stroke-linecap="round"/>
    ${collar ? `<path d="M262 662 C330 720 470 720 538 662 L550 704 C470 766 330 766 250 704 Z" fill="${collar}"/>` : ''}
  </svg>`;
}
