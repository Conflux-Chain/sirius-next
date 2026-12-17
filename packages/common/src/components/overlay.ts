import type { HTMLAttributes, ReactNode } from 'react';

type Side = 'top' | 'right' | 'bottom' | 'left';
type Align = 'start' | 'end';

interface PositioningOptions {
  placement?: Side | `${Side}-${Align}` | 'auto';
  gutter?: number;
  offset?: { mainAxis?: number; crossAxis?: number };
  overflowPadding?: number;
  flip?: boolean;
  sameWidth?: boolean;
  fitViewport?: boolean;
}

export interface OverlayProps {
  id?: string;
  open?: boolean;
  onOpen?: VoidFunction;
  onClose?: VoidFunction;
  arrow?: boolean;
  portalled?: boolean;
  positioning?: PositioningOptions;
  className?: string;
  containerClassName?: string;
  triggerProps?: HTMLAttributes<HTMLElement>;
  children?: ReactNode;
}

export function getOverlayLayout(
  positioning: PositioningOptions = {},
  arrowSize: number,
  color: string,
) {
  const { placement = 'top', offset, gutter = 8 } = positioning;
  const direction = placement === 'auto' ? 'bottom' : placement;
  const [side, align] = direction.split('-') as [Side, Align?];

  return {
    contentProps: {
      side,
      align,
      // Radix adds the full arrow height. Our square straddles the edge.
      sideOffset: (offset?.mainAxis ?? gutter) - arrowSize / 2,
      alignOffset: (align === 'end' ? -1 : 1) * (offset?.crossAxis ?? 0),
      arrowPadding: 8,
      collisionPadding: positioning.overflowPadding ?? 8,
      sticky: 'always' as const,
      avoidCollisions: positioning.flip ?? true,
      style: {
        width: positioning.sameWidth
          ? 'var(--radix-popper-anchor-width)'
          : undefined,
        maxWidth: positioning.fitViewport
          ? 'var(--radix-popper-available-width)'
          : undefined,
        maxHeight: positioning.fitViewport
          ? 'var(--radix-popper-available-height)'
          : undefined,
      },
    },
    arrowProps: {
      'data-part': 'arrow',
      'aria-hidden': true,
      width: arrowSize,
      height: arrowSize,
      fill: 'none',
      style: {
        backgroundColor: color,
        transform: 'translateY(-50%) rotate(45deg)',
        // Keep the arrow at the nearest edge when the anchor is off-center.
        visibility: 'visible' as const,
      },
    },
  };
}
