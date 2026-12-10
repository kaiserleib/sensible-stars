// The question maker: which items and teach groups exist for a set of people, the card
// for any of them, and the course table resolved into the lesson a particular player gets.
// Pure: no world, no clock, no randomness but the rng passed in.
export {
  allItems,
  groupItems,
  groupOf,
  itemBody,
  itemExists,
  pairItems,
  personItems,
  zodiacItems,
} from './items';
export { makeAsk } from './ask';
export { itemLabel } from './label';
export { makeTeach } from './teach';
export { lessonSpec, stargazingSpec, tonightSpec, unitLessons } from './course';
