// Toast host + toast() function. Adapts @radix-ui/react-toast. Render <Toast /> once (App does); call toast({title, body, tone}) anywhere.
import { useEffect, useState } from 'react';
import * as R from '@radix-ui/react-toast';

const listeners = new Set();
let counter = 0;
/** Show a short message. @param {{title:string, body?:string, tone?:'neutral'|'good'|'warn'|'bad'|'info'|'accent'}} t */
export function toast(t) {
  const item = { id: ++counter, tone: 'accent', ...t };
  listeners.forEach((l) => l(item));
}

export function Toast() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (i) => setItems((x) => [...x, i]);
    listeners.add(on);
    return () => listeners.delete(on);
  }, []);
  return (
    <R.Provider swipeDirection="right" duration={5000}>
      {items.map((i) => (
        <R.Root key={i.id} className={`at-toast at-tone-${i.tone}`} onOpenChange={(o) => { if (!o) setItems((x) => x.filter((y) => y.id !== i.id)); }}>
          <R.Title className="at-toast__t">{i.title}</R.Title>
          {i.body ? <R.Description className="at-toast__d">{i.body}</R.Description> : null}
        </R.Root>
      ))}
      <R.Viewport className="at-toast-vp" label="Notifications" />
    </R.Provider>
  );
}
