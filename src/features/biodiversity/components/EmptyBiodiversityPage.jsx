import PageHeading from '../../value-chain/baseline/components/PageHeading';

export default function EmptyBiodiversityPage({ icon: Icon, title, description, emptyMessage }) {
  return (
    <>
      <PageHeading
        icon={Icon}
        eyebrow="BIODIVERSITY WORKSPACE"
        title={title}
        description={description}
      />

      <section className="biodiversity-empty-canvas" aria-label={title}>
        <div className="biodiversity-empty-state">
          <span className="biodiversity-empty-icon"><Icon size={25} strokeWidth={1.7} /></span>
          <h2>Ready for content</h2>
          <p>{emptyMessage}</p>
          <span className="biodiversity-empty-note">This page is a blank scaffold; no database is connected.</span>
        </div>
      </section>
    </>
  );
}
