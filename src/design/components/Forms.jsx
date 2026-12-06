// Form controls: Input, SearchField, Select, Switch, Tabs. Adapts @radix-ui/react-select, -switch, -tabs.
// Adaptation: 48px targets, ink borders, saffron focus ring, paper dropdown, no default Radix look.
import { useId, forwardRef } from 'react';
import * as S from '@radix-ui/react-select';
import * as SW from '@radix-ui/react-switch';
import * as TB from '@radix-ui/react-tabs';
import { Search, X, ChevronDown, Check } from 'lucide-react';
import { cx } from './cx.js';

export const Input = forwardRef(function Input({ label, hint, error, id, className, ...rest }, ref) {
  const auto = useId();
  const iid = id || auto;
  return (
    <div className="at-field">
      {label ? <label className="at-label" htmlFor={iid}>{label}</label> : null}
      <input ref={ref} id={iid} className={cx('at-input', className)} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${iid}-e` : hint ? `${iid}-h` : undefined} {...rest} />
      {error ? <span id={`${iid}-e`} className="at-error" role="alert">{error}</span> : hint ? <span id={`${iid}-h`} className="at-hint">{hint}</span> : null}
    </div>
  );
});

/** @param {{value:string, onChange:(v:string)=>void, placeholder?:string, label?:string}} p */
export function SearchField({ value, onChange, placeholder = 'Search', label = 'Search', ...rest }) {
  return (
    <div className="at-search" role="search">
      <Search size={20} strokeWidth={1.5} aria-hidden="true" />
      <input type="search" className="at-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} {...rest} />
      {value ? <button type="button" className="at-iconbtn" aria-label="Clear search" onClick={() => onChange('')}><X size={18} strokeWidth={1.5} /></button> : null}
    </div>
  );
}

/** @param {{value:string, onValueChange:(v:string)=>void, options:{value:string,label:string}[], label?:string, placeholder?:string}} p */
export function Select({ value, onValueChange, options = [], label, placeholder = 'Choose' }) {
  const id = useId();
  return (
    <div className="at-field">
      {label ? <label className="at-label" id={id}>{label}</label> : null}
      <S.Root value={value} onValueChange={onValueChange}>
        <S.Trigger className="at-select__trigger" aria-labelledby={label ? id : undefined}>
          <S.Value placeholder={placeholder} />
          <S.Icon><ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" /></S.Icon>
        </S.Trigger>
        <S.Portal>
          <S.Content className="at-select__content" position="popper" sideOffset={4}>
            <S.Viewport>
              {options.map((o) => (
                <S.Item key={o.value} value={o.value} className="at-select__item">
                  <S.ItemText>{o.label}</S.ItemText>
                  <S.ItemIndicator><Check size={16} strokeWidth={1.5} aria-hidden="true" /></S.ItemIndicator>
                </S.Item>
              ))}
            </S.Viewport>
          </S.Content>
        </S.Portal>
      </S.Root>
    </div>
  );
}

/** @param {{checked:boolean, onCheckedChange:(c:boolean)=>void, label:string}} p */
export function Switch({ checked, onCheckedChange, label, id, ...rest }) {
  const auto = useId();
  const sid = id || auto;
  return (
    <div className="at-switch">
      <SW.Root id={sid} className="at-switch__root" checked={checked} onCheckedChange={onCheckedChange} {...rest}><SW.Thumb className="at-switch__thumb" /></SW.Root>
      <label htmlFor={sid}>{label}</label>
    </div>
  );
}

/** @param {{tabs:{value:string,label:string,content:any}[], value?:string, defaultValue?:string, onValueChange?:(v:string)=>void}} p */
export function Tabs({ tabs = [], value, defaultValue, onValueChange, ...rest }) {
  return (
    <TB.Root value={value} defaultValue={defaultValue ?? tabs[0]?.value} onValueChange={onValueChange} {...rest}>
      <TB.List className="at-tabs-list">
        {tabs.map((t) => <TB.Trigger key={t.value} value={t.value} className="at-tabs-trigger">{t.label}</TB.Trigger>)}
      </TB.List>
      {tabs.map((t) => <TB.Content key={t.value} value={t.value} className="at-tabs-panel">{t.content}</TB.Content>)}
    </TB.Root>
  );
}
