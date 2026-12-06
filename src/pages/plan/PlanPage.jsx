// Purpose: route component for /plan and /plan/:tenderId. Chooses overview or roadmap. Imports: react-router-dom, siblings.
import { useParams } from 'react-router-dom';
import PlanOverview from './PlanOverview.jsx';
import RoadmapPage from './RoadmapPage.jsx';

export default function PlanPage() { const { tenderId } = useParams(); return tenderId ? <RoadmapPage id={tenderId} /> : <PlanOverview />; }
