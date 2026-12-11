import { colors, getPalette } from '@/theme';

/**
 * The Return Path's colours, matching the web practice: a forest green for the
 * inward trace, head and breathing orb, and bronze for the return trace. The
 * labyrinth is the only bold element - no shadows or celebration. Theme-backed
 * entries are getters so they follow the member's chosen theme.
 */
export const rp = {
  get trace() {
    return colors.success;
  },
  get returnTrace() {
    return colors.bronze;
  },
  channel: '#E4DCC8',
  centreFill: 'rgba(62, 92, 58, 0.14)',
  glow: 'rgba(62, 92, 58, 0.33)',
  get overlay() {
    return getPalette().isDark ? 'rgba(15, 28, 46, 0.94)' : 'rgba(247, 243, 234, 0.94)';
  },
  orb: '#5E7B58',
  get marker() {
    return colors.cream;
  },
};
