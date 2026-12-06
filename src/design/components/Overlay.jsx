// Overlays: Tooltip, Dialog. Adapts @radix-ui/react-tooltip and @radix-ui/react-dialog.
// Adaptation: paper surface, 1px ink border, 12 to 20px radius, saffron focus ring, no Radix default look.
import * as T from '@radix-ui/react-tooltip';
import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { IconButton } from './Button.jsx';

/** @param {{content:any, children:any, side?:string}} p */
export function Tooltip({ content, children, side = 'top' }) {
  return (
    <T.Provider delayDuration={200}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal><T.Content className="at-tip" side={side} sideOffset={6}>{content}</T.Content></T.Portal>
      </T.Root>
    </T.Provider>
  );
}

/** @param {{open?:boolean, onOpenChange?:(o:boolean)=>void, title:string, description?:string, trigger?:any, children?:any}} p */
export function Dialog({ open, onOpenChange, title, description, trigger, children }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <D.Trigger asChild>{trigger}</D.Trigger> : null}
      <D.Portal>
        <D.Overlay className="at-overlay" />
        <D.Content className="at-dialog">
          <D.Title style={{ fontFamily: 'var(--font-head)', fontSize: 'var(--fs-4)', margin: '0 0 var(--s-2)', paddingRight: 'var(--s-6)' }}>{title}</D.Title>
          {description ? <D.Description style={{ color: 'var(--ink-2)', margin: '0 0 var(--s-4)' }}>{description}</D.Description> : <D.Description className="at-sr">{title}</D.Description>}
          {children}
          <D.Close asChild><IconButton icon={X} label="Close" className="at-dialog__close" /></D.Close>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
