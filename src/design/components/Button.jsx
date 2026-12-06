// Button + IconButton. Purpose: the only two clickable control styles. One primary action per screen.
// Props: Button{variant:'primary'|'secondary'|'ghost', size:'sm'|'md'|'lg', icon, loading, as}; IconButton{icon, label(aria-label), size}.
// Adapts: lucide-react icons at 1.5 stroke. `as={Link}` makes a router link look like a button.
import { forwardRef } from 'react';
import { cx } from './cx.js';

export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', icon: Icon, loading = false, as: Tag = 'button', className, children, ...rest }, ref) {
  const native = Tag === 'button' ? { type: rest.type || 'button', disabled: rest.disabled || loading } : {};
  return (
    <Tag ref={ref} className={cx('at-btn', `at-btn--${variant}`, size !== 'md' && `at-btn--${size}`, className)} aria-busy={loading || undefined} {...rest} {...native}>
      {loading ? <span className="at-spin" aria-hidden="true" /> : Icon ? <Icon size={18} strokeWidth={1.5} aria-hidden="true" /> : null}
      {children}
    </Tag>
  );
});

export const IconButton = forwardRef(function IconButton({ icon: Icon, label, as: Tag = 'button', className, children, ...rest }, ref) {
  const native = Tag === 'button' ? { type: rest.type || 'button' } : {};
  return (
    <Tag ref={ref} aria-label={label} className={cx('at-iconbtn', className)} {...rest} {...native}>
      {Icon ? <Icon size={22} strokeWidth={1.5} aria-hidden="true" /> : null}
      {children}
    </Tag>
  );
});
