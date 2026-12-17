import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import * as Popper from '@radix-ui/react-popper';
import { useClickAway } from '../../utils/hooks/useClickAway';
import { cn } from 'src/utils';
import { getOverlayLayout, type OverlayProps } from '../overlay';

export interface TooltipProps extends OverlayProps {
  title?: React.ReactNode;
  openDelay?: number;
  closeDelay?: number;
  closeOnPointerDown?: boolean;
  closeOnEscape?: boolean;
  interactive?: boolean;
}

type ActiveTooltip = {
  dismiss: VoidFunction;
  contains: (target: Node | null) => boolean;
};

// A child portal belongs to its parent's focus boundary even outside its DOM.
const ActiveTooltipContext = createContext<
  React.MutableRefObject<ActiveTooltip | undefined>
>({ current: undefined });

function onTrigger<E extends React.SyntheticEvent>(
  handler: ((event: E) => void) | undefined,
  action: (event: E) => void,
) {
  return (event: E) => {
    handler?.(event);
    if (!event.defaultPrevented) action(event);
  };
}

export const Tooltip: React.FC<TooltipProps> = ({
  id,
  title,
  children,
  positioning,
  className,
  containerClassName,
  triggerProps,
  portalled = true,
  arrow = true,
  interactive = true,
  openDelay = 0,
  closeDelay = 200,
  closeOnPointerDown = false,
  closeOnEscape = true,
  open,
  onOpen,
  onClose,
}) => {
  const uniqueId = useId();
  const contentId = `tooltip:${id ?? uniqueId}:content`;
  const activeTooltip = useContext(ActiveTooltipContext);
  const activeChild = useRef<ActiveTooltip>();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hovered = useRef<'trigger' | 'content'>();
  const pointerDownInContent = useRef(false);
  const [localOpen, setLocalOpen] = useState(false);
  const [pending, setPending] = useState<boolean>();
  const enabled = Boolean(title);
  const visible = enabled && (open ?? localOpen);
  const callbacks = useRef({ onOpen, onClose });

  // Updated callbacks should not restart a delay or reclaim the active tooltip.
  useEffect(() => {
    callbacks.current = { onOpen, onClose };
  }, [onOpen, onClose]);

  const changeOpen = useCallback(
    (next: boolean) => {
      setPending(undefined);
      if (next === visible) return;
      if (open === undefined) setLocalOpen(next);
      if (next) callbacks.current.onOpen?.();
      else callbacks.current.onClose?.();
    },
    [visible, open],
  );

  function schedule(next: boolean) {
    const delay = next ? openDelay : closeDelay;
    if (next === visible || delay <= 0) changeOpen(next);
    else setPending(next);
  }

  useEffect(() => {
    if (!enabled) {
      hovered.current = undefined;
      setPending(undefined);
      setLocalOpen(false);
      return;
    }
    if (pending === undefined) return;
    const timer = window.setTimeout(
      () => changeOpen(pending),
      pending ? openDelay : closeDelay,
    );
    return () => window.clearTimeout(timer);
  }, [pending, enabled, openDelay, closeDelay, changeOpen]);

  const dismiss = useCallback(() => changeOpen(false), [changeOpen]);
  useClickAway([triggerRef, contentRef], dismiss, visible);

  const contains = useCallback(
    (target: Node | null): boolean =>
      Boolean(
        triggerRef.current?.contains(target) ||
          contentRef.current?.contains(target) ||
          activeChild.current?.contains(target),
      ),
    [],
  );

  useEffect(() => {
    if (!visible) return;
    activeTooltip.current?.dismiss();
    const current = { dismiss, contains };
    activeTooltip.current = current;
    return () => {
      pointerDownInContent.current = false;
      if (hovered.current === 'content') hovered.current = undefined;
      if (activeTooltip.current === current) activeTooltip.current = undefined;
    };
  }, [visible, dismiss, contains, activeTooltip]);

  useEffect(() => {
    if (!visible && !pending) return;
    function onKeyDown(event: KeyboardEvent) {
      if (closeOnEscape && event.key === 'Escape') dismiss();
    }
    function onScroll(event: Event) {
      if (
        event.target instanceof Node &&
        (contentRef.current?.contains(event.target) ||
          activeChild.current?.contains(event.target))
      )
        return;
      dismiss();
    }
    function clearContentPointerDown() {
      pointerDownInContent.current = false;
    }
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('pointerup', clearContentPointerDown, true);
    window.addEventListener('mouseup', clearContentPointerDown, true);
    window.addEventListener('pointercancel', clearContentPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('pointerup', clearContentPointerDown, true);
      window.removeEventListener('mouseup', clearContentPointerDown, true);
      window.removeEventListener(
        'pointercancel',
        clearContentPointerDown,
        true,
      );
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, pending, dismiss, closeOnEscape]);

  const triggerClass = cn(className, triggerProps?.className);
  if (!enabled) return <span className={triggerClass}>{children}</span>;

  function hover(event: React.PointerEvent) {
    if (event.pointerType === 'touch') return;
    const area =
      event.currentTarget === triggerRef.current ? 'trigger' : 'content';
    if (hovered.current === area) return;
    hovered.current = area;
    schedule(true);
  }

  function leave(event: React.PointerEvent) {
    if (event.pointerType === 'touch') return;
    hovered.current = undefined;
    if (!contains(document.activeElement)) schedule(false);
  }

  function handleBlur({ relatedTarget }: React.FocusEvent) {
    if (
      hovered.current ||
      (pointerDownInContent.current && !relatedTarget) ||
      (relatedTarget instanceof Node && contains(relatedTarget))
    )
      return;
    schedule(false);
  }

  function markContentPointerDown() {
    pointerDownInContent.current = true;
  }

  const describedBy =
    Array.from(
      new Set(
        [
          ...(triggerProps?.['aria-describedby']?.trim().split(/\s+/) ?? []),
          ...(visible ? [contentId] : []),
        ].filter(Boolean),
      ),
    ).join(' ') || undefined;

  const trigger = (
    <span
      id={`tooltip:${id ?? uniqueId}:trigger`}
      {...triggerProps}
      ref={triggerRef}
      className={triggerClass}
      data-scope="tooltip"
      data-part="trigger"
      data-state={visible ? 'open' : 'closed'}
      data-expanded={visible ? '' : undefined}
      aria-describedby={describedBy}
      onPointerEnter={onTrigger(triggerProps?.onPointerEnter, hover)}
      onPointerMove={onTrigger(triggerProps?.onPointerMove, hover)}
      onPointerLeave={onTrigger(triggerProps?.onPointerLeave, leave)}
      onPointerCancel={onTrigger(triggerProps?.onPointerCancel, leave)}
      onPointerDown={onTrigger(triggerProps?.onPointerDown, () => {
        if (closeOnPointerDown) dismiss();
      })}
      onClick={onTrigger(triggerProps?.onClick, () =>
        changeOpen(!closeOnPointerDown),
      )}
      onFocus={onTrigger(triggerProps?.onFocus, () => {
        pointerDownInContent.current = false;
        changeOpen(true);
      })}
      onBlur={onTrigger(triggerProps?.onBlur, handleBlur)}
    >
      {children}
    </span>
  );
  if (!visible || typeof document === 'undefined') return trigger;

  const { contentProps, arrowProps } = getOverlayLayout(
    positioning,
    arrow ? 6 : 0,
    '#333',
  );
  const layer = (
    <Popper.Root>
      <Popper.Anchor virtualRef={triggerRef} />
      <Popper.Content
        {...contentProps}
        ref={contentRef}
        data-scope="tooltip"
        data-part="positioner"
        className={cn(
          'ui-tooltip sirius-next-tooltip',
          'lh-normal max-w-320px z-1070 w-max min-w-unset!',
          'all-[a]:text-[var(--theme-color-blue0)] all-[a:hover]:text-[var(--theme-color-blue2)]',
          !interactive && 'pointer-events-none',
          containerClassName,
        )}
        onFocus={() => {
          pointerDownInContent.current = false;
          setPending(undefined);
        }}
        onBlur={handleBlur}
        onPointerEnter={hover}
        onPointerLeave={leave}
        onPointerCancel={leave}
        onPointerDownCapture={markContentPointerDown}
        onMouseDownCapture={markContentPointerDown}
        onMouseDown={event => event.stopPropagation()}
        onClick={event => {
          pointerDownInContent.current = false;
          event.stopPropagation();
        }}
      >
        {arrow && <Popper.Arrow {...arrowProps} />}
        <div
          id={contentId}
          role="tooltip"
          data-scope="tooltip"
          data-part="content"
          data-state="open"
          className="px-8px py-6px text-12px text-#fff text-left shadow break-words ws-normal bg-#333 min-w-30px min-h-32px decoration-none rounded-2px"
        >
          <ActiveTooltipContext.Provider value={activeChild}>
            {title}
          </ActiveTooltipContext.Provider>
        </div>
      </Popper.Content>
    </Popper.Root>
  );

  return (
    <>
      {trigger}
      {portalled ? createPortal(layer, document.body) : layer}
    </>
  );
};
