import SectionHeading from './SectionHeading';

const FEATURES = [
  {
    title: 'Findings with sources',
    body: 'A finding cites the approved rule behind it. If no approved rule matches, none is shown.',
  },
  {
    title: 'No silent rewrites',
    body: 'BrandCheck suggests. Text changes only when someone accepts a suggestion.',
  },
  {
    title: 'A history you can follow',
    body: 'Key steps, from uploading a guideline to approving a draft, are written to an audit log.',
  },
  {
    title: 'Separate workspaces',
    body: 'Guidelines and drafts are kept within the workspace they belong to.',
  },
];

export default function Features() {
  return (
    <section
      data-sunset-reveal
      className="sunset-reveal grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16"
    >
      <SectionHeading title="Confidence starts with what you can see.">
        BrandCheck does not replace your team. It gives them a second reader
        that shows its working.
      </SectionHeading>
      <div>
        <dl className="divide-y divide-brand-sage border-y border-brand-sage">
          {FEATURES.map(({ title, body }) => (
            <div key={title} className="py-5">
              <dt className="text-lg font-bold text-brand-obsidian">{title}</dt>
              <dd className="mt-1 leading-relaxed text-brand-inkSoft">
                {body}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-brand-inkSoft">
          <span className="mr-2 rounded-full bg-brand-obsidian px-3 py-1 text-sm font-bold text-brand-lime">
            Coming soon
          </span>
          Image and video review
        </p>
      </div>
    </section>
  );
}
