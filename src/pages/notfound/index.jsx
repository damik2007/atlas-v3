// 404: a friendly "off the map" page with a way back home.
import { Link } from 'react-router-dom';
import { Button, PageHeader } from '@design';
import { OffMap } from '../../app/illustrations.jsx';

export default function NotFound() {
  return (
    <div className="at-container">
      <PageHeader eyebrow="Error 404" title="You have sailed off the map" lead="We could not find that page. The link may be old, or the address may have a typo." />
      <div className="at-grid-7-5">
        <OffMap />
        <div className="at-stack">
          <p>Everything useful starts from the home page. From there you can pick a country, check your company or open your plan.</p>
          <Button as={Link} to="/" size="lg">Back to Home</Button>
        </div>
      </div>
    </div>
  );
}
