import { act, fireEvent, render, screen } from '@testing-library/react';
import copyToClipboard from 'copy-to-clipboard';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CopyButton } from '../CopyButton';
import { Text } from '../Text';
import { Tooltip } from './index';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => true) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../../store', async importOriginal => ({
  ...(await importOriginal<typeof import('../../store')>()),
  useI18n: () => ({
    translations: {
      general: {
        copyButton: { copyToClipboard: 'Copy address', success: 'Copied' },
      },
    },
  }),
}));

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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Tooltip', () => {
  test('keeps portalled text selectable without bubbling to its parent', async () => {
    const onClick = vi.fn();
    const { container } = render(
      <div onClick={onClick} onMouseDown={onClick}>
        <Text tag="span" hoverValue="Full address">
          Short
        </Text>
      </div>,
    );
    const trigger = container.querySelector('span[data-part="trigger"]')!;
    fireEvent.pointerMove(trigger);
    const tip = await screen.findByRole('tooltip');
    expect(container.contains(tip)).toBe(false);
    expect(tip.dataset.scope).toBe('tooltip');
    expect(trigger.getAttribute('aria-describedby')).toBe(tip.id);
    expect(tip.matches('.sirius-next-tooltip > [data-part="content"]')).toBe(
      true,
    );
    // Scan's transaction previews use 1030 and dropdowns use 1050.
    expect(tip.parentElement?.classList).toContain('z-1070');
    const text = screen.getByText('Full address');
    fireEvent.mouseDown(text);
    fireEvent.click(text);
    expect(window.getSelection()?.toString()).toBe('Full address');
    expect(onClick).not.toHaveBeenCalled();
  });

  test('allows crossing the gap and delays closing until leaving the content', async () => {
    vi.useFakeTimers();
    render(<Tooltip title="Details">Address</Tooltip>);
    const trigger = screen.getByText('Address');
    fireEvent.pointerMove(trigger);
    await act(() => vi.advanceTimersByTimeAsync(0));
    const tip = screen.getByRole('tooltip');
    fireEvent.pointerLeave(trigger);
    await act(() => vi.advanceTimersByTimeAsync(100));
    fireEvent.pointerEnter(tip);
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByRole('tooltip')).toBe(tip);
    fireEvent.pointerLeave(tip);
    await act(() => vi.advanceTimersByTimeAsync(199));
    expect(screen.getByRole('tooltip')).toBe(tip);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test.each([true, false])(
    'closes after focus leaves the trigger and content (portalled=%s)',
    async portalled => {
      vi.useFakeTimers();
      render(
        <>
          <Tooltip
            portalled={portalled}
            title={
              <>
                <a href="#details">Details</a>
                <button>Action</button>
              </>
            }
          >
            <button>More</button>
          </Tooltip>
          <button>Outside</button>
        </>,
      );
      const trigger = screen.getByText('More');
      act(() => trigger.focus());
      const link = screen.getByRole('link');
      const action = screen.getByText('Action');
      const outside = screen.getByText('Outside');
      for (const target of [link, action, trigger, link]) {
        act(() => target.focus());
        await act(() => vi.advanceTimersByTimeAsync(200));
        expect(document.activeElement).toBe(target);
        expect(screen.getByRole('tooltip')).toBeTruthy();
      }
      act(() => outside.focus());
      await act(() => vi.advanceTimersByTimeAsync(199));
      expect(screen.getByRole('tooltip')).toBeTruthy();
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(screen.queryByRole('tooltip')).toBeNull();
    },
  );

  test('keeps the tooltip while hovered and cancels a pending close on content focus', async () => {
    vi.useFakeTimers();
    render(
      <>
        <Tooltip title={<button>Action</button>}>
          <button>More</button>
        </Tooltip>
        <button>Outside</button>
      </>,
    );
    act(() => screen.getByText('More').focus());
    const action = screen.getByText('Action');
    const outside = screen.getByText('Outside');
    fireEvent.pointerEnter(action);
    act(() => action.focus());
    act(() => outside.focus());
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.pointerLeave(action);
    await act(() => vi.advanceTimersByTimeAsync(100));
    act(() => action.focus());
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(document.activeElement).toBe(action);
    act(() => outside.focus());
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('includes nested portal content in the parent focus boundary', () => {
    render(
      <>
        <Tooltip
          closeDelay={0}
          title={
            <Tooltip closeDelay={0} title={<a href="#inner">Inner</a>}>
              <button>Child</button>
            </Tooltip>
          }
        >
          <button>Parent</button>
        </Tooltip>
        <button>Outside</button>
      </>,
    );
    act(() => screen.getByText('Parent').focus());
    act(() => screen.getByText('Child').focus());
    const link = screen.getByRole('link');
    act(() => link.focus());
    expect(document.activeElement).toBe(link);
    expect(screen.getAllByRole('tooltip')).toHaveLength(2);
    act(() => screen.getByText('Outside').focus());
    expect(screen.queryAllByRole('tooltip')).toHaveLength(0);
  });

  test('ignores internal scroll events inside tooltip content while dismissing on external scroll', async () => {
    render(
      <Tooltip
        title={
          <div data-testid="scrollable-content" style={{ overflowY: 'auto' }}>
            Scrollable details
          </div>
        }
      >
        Trigger
      </Tooltip>,
    );
    fireEvent.pointerMove(screen.getByText('Trigger'));
    const scrollable = await screen.findByTestId('scrollable-content');
    fireEvent.scroll(scrollable);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('keeps tooltip open when pressing non-focusable content blurs the focused trigger', async () => {
    render(
      <Tooltip
        closeDelay={0}
        title={
          <div
            onClick={event => {
              event.preventDefault();
              event.stopPropagation();
              const range = document.createRange();
              range.selectNodeContents(event.currentTarget);
              const selection = window.getSelection();
              selection?.removeAllRanges();
              selection?.addRange(range);
            }}
          >
            Full address
          </div>
        }
      >
        <a href="#address">Short</a>
      </Tooltip>,
    );
    const link = screen.getByRole('link');
    act(() => link.focus());
    const text = await screen.findByText('Full address');
    fireEvent.pointerDown(text);
    fireEvent.mouseDown(text);
    fireEvent.blur(link, { relatedTarget: null });
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.pointerUp(text);
    fireEvent.mouseUp(text);
    fireEvent.click(text);
    expect(window.getSelection()?.toString()).toBe('Full address');
    fireEvent.click(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('preserves existing aria-describedby IDs on the trigger', async () => {
    const { container } = render(
      <Tooltip
        title="Details"
        triggerProps={{ 'aria-describedby': 'existing-hint' }}
      >
        More
      </Tooltip>,
    );
    const trigger = container.querySelector('span[data-part="trigger"]')!;
    expect(trigger.getAttribute('aria-describedby')).toBe('existing-hint');
    fireEvent.pointerMove(trigger);
    const tip = await screen.findByRole('tooltip');
    expect(trigger.getAttribute('aria-describedby')).toBe(
      `existing-hint ${tip.id}`,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger.getAttribute('aria-describedby')).toBe('existing-hint');
  });

  test('retains copy feedback on click and resets it after dismissal', async () => {
    render(<CopyButton copyText="0x123">Copy</CopyButton>);
    const copy = screen.getByText('Copy');
    fireEvent.pointerMove(copy);
    expect(await screen.findByText('Copy address')).toBeTruthy();
    fireEvent.pointerDown(copy);
    fireEvent.click(copy);
    expect(screen.getByRole('tooltip').textContent).toBe('Copied');
    fireEvent.click(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.click(copy);
    expect(await screen.findByText('Copied')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.pointerLeave(copy);
    fireEvent.pointerMove(copy);
    expect(await screen.findByText('Copy address')).toBeTruthy();
  });

  test('keeps the pivot tooltip open while copying its block height', async () => {
    render(
      <Tooltip
        title={
          <div>
            Pivot block 123456
            <CopyButton copyText="123456">Copy height</CopyButton>
          </div>
        }
      >
        Base fee change
      </Tooltip>,
    );
    const trigger = screen.getByText('Base fee change');
    fireEvent.pointerMove(trigger);
    const parent = await screen.findByRole('tooltip');
    fireEvent.pointerLeave(trigger);
    fireEvent.pointerEnter(parent);
    const button = screen.getByText('Copy height');
    fireEvent.pointerMove(button);
    expect(screen.getAllByRole('tooltip')).toHaveLength(2);
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(copyToClipboard).toHaveBeenCalledWith('123456');
    expect(screen.getByText('Copied')).toBeTruthy();
    expect(screen.getByText('Copy height')).toBe(button);
    fireEvent.click(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('limits mutual dismissal to sibling tooltips', async () => {
    render(
      <>
        <Tooltip
          portalled={false}
          title={
            <>
              <Tooltip title="First">One</Tooltip>
              <Tooltip title="Second">Two</Tooltip>
            </>
          }
        >
          Parent
        </Tooltip>
        <Tooltip title="Other">Outside</Tooltip>
      </>,
    );
    fireEvent.pointerMove(screen.getByText('Parent'));
    const parent = await screen.findByRole('tooltip');
    fireEvent.pointerMove(screen.getByText('One'));
    expect(screen.getByText('First')).toBeTruthy();
    fireEvent.pointerMove(screen.getByText('Two'));
    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Second')).toBeTruthy();
    expect(parent.isConnected).toBe(true);
    fireEvent.pointerMove(screen.getByText('Outside'));
    expect(screen.getByRole('tooltip').textContent).toBe('Other');
  });

  test('switches immediately between triggers and closes on scroll', async () => {
    render(
      <>
        <Tooltip title="First">One</Tooltip>
        <Tooltip title="Second">Two</Tooltip>
      </>,
    );
    const first = screen.getByText('One');
    fireEvent.pointerMove(first);
    await screen.findByText('First');
    fireEvent.pointerLeave(first);
    fireEvent.pointerMove(screen.getByText('Two'));
    await screen.findByText('Second');
    expect(screen.queryByText('First')).toBeNull();
    // A single pointer transition fires both leave and enter in the same batch.
    fireEvent(
      screen.getByText('Two'),
      new MouseEvent('pointerout', { bubbles: true, relatedTarget: first }),
    );
    expect(screen.getByRole('tooltip').textContent).toBe('First');
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('a touch tap opens once and touch leave keeps the hint available', async () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    render(
      <Tooltip title="Details" onOpen={onOpen}>
        Address
      </Tooltip>,
    );
    const trigger = screen.getByText('Address');
    const touch = (target: HTMLElement, type: string) =>
      fireEvent(
        target,
        Object.assign(new Event(type, { bubbles: true }), {
          pointerType: 'touch',
        }),
      );
    touch(trigger, 'pointermove');
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    touch(screen.getByRole('tooltip'), 'pointerout');
    await act(() => vi.advanceTimersByTimeAsync(250));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.click(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('cancels delayed opening on leave, scroll, empty title and unmount', async () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    const props = { title: 'Details', openDelay: 100, onOpen };
    const { rerender, unmount } = render(<Tooltip {...props}>More</Tooltip>);
    const trigger = screen.getByText('More');
    fireEvent.pointerMove(trigger);
    fireEvent.pointerLeave(trigger);
    await act(() => vi.advanceTimersByTimeAsync(100));
    fireEvent.pointerMove(trigger);
    fireEvent.scroll(window);
    await act(() => vi.advanceTimersByTimeAsync(100));
    fireEvent.pointerLeave(trigger);
    fireEvent.pointerMove(trigger);
    rerender(
      <Tooltip {...props} title={null}>
        More
      </Tooltip>,
    );
    fireEvent.click(trigger);
    await act(() => vi.advanceTimersByTimeAsync(100));
    rerender(<Tooltip {...props}>More</Tooltip>);
    fireEvent.pointerMove(trigger);
    unmount();
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(onOpen).not.toHaveBeenCalled();
  });

  test('honors controlled visibility, inline rendering and focus dismissal', async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const view = (open: boolean) => (
      <Tooltip
        title="Details"
        open={open}
        onOpen={onOpen}
        onClose={onClose}
        arrow={false}
        portalled={false}
        closeOnEscape={false}
        closeDelay={0}
      >
        <button>More</button>
      </Tooltip>
    );
    const { container, rerender } = render(view(false));
    const trigger = screen.getByRole('button');
    fireEvent.focus(trigger);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.queryByRole('tooltip')).toBeNull();
    rerender(view(true));
    expect(container.contains(await screen.findByRole('tooltip'))).toBe(true);
    expect(container.querySelector('[data-part="arrow"]')).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.blur(trigger);
    expect(onClose).toHaveBeenCalledOnce();
    rerender(view(false));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
