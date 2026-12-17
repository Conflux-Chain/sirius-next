import { createRef } from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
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
  test('uses the child button as the only trigger and composes its props', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const onTriggerClick = vi.fn();
    const { container } = render(
      <Popover
        asChild
        content="Details"
        className="popover"
        triggerProps={{ onClick: onTriggerClick }}
      >
        <button ref={ref} className="child" onClick={onClick}>
          Open
        </button>
      </Popover>,
    );
    const trigger = screen.getByRole('button');
    expect(container.firstElementChild).toBe(trigger);
    expect(ref.current).toBe(trigger);
    expect(trigger.matches('.popover.child')).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    // Native buttons dispatch their own click on keyboard activation.
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(onClick).toHaveBeenCalledOnce();
    expect(onTriggerClick).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  test('preserves link semantics and lets the child cancel opening', () => {
    const onOpen = vi.fn();
    render(
      <Popover asChild content="Details" onOpen={onOpen}>
        <a href="#more" onClick={event => event.preventDefault()}>
          More
        </a>
      </Popover>,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.click(link);
    expect(onOpen).not.toHaveBeenCalled();
  });

  test('preserves trigger props on asChild when content is empty', () => {
    const onChildClick = vi.fn();
    const onTriggerClick = vi.fn();
    render(
      <Popover
        asChild
        id="empty-trigger"
        className="popover"
        triggerProps={{ onClick: onTriggerClick }}
      >
        <button className="child" onClick={onChildClick}>
          No content
        </button>
      </Popover>,
    );
    const trigger = screen.getByRole('button');
    expect(trigger.id).toBe('empty-trigger');
    expect(trigger.matches('.sirius-popover-trigger.popover.child')).toBe(true);
    fireEvent.click(trigger);
    expect(onChildClick).toHaveBeenCalledOnce();
    expect(onTriggerClick).toHaveBeenCalledOnce();
  });

  test('keeps the trigger handler when the empty child has an undefined handler', () => {
    const onClick = vi.fn();
    render(
      <Popover asChild triggerProps={{ onClick }}>
        <button onClick={undefined}>Details</button>
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  test.each([undefined, 'Details'])(
    'merges and deduplicates description IDs with content=%s',
    content => {
      render(
        <Popover
          asChild
          content={content}
          triggerProps={{ 'aria-describedby': 'shared trigger-hint' }}
        >
          <button aria-describedby="child-hint shared">More</button>
        </Popover>,
      );
      expect(screen.getByRole('button').getAttribute('aria-describedby')).toBe(
        'child-hint shared trigger-hint',
      );
    },
  );

  test('empty asChild triggers only submit a form when explicitly requested', () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Popover asChild>
          <button>Details</button>
        </Popover>
        <Popover asChild>
          <button type="submit">Save</button>
        </Popover>
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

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
  test.each([
    ['Enter', 'decimals'],
    [' ', 'pow'],
  ] as const)(
    'moves focus into options on %s in %s mode without stealing pointer focus',
    async (key, mode) => {
      const onChange = vi.fn();
      render(
        <>
          <DecimalsSelect mode={mode} value={18} max={24} onChange={onChange} />
          <button>Next</button>
        </>,
      );
      const trigger = screen.getByRole('button', { expanded: false });
      trigger.focus();
      fireEvent.keyDown(trigger, { key });
      const dialog = await screen.findByRole('dialog');
      const firstPreset = within(dialog).getByRole('button', { name: /18$/ });
      await waitFor(() => expect(document.activeElement).toBe(firstPreset));
      const input = within(dialog).getByRole('textbox');
      input.focus();
      fireEvent.change(input, { target: { value: '35' } });
      expect(onChange).toHaveBeenLastCalledWith(24);
      fireEvent.keyDown(input, { key: 'Escape' });
      await waitFor(() => expect(document.activeElement).toBe(trigger));

      fireEvent.pointerDown(trigger);
      fireEvent.click(trigger);
      const reopenedDialog = await screen.findByRole('dialog');
      const reopenedInput = within(reopenedDialog).getByRole('textbox');
      const reopenedFirstPreset = within(reopenedDialog).getByRole('button', {
        name: /18$/,
      });
      expect(document.activeElement).not.toBe(reopenedInput);
      expect(document.activeElement).not.toBe(reopenedFirstPreset);
      const preset = within(reopenedDialog).getByRole('button', { name: /6$/ });
      expect(preset.getAttribute('type')).toBe('button');
      fireEvent.click(preset);
      expect(onChange).toHaveBeenLastCalledWith(6);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    },
  );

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
