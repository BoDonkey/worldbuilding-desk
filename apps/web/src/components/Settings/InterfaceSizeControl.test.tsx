// @vitest-environment jsdom
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {InterfaceSizeControl} from './InterfaceSizeControl';

const pressed = () => screen.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);

describe('InterfaceSizeControl (4.115)', () => {
  afterEach(() => {
    delete window.electronAPI;
  });

  it('shows the saved size, sets a new one, and follows the View menu', async () => {
    let menuChanged: (size: ElectronInterfaceSize) => void = () => undefined;
    const interfaceSize = {
      get: vi.fn(async () => 90 as const),
      set: vi.fn(async (size: ElectronInterfaceSize) => size),
      onChange: vi.fn((callback: typeof menuChanged) => {
        menuChanged = callback;
        return () => undefined;
      })
    };
    window.electronAPI = {interfaceSize} as unknown as ElectronAPI;
    render(<InterfaceSizeControl />);
    expect(await screen.findByRole('group', {name: 'Interface size'})).toBeInTheDocument();
    expect(pressed()).toEqual(['90%']);
    await act(async () => void fireEvent.click(screen.getByRole('button', {name: '80%'})));
    expect(interfaceSize.set).toHaveBeenCalledWith(80);
    expect(pressed()).toEqual(['80%']);
    act(() => menuChanged(125));
    expect(pressed()).toEqual(['125%']);
  });

  it('shows nothing in the browser, which has its own zoom', () => {
    const {container} = render(<InterfaceSizeControl />);
    expect(container).toBeEmptyDOMElement();
  });
});
