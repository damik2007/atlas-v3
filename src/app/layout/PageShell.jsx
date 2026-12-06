// PageShell: wraps every routed page. Breadcrumbs, page transition (fade + rise 240ms, off for reduced motion),
// scroll-to-top on route change, <title> per page, and the NextStepButton. Parts 4 and 5 do NOT need to mount it.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Breadcrumbs, NextStepButton } from '@design';
import { describePath } from './menu.js';
import { resetTermHints } from '../../design/components/Term.jsx';

export default function PageShell({ children }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const { title, crumbs } = describePath(pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
    resetTermHints();
    document.title = `${title} · ATLAS`;
  }, [pathname, title]);
  return (
    <>
      <div className="at-container">{crumbs.length ? <Breadcrumbs items={crumbs} /> : null}</div>
      <motion.div key={pathname} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}>
        {children}
      </motion.div>
      <NextStepButton />
    </>
  );
}
