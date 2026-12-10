// Particles: a right answer's sparkle and the motes that drift around Vesper.
import { GOLD, MOTH } from '../gfx/palette';
import { defineSprite } from '../gfx/sprite';
import { rampPal } from './grid';

defineSprite('fx_glint', {
  palette: rampPal(GOLD),
  frames: [
    `
    .....
    .....
    ..h..
    .....
    .....`,
    `
    .....
    ..l..
    .lhl.
    ..l..
    .....`,
    `
    ..b..
    ..l..
    blhlb
    ..l..
    ..b..`,
  ],
});

defineSprite('fx_mote', {
  palette: rampPal(MOTH),
  frames: [
    `
    ...
    .l.
    ...`,
    `
    .b.
    bhb
    .b.`,
  ],
});
