import {
  cloneElement,
  Fragment,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from 'react';
import * as Primitive from '@radix-ui/react-popover';
import { Slot } from '@radix-ui/react-slot';
import clsx from 'clsx';
import { cn } from 'src/utils';
import { getOverlayLayout, type OverlayProps } from '../overlay';

export interface PopoverProps extends OverlayProps {
  content?: ReactNode;
  /** Use a single focusable child that forwards its ref and trigger props. */
  asChild?: boolean;
  closeOnEsc?: boolean;
  closeOnInteractOutside?: boolean;
  autoFocus?: boolean;
}

export const Popover: React.FC<PopoverProps> = ({
  id,
  content,
  asChild = false,
  children,
  positioning,
  className,
  containerClassName,
  triggerProps,
  arrow = true,
  portalled = true,
  closeOnEsc = true,
  closeOnInteractOutside = true,
  autoFocus = true,
  open,
  onOpen,
  onClose,
}) => {
  const triggerClass = cn(
    'sirius-popover-trigger',
    className,
    triggerProps?.className,
  );
  if (!content) {
    if (!asChild) {
      return (
        <span id={id} {...triggerProps} className={triggerClass}>
          {children}
        </span>
      );
    }
    if (!isValidElement<ComponentProps<'button'>>(children)) {
      return <>{children}</>;
    }

    // Match Radix Trigger's default even when the popover has no content.
    const child =
      children.type === 'button' && children.props.type == null
        ? cloneElement(children, { type: 'button' })
        : children;
    return (
      <Slot id={id} {...triggerProps} className={triggerClass}>
        {child}
      </Slot>
    );
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    triggerProps?.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  }

  const Portal = portalled ? Primitive.Portal : Fragment;
  const { contentProps, arrowProps } = getOverlayLayout(
    positioning,
    arrow ? 12 : 0,
    '#fff',
  );
  return (
    <Primitive.Root
      open={open}
      onOpenChange={next => (next ? onOpen?.() : onClose?.())}
    >
      <Primitive.Trigger
        asChild
        id={id}
        role={asChild ? undefined : 'button'}
        tabIndex={asChild ? undefined : 0}
        data-scope="popover"
        data-part="trigger"
        {...triggerProps}
        className={triggerClass}
        onKeyDown={asChild ? triggerProps?.onKeyDown : handleTriggerKeyDown}
      >
        {asChild ? children : <span>{children}</span>}
      </Primitive.Trigger>
      <Portal>
        <Primitive.Content
          {...contentProps}
          data-scope="popover"
          data-part="positioner"
          className={clsx(
            'ui-popover sirius-popover-container',
            'text-#333 text-14px lh-[1.5715] font-400 ws-normal cursor-auto text-left select-text z-1030 text-transform-none filter-drop-shadow',
            containerClassName,
          )}
          onOpenAutoFocus={event => {
            if (!autoFocus) event.preventDefault();
          }}
          onEscapeKeyDown={event => {
            if (!closeOnEsc) event.preventDefault();
          }}
          onInteractOutside={event => {
            if (!closeOnInteractOutside) event.preventDefault();
          }}
        >
          {arrow && <Primitive.Arrow {...arrowProps} />}
          <div
            data-scope="popover"
            data-part="content"
            className="sirius-popover-content px-12px py-16px shadow decoration-none rounded-5px bg-#fff bg-clip-padding"
          >
            {content}
          </div>
        </Primitive.Content>
      </Portal>
    </Primitive.Root>
  );
};
