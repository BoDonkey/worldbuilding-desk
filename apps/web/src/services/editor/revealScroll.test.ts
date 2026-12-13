import {describe, expect, it} from 'vitest';
import {REVEAL_TOP_OFFSET, revealScrollTarget} from './revealScroll';

const view = {viewTop: 100, viewBottom: 700, maxScrollTop: 5000};

describe('revealScrollTarget', () => {
  it('leaves a visible position alone', () => {
    expect(
      revealScrollTarget({...view, positionTop: 400, positionBottom: 420, scrollTop: 300})
    ).toBeNull();
  });

  it('scrolls up to the top offset for a position above it', () => {
    expect(
      revealScrollTarget({...view, positionTop: 150, positionBottom: 170, scrollTop: 300})
    ).toBe(300 - (100 + REVEAL_TOP_OFFSET - 150));
  });

  it('scrolls down to the top offset for a position below the visible area', () => {
    expect(
      revealScrollTarget({...view, positionTop: 1200, positionBottom: 1220, scrollTop: 300})
    ).toBe(300 + 1200 - (100 + REVEAL_TOP_OFFSET));
  });

  it('scrolls down for a line cut off at the bottom edge', () => {
    expect(
      revealScrollTarget({...view, positionTop: 690, positionBottom: 710, scrollTop: 0})
    ).toBe(690 - (100 + REVEAL_TOP_OFFSET));
  });

  it('stops at the ends of the scroll area', () => {
    expect(
      revealScrollTarget({...view, positionTop: 9000, positionBottom: 9020, scrollTop: 4900})
    ).toBe(5000);
    expect(
      revealScrollTarget({...view, positionTop: -500, positionBottom: -480, scrollTop: 100})
    ).toBe(0);
  });

  it('returns null when the area cannot scroll any further', () => {
    expect(
      revealScrollTarget({...view, positionTop: 9000, positionBottom: 9020, scrollTop: 5000})
    ).toBeNull();
    expect(
      revealScrollTarget({...view, positionTop: 120, positionBottom: 140, scrollTop: 0})
    ).toBeNull();
  });
});
