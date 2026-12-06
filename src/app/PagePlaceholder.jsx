// PagePlaceholder: shown by routes.jsx when a page owned by Part 4 or 5 is not in the build yet, so the shell runs alone.
import { Link } from 'react-router-dom';
import { EmptyState, Button, PageHeader } from '@design';

export default function PagePlaceholder({ name = 'This page' }) {
  return (
    <div className="at-container">
      <PageHeader eyebrow="Coming together" title={name} lead="This part of the atlas has not been drawn in yet." />
      <EmptyState title="Nothing here yet" body="Head back home while we finish this page." action={<Button as={Link} to="/">Go home</Button>} />
    </div>
  );
}
