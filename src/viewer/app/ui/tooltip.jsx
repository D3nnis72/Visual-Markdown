import { Tooltip as Primitive } from 'radix-ui';
import { cn } from '../lib.js';

export const TooltipProvider = props => <Primitive.Provider delayDuration={400} skipDelayDuration={200} {...props} />;

export function Tooltip({ content, shortcut, children, side = 'bottom' }) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          side={side}
          sideOffset={6}
          className={cn(
            'z-50 flex items-center gap-2 rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-lg',
            'animate-in fade-in-0 zoom-in-[0.97] duration-100 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          )}
        >
          {content}
          {shortcut && <Kbd>{shortcut}</Kbd>}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

export function Kbd({ children, className }) {
  return (
    <kbd className={cn('inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-border px-1 font-sans text-[11px] text-muted-foreground', className)}>
      {children}
    </kbd>
  );
}
