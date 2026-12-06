// NextStepButton: floating pill "What should I do next?". Opens a small dialog with ONE recommended action.
// Rules live in src/app/nextStep.js (deterministic, documented in docs/design.md). Sits above the mobile tab bar.
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from './Button.jsx';
import { Dialog } from './Overlay.jsx';
import { useAtlasStore, presetCompany } from '../../app/store.js';
import { recommendNext } from '../../app/nextStep.js';

export function NextStepButton() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const nav = useNavigate();
  const saved = useAtlasStore((s) => s.saved);
  const compare = useAtlasStore((s) => s.compare);
  const company = useAtlasStore((s) => s.company);
  const toggleSaved = useAtlasStore((s) => s.toggleSaved);
  const companyEdited = JSON.stringify(company) !== JSON.stringify(presetCompany(company.id));
  const rec = recommendNext({ path: pathname, saved, compare, companyEdited });
  const go = () => {
    if (rec.saveId && !saved.includes(rec.saveId)) toggleSaved(rec.saveId);
    setOpen(false);
    nav(rec.to);
  };
  return (
    <div className="at-next">
      <Dialog open={open} onOpenChange={setOpen} title={rec.title} description={rec.body}
        trigger={<Button icon={Compass}>What should I do next?</Button>}>
        <div className="at-row" style={{ justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setOpen(false)}>Not now</Button>
          <Button onClick={go}>{rec.cta}</Button>
        </div>
      </Dialog>
    </div>
  );
}
