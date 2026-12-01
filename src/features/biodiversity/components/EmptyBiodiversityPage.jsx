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

      <section className="grid min-h-[430px] flex-1 place-items-center rounded-[14px] border border-[#e2e9e3] bg-[linear-gradient(145deg,#fff_5%,#f8fbf8_100%)] p-8 shadow-[0_5px_16px_#1d43200b] max-sm:min-h-[350px] max-sm:p-[22px]" aria-label={title}>
        <div className="max-w-[440px] text-center">
          <span className="mx-auto mb-[14px] grid size-[58px] place-items-center rounded-[18px] border border-[#dcebe0] bg-[#eff7f0] text-[#43865b]"><Icon size={25} strokeWidth={1.7} /></span>
          <h2 className="m-0 text-[17px] font-[750] text-[#2a4031]">Ready for content</h2>
          <p className="mt-2 text-[12px] leading-[1.65] text-[#77867b]">{emptyMessage}</p>
          <span className="mt-[17px] inline-block rounded-full border border-[#e8eee9] bg-white px-[11px] py-2 text-[10px] text-[#87948a]">This page is a blank scaffold; no database is connected.</span>
        </div>
      </section>
    </>
  );
}
