import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { DecimalsSelect } from '../DecimalsSelect';
import { Popover } from './index';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Popover', () => {
  test('toggles a portalled dialog and dismisses it on Escape', async () => {
    const { container } = render(<Popover content="Details">More</Popover>);
    const trigger = screen.getByText('More');
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(container.contains(dialog)).toBe(false);
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(dialog.textContent).toBe('Details');
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(trigger);
    await screen.findByRole('dialog');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('respects controlled state and dismissal options inline', async () => {
    const onClose = vi.fn();
    const props = {
      open: true,
      portalled: false,
      arrow: false,
      content: 'Options',
      onClose,
    };
    const { container, rerender } = render(
      <Popover {...props} closeOnEsc={false} closeOnInteractOutside={false}>
        More
      </Popover>,
    );
    const dialog = await screen.findByRole('dialog');
    expect(container.contains(dialog)).toBe(true);
    expect(container.querySelector('[data-part="arrow"]')).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('More'));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog')).toBe(dialog);
    rerender(
      <Popover {...props} open={false}>
        More
      </Popover>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('DecimalsSelect', () => {
  test('allows custom input without stealing focus and closes on preset selection', async () => {
    const onChange = vi.fn();
    render(<DecimalsSelect value={18} max={24} onChange={onChange} />);
    const trigger = screen.getByText('18');
    fireEvent.click(trigger);
    const input = await screen.findByRole('textbox');
    expect(document.activeElement).not.toBe(input);
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: '35' } });
    expect(onChange).toHaveBeenLastCalledWith(24);
    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    fireEvent.click(screen.getByText('8'));
    expect(onChange).toHaveBeenLastCalledWith(8);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(trigger);
    await screen.findByRole('dialog');
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
