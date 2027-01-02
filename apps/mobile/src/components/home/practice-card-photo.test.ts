import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The words set the height of today's practice card. A photo laid out as a normal child with a height
// of 100% stretched the card far past the screen on Android, so the photo must stay out of the layout.
describe("the photo on today's practice card", () => {
  it.each(['ForThisMomentCard.tsx', 'HomeSuggestions.tsx'])('only fills the card in %s', (file) => {
    const source = readFileSync(join(__dirname, file), 'utf8');
    const imageStyle = source.match(/\n {2}image: \{([^}]*)\}/)?.[1];
    expect(imageStyle).toContain("position: 'absolute'");
  });
});
