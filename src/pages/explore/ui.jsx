// Small themed wrappers over Radix primitives for Part 4: Tabs, Toggle (switch with label), Sheet (dialog / bottom sheet).
// Adaptation: Radix gives behaviour and accessibility only; every look comes from the d4-* classes in discovery.css,
// which use design tokens. The @design contract lists Tabs/Switch/Dialog but not their props, so these wrappers
// keep Part 4 independent of that API (see HANDOFF, Contract concerns).
import * as RTabs from '@radix-ui/react-tabs';
import * as RSwitch from '@radix-ui/react-switch';
import * as RDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import './discovery.css';

/**
 * @param {{items:{value:string,label:string,icon?:JSX.Element,content:JSX.Element}[], value:string, onValueChange:(v:string)=>void, label:string}} p
 */
export function Tabs({ items, value, onValueChange, label }) {
  return (
    <RTabs.Root value={value} onValueChange={onValueChange} className="d4-tabs-root">
      <RTabs.List aria-label={label} className="d4-tabs">
        {items.map((i) => (
          <RTabs.Trigger key={i.value} value={i.value} className="d4-tab">{i.icon}{i.label}</RTabs.Trigger>
        ))}
      </RTabs.List>
      {items.map((i) => (
        <RTabs.Content key={i.value} value={i.value} className="d4-tabpanel">{i.content}</RTabs.Content>
      ))}
    </RTabs.Root>
  );
}

/** @param {{checked:boolean, onChange:(v:boolean)=>void, label:string, hint?:string, id:string}} p */
export function Toggle({ checked, onChange, label, hint, id }) {
  return (
    <div className="d4-toggle">
      <RSwitch.Root id={id} checked={checked} onCheckedChange={onChange} className="d4-switch">
        <RSwitch.Thumb className="d4-switch-thumb" />
      </RSwitch.Root>
      <label htmlFor={id}>
        <span>{label}</span>
        {hint ? <small>{hint}</small> : null}
      </label>
    </div>
  );
}

/** @param {{open:boolean, onOpenChange:(v:boolean)=>void, title:string, children:any, side?:'bottom'|'center'}} p */
export function Sheet({ open, onOpenChange, title, children, side = 'bottom' }) {
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <RDialog.Portal>
        <RDialog.Overlay className="d4-overlay" />
        <RDialog.Content className={`d4-sheet d4-sheet-${side}`} aria-describedby={undefined}>
          <div className="d4-sheet-head">
            <RDialog.Title>{title}</RDialog.Title>
            <RDialog.Close className="d4-ctl" aria-label="Close"><X size={20} aria-hidden="true" /></RDialog.Close>
          </div>
          <div className="d4-sheet-body">{children}</div>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}
