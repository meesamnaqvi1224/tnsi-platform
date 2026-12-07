import { describe, expect, it } from 'vitest';
import { isAdminProgressEmail } from './access';

const LIST = 'caroline@example.com, Sanmesh@Example.com ,';

describe('isAdminProgressEmail', () => {
  it('admits a listed email, ignoring case and spaces', () => {
    expect(isAdminProgressEmail('caroline@example.com', LIST)).toBe(true);
    expect(isAdminProgressEmail('  SANMESH@example.com ', LIST)).toBe(true);
  });
  it('refuses anyone else', () => {
    expect(isAdminProgressEmail('someone@example.com', LIST)).toBe(false);
    expect(isAdminProgressEmail('caroline@example.com.evil.io', LIST)).toBe(false);
  });
  it('admits nobody when the list is unset or empty, or there is no email', () => {
    expect(isAdminProgressEmail('caroline@example.com', undefined)).toBe(false);
    expect(isAdminProgressEmail('caroline@example.com', '')).toBe(false);
    expect(isAdminProgressEmail(null, LIST)).toBe(false);
    expect(isAdminProgressEmail('', ',')).toBe(false);
  });
});
