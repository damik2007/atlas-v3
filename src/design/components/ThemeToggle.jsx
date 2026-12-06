// ThemeToggle. Three-state segmented control (Light, Dark, Auto) or a one-click sun/moon icon for mobile.
// Colour change is a 240ms transition applied by App (html.at-theme-fade), so nothing shifts in layout. data-tour="theme-toggle".
import { Sun, Moon, MonitorSmartphone } from 'lucide-react';
import { useTheme } from '../../app/hooks.js';
import { IconButton } from './Button.jsx';

/** @param {{variant?:'segmented'|'icon'}} p */
export function ThemeToggle({ variant = 'segmented' }) {
  const { theme, resolved, setTheme } = useTheme();
  if (variant === 'icon') {
    const next = resolved === 'dark' ? 'light' : 'dark';
    return <IconButton data-tour="theme-toggle" icon={resolved === 'dark' ? Sun : Moon} label={`Switch to ${next} theme`} onClick={() => setTheme(next)} />;
  }
  const opts = [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Auto', MonitorSmartphone]];
  return (
    <div className="at-seg" role="radiogroup" aria-label="Colour theme" data-tour="theme-toggle">
      {opts.map(([v, label, Icon]) => (
        <button key={v} type="button" role="radio" aria-checked={theme === v} onClick={() => setTheme(v)}>
          <Icon size={16} strokeWidth={1.5} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
