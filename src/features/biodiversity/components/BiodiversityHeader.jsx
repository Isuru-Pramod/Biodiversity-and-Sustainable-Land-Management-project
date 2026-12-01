import { ArrowLeft, Database, Map, Table2 } from 'lucide-react';
import './BiodiversityHeader.css';

const pages = [
  { id: 'map', label: 'Map View', icon: Map },
  { id: 'analysis', label: 'Tables & Analysis', icon: Table2 },
  { id: 'database', label: 'Database', icon: Database },
];

export default function BiodiversityHeader({ subcategory, activePage, onNavigate, onBack }) {
  return (
    <header className="app-header biodiversity-header">
      <div className="header-inner">
        <button className="brand biodiversity-brand" onClick={onBack} aria-label="Return to project categories">
          <img src="/Logo_3.png" alt="Project logo" />
          <span className="brand-copy">
            <span className="brand-name">Biodiversity</span>
            <span className="brand-subtitle">{subcategory}</span>
          </span>
          <ArrowLeft className="biodiversity-back-icon" size={15} />
        </button>

        <nav className="top-nav biodiversity-nav" aria-label="Biodiversity pages">
          {pages.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`nav-link ${activePage === id ? 'active' : ''}`}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={2} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="header-status">
          <span className="status-dot" />
          <span>Workspace preview</span>
        </div>
      </div>
    </header>
  );
}
