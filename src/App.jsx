import { useCallback, useEffect, useMemo, useState } from 'react';
import HomePage from './features/home/HomePage';
import WorkspacePlaceholder from './features/workspaces/WorkspacePlaceholder';
import BiodiversityWorkspace from './features/biodiversity/BiodiversityWorkspace';
import BaselineWorkspace from './features/value-chain/baseline/BaselineWorkspace';
import { buildWorkspacePath, resolveAppRoute } from './app/routing';

function MissingRoute({ onGoHome }) {
  return <main className="route-not-found">
    <span>404</span>
    <h1>This page could not be found</h1>
    <p>The address may be incorrect, or this workspace has not been created yet.</p>
    <button type="button" onClick={onGoHome}>Return to home</button>
  </main>;
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const route = useMemo(() => resolveAppRoute(pathname), [pathname]);

  // Keep React in sync when browser Back and Forward change the current URL.
  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback(path => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(window.location.pathname);
  }, []);

  useEffect(() => {
    if (route.type === 'home') {
      document.title = 'Biodiversity GIS · Project portal';
      return;
    }

    if (route.type === 'biodiversity' || route.type === 'baseline') {
      const pageTitles = {
        map: 'Map View',
        analysis: 'Tables & Analysis',
        database: 'Database',
        questionnaire: 'Questionnaire',
      };
      document.title = `${pageTitles[route.page]} · ${route.subcategory} · Biodiversity GIS`;
      return;
    }

    document.title = route.type === 'placeholder'
      ? `${route.subcategory} · Biodiversity GIS`
      : 'Page not found · Biodiversity GIS';
  }, [route]);

  if (route.type === 'home') {
    return <HomePage onSelectSubcategory={(category, subcategory) => {
      const defaultPage = category.id === 'biodiversity' || (
        category.id === 'value-chain' && subcategory === 'Tea Small holder Baseline'
      ) ? 'map' : undefined;
      navigate(buildWorkspacePath(category, subcategory, defaultPage));
    }} />;
  }

  if (route.type === 'biodiversity') {
    return <BiodiversityWorkspace
      subcategory={route.subcategory}
      activePage={route.page}
      onNavigatePage={page => navigate(buildWorkspacePath(route.category, route.subcategory, page))}
      onBack={() => navigate('/')}
    />;
  }

  if (route.type === 'baseline') {
    return <BaselineWorkspace
      activePage={route.page}
      onNavigatePage={page => navigate(buildWorkspacePath(route.category, route.subcategory, page))}
      onBack={() => navigate('/')}
    />;
  }

  if (route.type === 'placeholder') {
    return <WorkspacePlaceholder
      category={route.category}
      subcategory={route.subcategory}
      onBack={() => navigate('/')}
    />;
  }

  return <MissingRoute onGoHome={() => navigate('/')} />;
}
