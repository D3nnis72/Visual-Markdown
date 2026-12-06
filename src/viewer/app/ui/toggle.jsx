import { Toggle as Primitive } from 'radix-ui';
import { cn } from '../lib.js';

// Chip-shaped toggle, like the display property chips in Linear.
export function Toggle({ className, ...props }) {
  return (
    <Primitive.Root
      data-slot="toggle"
      className={cn(
        'inline-flex h-6 items-center rounded-md border border-border px-2 text-xs text-muted-foreground transition-colors duration-100 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 data-[state=on]:border-border-strong data-[state=on]:bg-active data-[state=on]:text-foreground',
        className,
      )}
      {...props}
    />
  );
}
