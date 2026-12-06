// Floating country label shared by the globe and the flat map: "India · 68 tenders · 12 closing soon", plus what a click does.
// useFloatingLabel moves the label with the pointer by writing to the element style (no React re-render per mouse move).
import { useCallback, useRef } from 'react';

/** @param {number} n @returns {string} */
const tenderWord = (n) => `${n} ${n === 1 ? 'tender' : 'tenders'}`;

/** @param {{name:string,count:number,closing:number}} info @param {number} [policy] @returns {string} */
export function labelText(info, policy = 0) {
  if (!info) return '';
  if (info.count === 0) return `${info.name} · no tenders right now${policy ? ` · ${policy} policy ${policy === 1 ? 'change' : 'changes'}` : ''}`;
  const parts = [info.name, tenderWord(info.count), `${info.closing} closing soon`];
  if (policy) parts.push(`${policy} policy ${policy === 1 ? 'change' : 'changes'}`);
  return parts.join(' · ');
}

/** @returns {{ref:import('react').RefObject<HTMLDivElement>, onPointerMove:(e:PointerEvent)=>void, lastType:import('react').MutableRefObject<string>}} */
export function useFloatingLabel() {
  const ref = useRef(null);
  const lastType = useRef('mouse');
  const raf = useRef(0);
  const onPointerMove = useCallback((e) => {
    lastType.current = e.pointerType || 'mouse';
    const host = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - host.left;
    const y = e.clientY - host.top;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (ref.current) ref.current.style.transform = `translate(${Math.min(x + 14, Math.max(0, host.width - 260))}px, ${Math.max(y - 54, 4)}px)`;
    });
  }, []);
  return { ref, onPointerMove, lastType };
}

/** @param {{info:object, policy?:number, forwardedRef:any, hint?:string}} p */
export function CountryLabel({ info, policy = 0, forwardedRef, hint }) {
  if (!info) return null;
  return (
    <div ref={forwardedRef} className="d4-label" role="status">
      <strong>{labelText(info, policy)}</strong>
      {hint ? <span>{hint}</span> : null}
    </div>
  );
}
