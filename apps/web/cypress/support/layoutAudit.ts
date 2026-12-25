/**
 * Finds controls the author cannot fully see (4.112): cut off on any side by
 * a container or the window, spilling out of the box they sit in, holding a
 * label that does not fit, or with a focus ring that would be cut off.
 */
const CONTROLS = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"]';

/** The app's focus ring reaches this far: a 2px outline, 2px out (theme.css). */
const FOCUS_RING = 4;
/** Sub-pixel layout differences are not visible. */
const SLACK = 1;

export interface LayoutProblem {
  control: string;
  problem: string;
}

const px = (value: string) => Number.parseFloat(value) || 0;

const nameOf = (element: Element) => {
  const text = (element.getAttribute('aria-label') || element.textContent || element.getAttribute('placeholder') || '')
    .replace(/\s+/g, ' ').trim();
  return `${element.tagName.toLowerCase()} "${text.slice(0, 50)}"`;
};

/** How far the outline reaches when the control has keyboard focus; some controls draw none. */
const focusRingReach = (control: HTMLElement, win: Window) => {
  const before = win.document.activeElement as HTMLElement | null;
  control.focus({preventScroll: true});
  const style = win.getComputedStyle(control);
  const reach = win.document.activeElement === control && style.outlineStyle !== 'none'
    ? px(style.outlineWidth) + px(style.outlineOffset)
    : 0;
  control.blur();
  before?.focus?.({preventScroll: true});
  return reach;
};

const boxOf = (element: Element) =>
  `${element.tagName.toLowerCase()}.${String(element.getAttribute('class') ?? '').split(' ')[0]}`;

export function findLayoutProblems(win: Window): LayoutProblem[] {
  const problems: LayoutProblem[] = [];
  const doc = win.document;

  doc.querySelectorAll<HTMLElement>(CONTROLS).forEach((control) => {
    let rect: DOMRect = control.getBoundingClientRect();
    const right = rect.right;
    const left0 = rect.left;
    const own = win.getComputedStyle(control);
    // Visually hidden inputs (file pickers, screen-reader text) are not laid out for sight.
    if (rect.width <= 1 || rect.height <= 1 || own.visibility === 'hidden' || own.opacity === '0') return;
    // Not drawn at all, such as the contents of a closed section.
    if (control.closest('[inert]') || !control.checkVisibility()) return;
    const report = (problem: string) => problems.push({control: nameOf(control), problem});

    if (control.matches('button, a, summary, [role="button"]') && own.display !== 'inline') {
      const ellipsis = own.textOverflow === 'ellipsis';
      if (!ellipsis && control.scrollWidth > control.clientWidth + SLACK) report('label is wider than the control');
      if (own.overflowY !== 'visible' && control.scrollHeight > control.clientHeight + SLACK) report('label is taller than the control');
    }

    let fixed = own.position === 'fixed';
    let box = control.parentElement;
    let spillReported = false;
    let ringReported = false;
    while (box && box !== doc.documentElement && !fixed) {
      const style = win.getComputedStyle(box);
      const outer = box.getBoundingClientRect();
      const clipsX = style.overflowX !== 'visible';
      const clipsY = style.overflowY !== 'visible';
      const scrollsX = ['auto', 'scroll'].includes(style.overflowX);
      const scrollsY = ['auto', 'scroll'].includes(style.overflowY);
      const left = outer.left + px(style.borderLeftWidth);
      const top = outer.top + px(style.borderTopWidth);
      // Distances from the edges of everything the box can scroll to.
      const width = scrollsX ? box.scrollWidth : box.clientWidth;
      const height = scrollsY ? box.scrollHeight : box.clientHeight;
      const x = rect.left - left + (clipsX ? box.scrollLeft : 0);
      const y = rect.top - top + (clipsY ? box.scrollTop : 0);
      const room = {left: x, right: width - (x + rect.width), top: y, bottom: height - (y + rect.height)};

      if (clipsX || clipsY) {
        const sides = (['left', 'right', 'top', 'bottom'] as const).filter((side) =>
          (side === 'left' || side === 'right' ? clipsX : clipsY));
        const cut = sides.filter((side) => room[side] < -SLACK);
        if (cut.length) report(`${cut.join(' and ')} cut off by ${boxOf(box)}`);
        else if (!ringReported && sides.some((side) => room[side] < FOCUS_RING - SLACK)) {
          const reach = focusRingReach(control, win);
          const ring = sides.filter((side) => room[side] < reach - SLACK);
          if (ring.length) {
            ringReported = true;
            report(`focus ring cut off (${ring.join(', ')}) by ${boxOf(box)}`);
          }
        }
        if (scrollsX && box.scrollWidth > box.clientWidth + SLACK && !box.hasAttribute('data-scrolls-sideways')) {
          report(`inside ${boxOf(box)}, which scrolls sideways`);
        }
      } else if (!spillReported && px(style.borderLeftWidth) + px(style.borderRightWidth) > 0) {
        const spill = (['left', 'right', 'top', 'bottom'] as const).filter((side) => room[side] < -SLACK);
        if (spill.length && own.position !== 'absolute') {
          spillReported = true;
          report(`${spill.join(' and ')} spills out of ${boxOf(box)}`);
        }
      }
      // What a box scrolls out of view can be scrolled back, so from here out
      // the box itself has to be in view, not the control.
      if (scrollsX || scrollsY) {
        rect = outer;
        ringReported = true;
        spillReported = true;
      }
      fixed = style.position === 'fixed';
      box = box.parentElement;
    }
    if (right > win.innerWidth + SLACK || left0 < -SLACK) report('past the edge of the window');
  });

  const seen = new Set<string>();
  return problems.filter(({control, problem}) => {
    const key = `${control}|${problem}`;
    return !seen.has(key) && Boolean(seen.add(key));
  });
}
