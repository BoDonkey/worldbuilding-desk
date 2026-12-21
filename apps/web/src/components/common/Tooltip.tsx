import {cloneElement, useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import type {ReactElement} from 'react';
import {createPortal} from 'react-dom';
import styles from '../../assets/components/common/Tooltip.module.css';

/** A pause before showing on hover, so crossing a row of buttons does not flash them all. */
export const TOOLTIP_HOVER_DELAY_MS = 400;
/** Long enough to move the pointer onto the tooltip without it closing. */
const CLOSE_DELAY_MS = 120;
const GAP = 8;
const EDGE = 8;

interface TooltipProps {
  /** What the control does, not its name. */
  text: string;
  /** One button; it keeps its own label and is described by the tooltip. */
  children: ReactElement<{'aria-describedby'?: string}>;
}

const isKeyboardFocus = (element: Element): boolean => element.matches(':focus-visible');

/**
 * A short explanation of a control, shown on hover and on keyboard focus.
 * Use it in place of the native `title`, which never appears on focus. Escape
 * closes only the tooltip: the key does not reach focus mode or a drawer.
 */
export function Tooltip({text, children}: TooltipProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const setAfter = (open: boolean, delay: number) => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setIsOpen(open), delay);
  };
  const setNow = (open: boolean) => {
    window.clearTimeout(timerRef.current);
    setIsOpen(open);
  };

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Above the control, or below when there is no room, and inside the window.
  useLayoutEffect(() => {
    const control = anchorRef.current?.firstElementChild;
    const tooltip = tooltipRef.current;
    if (!isOpen || !control || !tooltip) return;
    const anchor = control.getBoundingClientRect();
    const {width, height} = tooltip.getBoundingClientRect();
    const above = anchor.top - GAP - height;
    const left = anchor.left + anchor.width / 2 - width / 2;
    tooltip.style.top = `${above >= EDGE ? above : anchor.bottom + GAP}px`;
    tooltip.style.left = `${Math.max(EDGE, Math.min(left, window.innerWidth - width - EDGE))}px`;
  }, [isOpen, text]);

  useEffect(() => {
    if (!isOpen) return;
    const close = () => {
      window.clearTimeout(timerRef.current);
      setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.stopPropagation();
      close();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  return (
    <>
      <span
        ref={anchorRef}
        className={styles.anchor}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') setAfter(true, TOOLTIP_HOVER_DELAY_MS);
        }}
        onPointerLeave={() => setAfter(false, CLOSE_DELAY_MS)}
        onFocus={(event) => {
          if (isKeyboardFocus(event.target)) setNow(true);
        }}
        onBlur={() => setNow(false)}
        onClick={() => setNow(false)}
      >
        {cloneElement(children, {'aria-describedby': id})}
      </span>
      {createPortal(
        <div
          ref={tooltipRef}
          id={id}
          role='tooltip'
          className={styles.tooltip}
          hidden={!isOpen}
          onPointerEnter={() => setNow(true)}
          onPointerLeave={() => setAfter(false, CLOSE_DELAY_MS)}
        >
          {text}
        </div>,
        document.body
      )}
    </>
  );
}
