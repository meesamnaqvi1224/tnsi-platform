import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT, TAB_BAR_SPACE, tabBarSideMargin } from './tab-bar-layout';

const root = join(__dirname, '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('floating tab bar', () => {
  it('reserves the bar and its gap', () => {
    expect(TAB_BAR_SPACE).toBe(TAB_BAR_HEIGHT + TAB_BAR_GAP);
  });

  it('keeps a small margin on phones and stays centred and narrow on wide windows', () => {
    expect(tabBarSideMargin(360)).toBe(16);
    expect(tabBarSideMargin(412)).toBe(16);
    expect(tabBarSideMargin(1000)).toBe(260);
  });

  it('every page under the tabs that uses ScreenContainer leaves room for the bar', () => {
    const pages = (readdirSync(join(root, 'app/(tabs)'), { recursive: true }) as string[]).filter(
      (file) => file.endsWith('.tsx'),
    );
    expect(pages.length).toBeGreaterThan(20);
    for (const page of pages) {
      const containers = read(`app/(tabs)/${page}`).match(/<ScreenContainer[^>]*>/g) ?? [];
      for (const container of containers) expect(container, page).toContain('inTabs');
    }
  });

  // Self-talk scripts share ReflectionScreens' styles; a ritual hides the bar.
  it.each([
    'app/(tabs)/practices/breathing/index.tsx',
    'app/(tabs)/practices/breathing/complete.tsx',
    'app/(tabs)/practices/exercise/[slug].tsx',
    'src/components/guided-practice/GuidedPracticeIntro.tsx',
    'src/components/guided-practice/GuidedPracticeSession.tsx',
    'src/components/guided-practice/GuidedPracticeComplete.tsx',
    'src/components/exercise/ExerciseRunner.tsx',
    'src/components/exercise/ReflectionScreens.tsx',
    'src/components/learning/UndoBar.tsx',
  ])('%s, which lays itself out, leaves room for the bar', (path) => {
    expect(read(path)).toMatch(/TAB_BAR_SPACE[,\s}]/);
  });
});
