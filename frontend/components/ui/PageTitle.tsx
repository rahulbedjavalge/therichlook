/** Opening band for inner pages: a large title with an optional line under it. */
export default function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="bg-powder">
      <div className="wrap grid gap-6 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
        <h1 className="title-xl">{title}</h1>
        {children && <div className="max-w-xl text-lg leading-relaxed text-plum/80">{children}</div>}
      </div>
    </div>
  );
}
