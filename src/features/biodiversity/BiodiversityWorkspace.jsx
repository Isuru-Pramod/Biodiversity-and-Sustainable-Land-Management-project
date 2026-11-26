import { useState } from 'react';
import BiodiversityHeader from './components/BiodiversityHeader';
import MapPage from './pages/MapPage';
import TablesAnalysisPage from './pages/TablesAnalysisPage';
import DatabasePage from './pages/DatabasePage';

const pageComponents = {
  map: MapPage,
  analysis: TablesAnalysisPage,
  database: DatabasePage,
};

export default function BiodiversityWorkspace({ subcategory, onBack }) {
  const [activePage, setActivePage] = useState('map');
  const ActivePage = pageComponents[activePage];

  return (
    <div className="app-shell biodiversity-workspace min-h-screen text-slate-800">
      <BiodiversityHeader
        subcategory={subcategory}
        activePage={activePage}
        onNavigate={setActivePage}
        onBack={onBack}
      />
      <main className="page-content">
        <ActivePage />
      </main>
    </div>
  );
}
