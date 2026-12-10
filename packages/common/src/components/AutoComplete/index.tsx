import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import clsx from 'clsx';

export interface AutoCompleteOption {
  label: React.ReactNode;
  value: string;
}

export interface AutoCompleteProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'prefix'
  > {
  value?: string;
  onChange?: (value: string) => void;
  onOptionSelect?: (value: string) => void;
  filterOption?: (option: AutoCompleteOption, text: string) => boolean;
  options: AutoCompleteOption[];
  preventEnterSubmit?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  prefix?: React.ReactNode;
  optionsClassName?: string;
  popoverClassName?: string;
  portalContainer?: HTMLElement | null;
}

function scrollToOption(node: HTMLDivElement | null) {
  node?.scrollIntoView?.({ block: 'nearest' });
}

function isFieldSurface(event: React.MouseEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.button !== 0) return false;
  const control = (event.target as Element).closest(
    'input, button, a[href], select, textarea, label, summary, [tabindex], [contenteditable], [role="button"], [role="link"]',
  );
  return !event.currentTarget.contains(control);
}

export const AutoComplete = forwardRef<HTMLInputElement, AutoCompleteProps>(
  function AutoComplete(
    {
      value,
      defaultValue,
      onChange,
      onOptionSelect,
      options: allOptions,
      preventEnterSubmit,
      filterOption,
      allowClear,
      clearLabel = 'Clear',
      disabled,
      readOnly,
      prefix,
      className,
      optionsClassName,
      popoverClassName,
      portalContainer,
      onFocus,
      onClick,
      onBlur,
      onKeyDown,
      ...inputProps
    },
    ref,
  ) {
    const [draft, setDraft] = useState(String(defaultValue ?? ''));
    const [open, setOpen] = useState(false);
    const [activeValue, setActiveValue] = useState<string>();
    const anchor = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => input.current!, []);
    const listId = useId();
    const text = value ?? draft;
    const options = filterOption
      ? allOptions.filter(option => filterOption(option, text))
      : allOptions;
    const invalid = inputProps['aria-invalid'];
    const editable = !disabled && !readOnly;
    const expanded = open && editable && options.length > 0;
    const active = options.findIndex(option => option.value === activeValue);
    const activeOption = expanded ? options[active] : undefined;
    const activeId = activeOption ? `${listId}-${active}` : undefined;

    useEffect(() => {
      const form = input.current?.form;
      if (!form || value !== undefined) return;

      const pending = new Set<number>();
      function reset(event: Event) {
        // React's delegated reset handler can still cancel after a microtask.
        const timer = window.setTimeout(() => {
          pending.delete(timer);
          if (event.defaultPrevented) return;
          setDraft(String(defaultValue ?? ''));
          toggle(false);
        }, 0);
        pending.add(timer);
      }

      form.addEventListener('reset', reset);
      return () => {
        form.removeEventListener('reset', reset);
        pending.forEach(timer => window.clearTimeout(timer));
      };
    }, [value, defaultValue, inputProps.form]);

    function toggle(next: boolean) {
      setOpen(next);
      setActiveValue(undefined);
    }

    function change(next: string, keepOpen = true) {
      if (value === undefined) setDraft(next);
      onChange?.(next);
      toggle(keepOpen);
    }

    function select(next: string) {
      change(next, false);
      onOptionSelect?.(next);
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        !editable ||
        event.nativeEvent.isComposing ||
        event.keyCode === 229
      ) {
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (
          !options.length ||
          event.shiftKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        let next = options.length - 1;
        if (event.key === 'ArrowDown') {
          next = (active + 1) % options.length;
        } else if (active > 0) {
          next = active - 1;
        }
        setOpen(true);
        setActiveValue(options[next]?.value);
      } else if (event.key === 'Enter') {
        if (activeOption || preventEnterSubmit) event.preventDefault();
        if (activeOption) select(activeOption.value);
      } else if (event.key === 'Escape' && expanded) {
        event.preventDefault();
        toggle(false);
      }
    }

    return (
      <Popover.Root open={expanded} onOpenChange={toggle}>
        <Popover.Anchor asChild>
          <div
            ref={anchor}
            onMouseDown={event => {
              if (isFieldSurface(event)) event.preventDefault();
            }}
            onClick={event => {
              if (disabled || !isFieldSurface(event)) return;
              input.current?.focus();
              toggle(true);
            }}
            className={clsx(
              'inline-flex w-full min-w-0 items-center border-solid border-1 border-#d9d9d9 bg-#fff rounded-2px px-11px py-4px',
              'focus-within:border-blue-dark hover:border-blue-dark',
              disabled && 'opacity-50',
              invalid && invalid !== 'false' && 'border-red-normal',
              className,
            )}
          >
            {prefix}
            <input
              autoComplete="off"
              {...inputProps}
              ref={input}
              className="w-0 min-w-0 flex-1 border-none bg-transparent p-0 outline-none"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={expanded}
              aria-controls={expanded ? listId : undefined}
              aria-activedescendant={activeId}
              disabled={disabled}
              readOnly={readOnly}
              value={text}
              onChange={event => change(event.target.value)}
              onFocus={event => {
                toggle(true);
                onFocus?.(event);
              }}
              onClick={event => {
                toggle(true);
                onClick?.(event);
              }}
              onBlur={event => {
                toggle(false);
                onBlur?.(event);
              }}
              onKeyDown={handleKeyDown}
            />
            {allowClear && editable && text && (
              <button
                type="button"
                aria-label={clearLabel}
                className="ml-4px cursor-pointer border-none bg-transparent p-0 text-gray-60 hover:text-gray-100"
                onMouseDown={event => event.preventDefault()}
                onClick={() => {
                  change('');
                  input.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </div>
        </Popover.Anchor>
        <Popover.Portal container={portalContainer}>
          <Popover.Content
            id={listId}
            role="listbox"
            aria-label={inputProps['aria-label'] ?? inputProps.placeholder}
            aria-labelledby={inputProps['aria-labelledby']}
            align="start"
            sideOffset={4}
            collisionPadding={8}
            onMouseDown={event => event.preventDefault()}
            onOpenAutoFocus={event => event.preventDefault()}
            onCloseAutoFocus={event => event.preventDefault()}
            onInteractOutside={event => {
              if (anchor.current?.contains(event.target as Node))
                event.preventDefault();
            }}
            className={clsx(
              'z-1050 overflow-y-auto rounded-4px bg-#fff py-4px text-14px text-gray-80 shadow-lg',
              popoverClassName,
            )}
            style={{
              width: 'var(--radix-popover-trigger-width)',
              maxHeight:
                'min(280px, var(--radix-popover-content-available-height))',
            }}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                ref={index === active ? scrollToOption : undefined}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={
                  activeOption ? index === active : option.value === text
                }
                className={clsx(
                  'cursor-pointer px-11px py-6px whitespace-normal [overflow-wrap:anywhere] hover:bg-blue-04',
                  index === active && 'bg-blue-08',
                  optionsClassName,
                )}
                onClick={() => select(option.value)}
              >
                {option.label}
              </div>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  },
);
