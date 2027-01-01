/** Curi Kids picture words. The pictures are the device's own emoji, so there is nothing to download. */
export interface KidWord { word: string; picture: string; line: string }
export interface Theme { id: string; title: string; picture: string; words: KidWord[] }

const theme = (id: string, title: string, picture: string, rows: [string, string, string][]): Theme => ({
  id, title, picture, words: rows.map(([word, p, line]) => ({ word, picture: p, line })),
});

export const THEMES: Theme[] = [
  theme('animals', 'Animals', '🐘', [
    ['dog', '🐕', 'The dog is barking.'], ['cat', '🐈', 'The cat is sleeping.'], ['goat', '🐐', 'The goat eats grass.'],
    ['hen', '🐔', 'The hen has laid an egg.'], ['fish', '🐟', 'The fish swims in the water.'], ['lion', '🦁', 'The lion can roar.'],
    ['elephant', '🐘', 'The elephant is very big.'], ['monkey', '🐒', 'The monkey climbs the tree.'], ['snake', '🐍', 'The snake is long.'],
    ['tortoise', '🐢', 'The tortoise walks slowly.'],
  ]),
  theme('food', 'Food', '🍌', [
    ['rice', '🍚', 'We eat rice on Sunday.'], ['egg', '🥚', 'I had an egg this morning.'], ['bread', '🍞', 'The bread is soft.'],
    ['banana', '🍌', 'The banana is yellow.'], ['mango', '🥭', 'The mango is sweet.'], ['orange', '🍊', 'I can peel an orange.'],
    ['milk', '🥛', 'Milk is white.'], ['pepper', '🌶️', 'The pepper is hot.'], ['corn', '🌽', 'Mummy is roasting corn.'],
    ['coconut', '🥥', 'A coconut has water inside.'],
  ]),
  theme('home', 'Home', '🏠', [
    ['house', '🏠', 'This is our house.'], ['bed', '🛏️', 'I sleep on my bed.'], ['chair', '🪑', 'Sit on the chair.'],
    ['door', '🚪', 'Please close the door.'], ['key', '🔑', 'The key opens the lock.'], ['cup', '☕', 'The cup is full.'],
    ['spoon', '🥄', 'I eat with a spoon.'], ['bucket', '🪣', 'Fill the bucket with water.'], ['broom', '🧹', 'We sweep with a broom.'],
    ['soap', '🧼', 'Wash your hands with soap.'],
  ]),
  theme('body', 'My body', '✋', [
    ['eye', '👁️', 'I see with my eye.'], ['ear', '👂', 'I hear with my ear.'], ['nose', '👃', 'I smell with my nose.'],
    ['mouth', '👄', 'I talk with my mouth.'], ['tooth', '🦷', 'I brush every tooth.'], ['hand', '✋', 'Raise your hand.'],
    ['foot', '🦶', 'My foot is in the shoe.'], ['leg', '🦵', 'I can stand on one leg.'], ['brain', '🧠', 'My brain helps me think.'],
    ['heart', '🫀', 'My heart beats all day.'],
  ]),
  theme('school', 'School', '🎒', [
    ['book', '📖', 'Open your book.'], ['pencil', '✏️', 'I write with a pencil.'], ['bag', '🎒', 'My bag is heavy.'],
    ['ruler', '📏', 'Draw a line with a ruler.'], ['clock', '🕒', 'The clock says three.'], ['bell', '🔔', 'The bell is ringing.'],
    ['crayon', '🖍️', 'The crayon is red.'], ['scissors', '✂️', 'Cut with the scissors carefully.'], ['globe', '🌍', 'The globe shows the world.'],
    ['ball', '⚽', 'We play ball at break.'],
  ]),
  theme('outside', 'Outside', '🌳', [
    ['sun', '☀️', 'The sun is hot.'], ['moon', '🌙', 'The moon shines at night.'], ['star', '⭐', 'I can see a star.'],
    ['rain', '🌧️', 'The rain is falling.'], ['tree', '🌳', 'The tree is tall.'], ['flower', '🌸', 'The flower smells nice.'],
    ['car', '🚗', 'The car is fast.'], ['bus', '🚌', 'We wait for the bus.'], ['boat', '⛵', 'The boat is on the river.'],
    ['bicycle', '🚲', 'I can ride a bicycle.'],
  ]),
];

/** The sample anyone can try without Max. */
export const FREE_THEME = THEMES[0].id;
export const ALL_WORDS = THEMES.flatMap((t) => t.words);

export function shuffled<T>(items: T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The letters to tap, never already in the right order. */
export function scramble(word: string, random = Math.random): string[] {
  const letters = shuffled([...word], random);
  if (letters.join('') === word) letters.push(letters.shift()!);
  return letters;
}
