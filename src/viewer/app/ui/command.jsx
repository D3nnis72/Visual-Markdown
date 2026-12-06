import { Command as Cmdk } from 'cmdk';
import { Search } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { cn } from '../lib.js';

// shadcn/ui command palette: cmdk inside a Radix dialog.
export function CommandDialog({ open, onOpenChange, label, children }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-150" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[16vh] left-1/2 z-50 w-[min(620px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-xl border border-border-strong bg-popover text-popover-foreground shadow-2xl shadow-black/40 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] data-[state=open]:slide-in-from-top-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] duration-150"
        >
          <Dialog.Title className="sr-only">{label}</Dialog.Title>
          <Cmdk loop className="flex flex-col">{children}</Cmdk>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function CommandInput({ className, ...props }) {
  return (
    <div className="flex h-12 items-center gap-2.5 border-b border-border px-4">
      <Search className="size-4 shrink-0 text-muted-foreground" />
      <Cmdk.Input className={cn('h-full flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-subtle-foreground', className)} {...props} />
    </div>
  );
}

export const CommandList = ({ className, ...props }) => (
  <Cmdk.List className={cn('max-h-[min(400px,55vh)] scroll-py-2 overflow-y-auto p-2', className)} {...props} />
);
export const CommandEmpty = props => <Cmdk.Empty className="py-10 text-center text-[13px] text-muted-foreground" {...props} />;
export const CommandGroup = ({ className, ...props }) => (
  <Cmdk.Group
    className={cn('[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-subtle-foreground [&_[cmdk-group-heading]]:uppercase', className)}
    {...props}
  />
);
export const CommandItem = ({ className, ...props }) => (
  <Cmdk.Item
    className={cn('flex h-10 cursor-default select-none items-center gap-3 rounded-lg px-2.5 text-[13.5px] outline-none data-[selected=true]:bg-active', className)}
    {...props}
  />
);
