/*
 * Revealing a position in the manuscript editor's scroll area (find in scene,
 * review focus). ProseMirror's own scrollIntoView does nothing while focus is
 * outside the editor (for example in the find bar), so the editor scrolls its
 * area itself.
 */

/** How far below the top of the scroll area a revealed position should sit. */
export const REVEAL_TOP_OFFSET = 120;

export interface RevealScrollInput {
  /** Top of the position's line, in viewport coordinates. */
  positionTop: number;
  /** Bottom of the position's line, in viewport coordinates. */
  positionBottom: number;
  /** Top of the scroll area, in viewport coordinates. */
  viewTop: number;
  /** Bottom of the visible part of the scroll area, in viewport coordinates. */
  viewBottom: number;
  scrollTop: number;
  /** scrollHeight − clientHeight. */
  maxScrollTop: number;
  topOffset?: number;
}

/**
 * The scrollTop that brings the position into view, or null when it is
 * already visible. A position above `topOffset` (hidden under the toolbar) or
 * below the visible area is moved to `topOffset` below the top, as far as the
 * area can scroll.
 */
export function revealScrollTarget({
  positionTop,
  positionBottom,
  viewTop,
  viewBottom,
  scrollTop,
  maxScrollTop,
  topOffset = REVEAL_TOP_OFFSET
}: RevealScrollInput): number | null {
  const desiredTop = viewTop + topOffset;
  const isAbove = positionTop < desiredTop;
  const isBelow = positionBottom > viewBottom;
  if (!isAbove && !isBelow) return null;
  const next = Math.round(
    Math.min(Math.max(scrollTop + (positionTop - desiredTop), 0), Math.max(maxScrollTop, 0))
  );
  return next === Math.round(scrollTop) ? null : next;
}
