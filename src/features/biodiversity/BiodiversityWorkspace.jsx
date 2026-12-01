import { lazy, Suspense } from 'react';
import BiodiversityHeader from './components/BiodiversityHeader';

// Keep the map's startup bundle small by loading each workspace page only when opened.
const MapPage = lazy(() => import('./pages/MapPage'));
const TablesAnalysisPage = lazy(() => import('./pages/TablesAnalysisPage'));
const DatabasePage = lazy(() => import('./pages/DatabasePage'));

const pageComponents = {
  map: MapPage,
  analysis: TablesAnalysisPage,
  database: DatabasePage,
};

export default function BiodiversityWorkspace({ subcategory, activePage, onNavigatePage, onBack }) {
  const ActivePage = pageComponents[activePage];

  return (
    <div className="app-shell biodiversity-workspace min-h-screen text-slate-800">
      <BiodiversityHeader
        subcategory={subcategory}
        activePage={activePage}
        onNavigate={onNavigatePage}
        onBack={onBack}
      />
      <main className="page-content">
        <Suspense fallback={<div className="flex min-h-[130px] items-center justify-center gap-2.5 text-[11px] text-[#738177]" role="status"><span className="size-[18px] animate-spin rounded-full border-2 border-[#d9e8dc] border-t-[#398152]" /> Loading page…</div>}>
          <ActivePage />
        </Suspense>
      </main>
    </div>
  );
}
