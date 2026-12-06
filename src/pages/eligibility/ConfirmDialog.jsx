// Purpose: small confirm box built on the native <dialog> element (focus trap and Esc come free). Used by "Apply to my profile".
// Imports: @design (Button). Adaptation note: the @design Dialog props are not fixed by the contract, so this avoids guessing them.
import { useEffect, useRef } from 'react';
import { Button } from '@design';

/** @param {{open:boolean,title:string,children:any,confirmLabel:string,onConfirm:()=>void,onCancel:()=>void}} p */
export default function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal?.(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="el-dialog" onCancel={(e) => { e.preventDefault(); onCancel(); }} aria-labelledby="el-dlg-h">
      <h2 id="el-dlg-h" className="el-h">{title}</h2>{children}
      <div className="el-row"><Button variant="ghost" onClick={onCancel}>Keep my profile as it is</Button><Button variant="primary" onClick={onConfirm}>{confirmLabel}</Button></div>
    </dialog>
  );
}
