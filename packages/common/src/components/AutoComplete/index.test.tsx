import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Topic0Input } from '../EventLog/Topic0Input';
import { AutoComplete } from './index';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const options = [
  { label: 'Approval(address)', value: '0x11' },
  { label: 'Transfer(address)', value: '0x22' },
];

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

test('keyboard selection follows focus and commits only on Enter', () => {
  const onOptionSelect = vi.fn();
  const onSelect = vi.fn();
  render(
    <AutoComplete
      options={options}
      defaultValue="0x11"
      onSelect={onSelect}
      onOptionSelect={onOptionSelect}
    />,
  );
  const input = screen.getByRole<HTMLInputElement>('combobox');
  act(() => input.focus());
  input.setSelectionRange(0, 2);
  fireEvent.select(input);
  expect(onSelect).toHaveBeenCalledWith(
    expect.objectContaining({ target: input }),
  );
  expect(onOptionSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  const highlighted = screen.getByRole('option', { selected: true });
  expect(highlighted.textContent).toBe('Transfer(address)');
  expect(input.getAttribute('aria-activedescendant')).toBe(highlighted.id);
  expect(input.value).toBe('0x11');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(screen.getByRole('option', { selected: true }).textContent).toBe(
    'Approval(address)',
  );
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(onOptionSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onOptionSelect).toHaveBeenCalledWith('0x22');
  expect(input.value).toBe('0x22');
  expect(screen.queryByRole('listbox')).toBeNull();
});

test('uncontrolled Topic0 filters, selects, clears and resets with its owning form', async () => {
  const onChange = vi.fn();
  render(
    <>
      <form id="search" />
      <Topic0Input
        form="search"
        options={options}
        defaultValue="app"
        onChange={onChange}
        allowClear
      />
    </>,
  );
  const input = screen.getByRole<HTMLInputElement>('combobox');
  expect(input.value).toBe('app');
  fireEvent.change(input, { target: { value: 'tRan' } });
  fireEvent.click(screen.getByRole('option'));
  expect(input.value).toBe('0x22');
  fireEvent.click(screen.getByRole('button'));
  expect(input.value).toBe('');
  expect(screen.getAllByRole('option')).toHaveLength(2);
  input.form!.reset();
  await waitFor(() => expect(input.value).toBe('app'));
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(onChange).toHaveBeenCalledTimes(3);
});

test('a canceled form reset keeps the draft and highlighted option', async () => {
  render(
    <form onReset={event => event.preventDefault()}>
      <AutoComplete options={options} />
      <button type="reset">Reset</button>
    </form>,
  );
  const input = screen.getByRole<HTMLInputElement>('combobox');
  fireEvent.change(input, { target: { value: 'draft' } });
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.click(screen.getByText('Reset'));
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  expect(input.value).toBe('draft');
  expect(screen.getByRole('option', { selected: true }).textContent).toBe(
    'Approval(address)',
  );
});

test('Topic0 respects caller placeholder, clear label and clear visibility', () => {
  const { rerender } = render(
    <Topic0Input value="abc" placeholder="Hash" clearLabel="Remove" />,
  );
  expect(screen.getByPlaceholderText('Hash')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy();
  rerender(<Topic0Input value="abc" allowClear={false} />);
  expect(screen.queryByRole('button')).toBeNull();
});

test('field padding and passive prefix focus the input but prefix controls stay interactive', () => {
  const onClick = vi.fn();
  render(
    <AutoComplete
      options={options}
      prefix={
        <>
          <span>Hash</span>
          <button type="button" onClick={onClick}>
            Help
          </button>
        </>
      }
    />,
  );
  const input = screen.getByRole('combobox');
  const help = screen.getByText('Help');
  fireEvent.mouseDown(help);
  fireEvent.click(help);
  expect(onClick).toHaveBeenCalledOnce();
  expect(document.activeElement).not.toBe(input);
  const field = input.parentElement!;
  fireEvent.mouseDown(field);
  fireEvent.click(field);
  expect(document.activeElement).toBe(input);
  fireEvent.keyDown(input, { key: 'Escape' });
  fireEvent.mouseDown(screen.getByText('Hash'));
  fireEvent.click(screen.getByText('Hash'));
  expect(screen.getByRole('listbox')).toBeTruthy();
});

test('ArrowUp scrolls the last option when reopening inside a custom overlay', () => {
  const overlay = document.createElement('div');
  document.body.append(overlay);
  const scroll = vi.fn();
  const original = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = scroll;
  try {
    render(<AutoComplete options={options} portalContainer={overlay} />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const last = screen.getByRole('option', { selected: true });
    expect(overlay.contains(last)).toBe(true);
    expect(scroll.mock.contexts.at(-1)).toBe(last);
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
  } finally {
    HTMLElement.prototype.scrollIntoView = original;
    overlay.remove();
  }
});

test('respects canceled Enter and leaves modified arrows to the input', () => {
  const onChange = vi.fn();
  render(
    <AutoComplete
      options={options}
      onChange={onChange}
      onKeyDown={event => {
        if (event.key === 'Enter') event.preventDefault();
      }}
    />,
  );
  const input = screen.getByRole('combobox');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  const active = input.getAttribute('aria-activedescendant');
  expect(active).toBeTruthy();
  for (const modifiers of [
    { shiftKey: true, metaKey: true },
    { ctrlKey: true },
    { altKey: true },
  ]) {
    expect(fireEvent.keyDown(input, { key: 'ArrowUp', ...modifiers })).toBe(
      true,
    );
  }
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onChange).not.toHaveBeenCalled();
  expect(input.getAttribute('aria-activedescendant')).toBe(active);
});

test('Topic0 Enter confirms a highlight and prevents implicit submission', () => {
  render(<Topic0Input options={options} />);
  const input = screen.getByRole<HTMLInputElement>('combobox');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
  expect(input.value).toBe('0x11');
  fireEvent.change(input, { target: { value: '0xff' } });
  expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
  expect(input.value).toBe('0xff');
});

test('controlled input respects valid ARIA values and caller updates', () => {
  const { rerender } = render(
    <AutoComplete value="first" options={options} aria-invalid="false" />,
  );
  const input = screen.getByRole<HTMLInputElement>('combobox');
  expect(input.parentElement?.classList.contains('border-red-normal')).toBe(
    false,
  );
  fireEvent.change(input, { target: { value: 'edit' } });
  expect(input.value).toBe('first');
  rerender(
    <AutoComplete value="second" options={options} aria-invalid="spelling" />,
  );
  expect(input.value).toBe('second');
  expect(input.parentElement?.classList.contains('border-red-normal')).toBe(
    true,
  );
});
