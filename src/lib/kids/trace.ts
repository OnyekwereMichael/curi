/** Marks a traced letter. Both arrays hold one value per pixel: above zero means painted. */
export function scoreTrace(letter: ArrayLike<number>, ink: ArrayLike<number>) {
  let letterPixels = 0, inkPixels = 0, both = 0;
  for (let i = 0; i < letter.length; i++) {
    const l = letter[i] > 0, k = ink[i] > 0;
    if (l) letterPixels++;
    if (k) inkPixels++;
    if (l && k) both++;
  }
  const covered = letterPixels ? both / letterPixels : 0;
  const outside = inkPixels ? 1 - both / inkPixels : 0;
  // Enough of the letter filled in, without scribbling all over the page.
  return { covered, outside, passed: covered >= 0.65 && outside <= 0.45 };
}
