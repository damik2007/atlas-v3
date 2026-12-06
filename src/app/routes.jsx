// Routes (contract C7). Parts 4 and 5 pages are found with import.meta.glob at /src/pages/<folder>/index.jsx (default export).
// If a folder is missing, PagePlaceholder shows instead so the shell runs alone.
import { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import AppLayout from './layout/AppLayout.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import PagePlaceholder from './PagePlaceholder.jsx';

const found = import.meta.glob('/src/pages/*/index.{jsx,js}');
function page(folder, label) {
  const key = Object.keys(found).find((k) => k.startsWith(`/src/pages/${folder}/`));
  if (!key) {
    const Missing = () => <PagePlaceholder name={label} />;
    Missing.displayName = `Missing(${folder})`;
    return Missing;
  }
  return lazy(found[key]);
}

const Home = lazy(() => import('@pages/home/index.jsx'));
const Login = lazy(() => import('@pages/login/index.jsx'));
const Help = lazy(() => import('@pages/help/index.jsx'));
const About = lazy(() => import('@pages/about/index.jsx'));
const Feedback = lazy(() => import('@pages/feedback/index.jsx'));
const NotFound = lazy(() => import('@pages/notfound/index.jsx'));
const Gallery = import.meta.env.DEV ? lazy(() => import('@design/Gallery.jsx')) : null;

const Explore = page('explore', 'Explore Map');
const Country = page('country', 'Country');
const Tender = page('tender', 'Tender');
const Compare = page('compare', 'Compare tenders');
const Saved = page('saved', 'Saved tenders');
const News = page('news', 'Policy News');
const Company = page('company', 'My Company');
const Eligibility = page('eligibility', 'Eligibility');
const Plan = page('plan', 'My Plan');
const History = page('history', 'Past Results');

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/country/:code" element={<Country />} />
          <Route path="/tender/:id" element={<Tender />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/company" element={<Company />} />
          <Route path="/eligibility/:tenderId" element={<Eligibility />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/plan/:tenderId" element={<Plan />} />
          <Route path="/history" element={<History />} />
          <Route path="/news" element={<News />} />
          <Route path="/about" element={<About />} />
          <Route path="/help" element={<Help />} />
          <Route path="/feedback" element={<Feedback />} />
          {Gallery ? <Route path="/design" element={<Gallery />} /> : null}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
