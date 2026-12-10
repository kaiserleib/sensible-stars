// Background stars, two frames each: the steady look and the dimmer half of a twinkle.
import { DUSK, GOLD, PAPER } from '../gfx/palette';
import { defineSprite } from '../gfx/sprite';

const PAL = {
  d: DUSK.base,
  l: DUSK.light,
  h: DUSK.hot,
  p: PAPER.light,
  w: PAPER.hot,
  g: GOLD.light,
};

// A far star: one dim pixel.
defineSprite('sky_star0', { palette: PAL, frames: ['l', 'd'] });

// A near star: one bright pixel.
defineSprite('sky_star1', { palette: PAL, frames: ['p', 'l'] });

defineSprite('sky_star2', {
  palette: PAL,
  frames: [
    `
    .l.
    lwl
    .l.`,
    `
    ...
    .p.
    ...`,
  ],
});

// The few bright ones, faintly warm.
defineSprite('sky_star3', {
  palette: PAL,
  frames: [
    `
    ..d..
    ..g..
    dgwgd
    ..g..
    ..d..`,
    `
    .....
    ..d..
    .dgd.
    ..d..
    .....`,
  ],
});
