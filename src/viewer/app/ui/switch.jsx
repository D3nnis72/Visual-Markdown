import { Switch as Primitive } from 'radix-ui';
import { cn } from '../lib.js';

export function Switch({ className, ...props }) {
  return (
    <Primitive.Root
      data-slot="switch"
      className={cn(
        'peer inline-flex h-[18px] w-[30px] shrink-0 items-center rounded-full border border-transparent bg-border-strong transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 data-[state=checked]:bg-primary',
        className,
      )}
      {...props}
    >
      <Primitive.Thumb className="pointer-events-none block size-3.5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-150 ease-out data-[state=checked]:translate-x-[13px] data-[state=unchecked]:translate-x-px" />
    </Primitive.Root>
  );
}
