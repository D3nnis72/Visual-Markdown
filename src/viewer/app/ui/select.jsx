import { Check, ChevronDown } from 'lucide-react';
import { Select as Primitive } from 'radix-ui';
import { cn } from '../lib.js';

export const Select = Primitive.Root;
export const SelectValue = Primitive.Value;

export function SelectTrigger({ className, children, ...props }) {
  return (
    <Primitive.Trigger
      data-slot="select-trigger"
      className={cn(
        'inline-flex h-7 min-w-32 items-center justify-between gap-2 rounded-md border border-border bg-panel px-2.5 text-[13px] text-foreground transition-colors duration-100 outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/60 data-[state=open]:bg-hover',
        className,
      )}
      {...props}
    >
      {children}
      <Primitive.Icon asChild><ChevronDown className="size-3.5 text-muted-foreground" /></Primitive.Icon>
    </Primitive.Trigger>
  );
}

export function SelectContent({ className, children, ...props }) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        data-slot="select-content"
        position="popper"
        sideOffset={4}
        className={cn(
          'z-50 min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl shadow-black/20',
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] duration-100',
          className,
        )}
        {...props}
      >
        <Primitive.Viewport>{children}</Primitive.Viewport>
      </Primitive.Content>
    </Primitive.Portal>
  );
}

export function SelectItem({ className, children, ...props }) {
  return (
    <Primitive.Item
      data-slot="select-item"
      className={cn(
        'relative flex h-7 cursor-default select-none items-center rounded-md pr-7 pl-2 text-[13px] outline-none data-[highlighted]:bg-hover',
        className,
      )}
      {...props}
    >
      <Primitive.ItemText>{children}</Primitive.ItemText>
      <Primitive.ItemIndicator className="absolute right-2 inline-flex"><Check className="size-3.5" /></Primitive.ItemIndicator>
    </Primitive.Item>
  );
}
