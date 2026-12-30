import { describe, expect, it } from 'vitest';
import { brandFont, fontFamily, typography } from './typography';

describe('brandFont', () => {
  it('turns weight and italic into the matching real face', () => {
    expect(brandFont({ fontFamily: fontFamily.system, fontWeight: '700' })).toEqual({
      fontFamily: fontFamily.systemStrong,
    });
    expect(brandFont({ fontFamily: fontFamily.system, fontWeight: '500' })).toEqual({
      fontFamily: fontFamily.systemMedium,
    });
    expect(brandFont({ fontFamily: fontFamily.system, fontStyle: 'italic' })).toEqual({
      fontFamily: fontFamily.systemItalic,
    });
    expect(brandFont({ fontFamily: fontFamily.serif, fontStyle: 'italic' }).fontFamily).toBe(
      fontFamily.serifItalic,
    );
    expect(brandFont({ fontFamily: fontFamily.serif, fontWeight: 'bold' }).fontFamily).toBe(
      fontFamily.serifStrong,
    );
  });

  it('enlarges titles only, with room for their tails', () => {
    expect(brandFont(typography.display)).toMatchObject({ fontSize: 35, lineHeight: 41 });
    expect(brandFont(typography.body)).toEqual(typography.body);
  });
});
