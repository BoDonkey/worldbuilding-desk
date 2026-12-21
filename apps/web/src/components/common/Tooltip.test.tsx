import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Tooltip, TOOLTIP_HOVER_DELAY_MS} from './Tooltip';

const TEXT = 'Save a copy of this scene.';
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Tooltip', () => {
  const onClick = vi.fn();
  let focusVisible = true;

  beforeEach(() => {
    vi.useFakeTimers();
    onClick.mockClear();
    focusVisible = true;
    // jsdom does not track how focus arrived.
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':focus-visible' ? focusVisible : matches.call(this, selector);
    });
    render(<Tooltip text={TEXT}><button type='button' onClick={onClick}>Take snapshot</button></Tooltip>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const button = () => screen.getByRole('button', {name: 'Take snapshot'});
  const tooltip = () => screen.getByText(TEXT);

  it('describes the button and shows after a pause on hover', () => {
    expect(button()).toHaveAccessibleDescription(TEXT);
    expect(tooltip()).not.toBeVisible();

    fireEvent.pointerEnter(button());
    wait(TOOLTIP_HOVER_DELAY_MS - 1);
    expect(tooltip()).not.toBeVisible();
    wait(1);
    expect(tooltip()).toBeVisible();

    // The pointer can move onto the tooltip; leaving both closes it.
    fireEvent.pointerLeave(button());
    fireEvent.pointerEnter(tooltip());
    wait(1000);
    expect(tooltip()).toBeVisible();
    fireEvent.pointerLeave(tooltip());
    wait(1000);
    expect(tooltip()).not.toBeVisible();
  });

  it('shows at once on keyboard focus, but not when a click focuses the button', () => {
    fireEvent.focus(button());
    expect(tooltip()).toBeVisible();
    fireEvent.blur(button());
    expect(tooltip()).not.toBeVisible();

    focusVisible = false;
    fireEvent.focus(button());
    expect(tooltip()).not.toBeVisible();
  });

  it('closes when the button is used', () => {
    fireEvent.focus(button());
    fireEvent.click(button());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(tooltip()).not.toBeVisible();
  });

  it('keeps the Escape that closes it from reaching other handlers', () => {
    const onKeyDown = vi.fn();
    window.addEventListener('keydown', onKeyDown);
    fireEvent.focus(button());
    fireEvent.keyDown(button(), {key: 'Escape'});
    expect(tooltip()).not.toBeVisible();
    expect(onKeyDown).not.toHaveBeenCalled();

    fireEvent.keyDown(button(), {key: 'Escape'});
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', onKeyDown);
  });
});
