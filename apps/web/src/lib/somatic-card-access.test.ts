import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  contentAccessFor: vi.fn(),
  getSuggestedOnLatestDay: vi.fn(),
  getTodayCheckIn: vi.fn(),
  getHetSuggestions: vi.fn(),
  getRecommendedPractices: vi.fn(),
}));
vi.mock('./membership', () => ({ contentAccessFor: mocks.contentAccessFor }));
vi.mock('./check-ins', () => ({
  getSuggestedOnLatestDay: mocks.getSuggestedOnLatestDay,
  getTodayCheckIn: mocks.getTodayCheckIn,
}));
vi.mock('./het-suggestions', () => ({ getHetSuggestions: mocks.getHetSuggestions }));
vi.mock('./practices', () => ({ getRecommendedPractices: mocks.getRecommendedPractices }));

const { somaticCardAccessFor } = await import('./somatic-card-access');

const USER = { id: 'u1', entitlements: null } as never;
const freeMember = {
  gatingActive: true,
  membership: { hasPaidAccess: false },
  canOpen: (c: { isFree: boolean }) => c.isFree,
};
const card = (sanityId: string, isFree = false) => ({ sanityId, isFree });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getTodayCheckIn.mockResolvedValue({ id: 'today' });
  mocks.getSuggestedOnLatestDay.mockResolvedValue(new Set());
  mocks.getRecommendedPractices.mockResolvedValue({ primary: null, alternative: null });
  mocks.getHetSuggestions.mockResolvedValue({ condition: null, items: [] });
});

describe('somaticCardAccessFor', () => {
  it('a paid member opens every Card without working out suggestions', async () => {
    mocks.contentAccessFor.mockReturnValue({
      gatingActive: true,
      membership: { hasPaidAccess: true },
      canOpen: () => true,
    });
    const access = await somaticCardAccessFor(USER);
    expect(access.canOpen(card('c1'))).toBe(true);
    expect(mocks.getHetSuggestions).not.toHaveBeenCalled();
  });

  it('a free member opens free Cards and the paid Cards the engine suggests, nothing else', async () => {
    mocks.contentAccessFor.mockReturnValue(freeMember);
    mocks.getHetSuggestions.mockImplementation(async (_id, { surface }) => ({
      condition: null,
      items:
        surface === 'web'
          ? [{ kind: 'somaticCard', id: 'web-card' }]
          : [
              { kind: 'somaticCard', id: 'app-card' },
              { kind: 'powerDrop', id: 'some-drop' },
            ],
    }));
    const access = await somaticCardAccessFor(USER);
    expect(access.canOpen(card('free-card', true))).toBe(true);
    expect(access.canOpen(card('app-card'))).toBe(true);
    expect(access.canOpen(card('web-card'))).toBe(true);
    expect(access.canOpen(card('some-drop'))).toBe(false);
    expect(access.canOpen(card('other-paid'))).toBe(false);
  });

  it('a Card recorded as shown at an earlier check-in that day still opens', async () => {
    mocks.contentAccessFor.mockReturnValue(freeMember);
    mocks.getSuggestedOnLatestDay.mockResolvedValue(new Set(['morning-card']));
    const access = await somaticCardAccessFor(USER);
    expect(access.canOpen(card('morning-card'))).toBe(true);
  });

  it('if the suggestions cannot be worked out, only free and recorded Cards open', async () => {
    mocks.contentAccessFor.mockReturnValue(freeMember);
    mocks.getRecommendedPractices.mockRejectedValue(new Error('db down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const access = await somaticCardAccessFor(USER);
    expect(access.canOpen(card('free-card', true))).toBe(true);
    expect(access.canOpen(card('paid'))).toBe(false);
  });

  it('without a check-in today, no paid Card opens, even one an older check-in suggested', async () => {
    mocks.contentAccessFor.mockReturnValue(freeMember);
    mocks.getTodayCheckIn.mockResolvedValue(null);
    mocks.getSuggestedOnLatestDay.mockResolvedValue(new Set(['old-card']));
    mocks.getHetSuggestions.mockResolvedValue({
      condition: null,
      items: [{ kind: 'somaticCard', id: 'old-card' }],
    });
    const access = await somaticCardAccessFor(USER);
    expect(access.canOpen(card('old-card'))).toBe(false);
    expect(access.canOpen(card('free-card', true))).toBe(true);
    expect(mocks.getHetSuggestions).not.toHaveBeenCalled();
  });
});
