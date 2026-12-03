// Letter values and the rain bag: how often each letter falls, and what it is worth.
// Values follow the familiar 1-2-3-4-5-8-10 ladder; the bag is weighted so vowels
// and common consonants fall often enough that real words are always buildable.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// One string, one entry per tile in the bag: E appears 12 times, Q once, and so on.
const BAG =
  'AAAAAAAAAAAA' + 'BB' + 'CC' + 'DDDD' + 'EEEEEEEEEEEE' + 'FF' + 'GGG' + 'HH' +
  'IIIIIIIII' + 'J' + 'K' + 'LLLL' + 'MM' + 'NNNNNN' + 'OOOOOOOO' + 'PP' + 'Q' +
  'RRRRRR' + 'SSSSSS' + 'TTTTTT' + 'UUUU' + 'VV' + 'WW' + 'X' + 'YY' + 'Z';

/** Draw the next falling letter: a letter, its point value, and whether it is hot. */
export function drawLetter(rng, hotChance) {
  const letter = BAG[rng.int(BAG.length)];
  const hot = rng.next() < hotChance;
  return { letter, value: LETTER_VALUES[letter], hot };
}
