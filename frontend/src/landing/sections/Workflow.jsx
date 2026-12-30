import SectionHeading from './SectionHeading';

const STEPS = [
  {
    title: 'Define what is on-brand.',
    body: 'An admin uploads PDF, DOCX, PPTX, TXT or Markdown files. BrandCheck drafts the rules it finds, and an admin approves the ones that count.',
  },
  {
    title: 'Check a draft with context.',
    body: 'An LLM reviews the draft against approved rules. If it is unavailable, a deterministic rule checker takes over.',
  },
  {
    title: 'Let people make the call.',
    body: 'Creators accept or dismiss each suggestion. A reviewer or admin approves the draft or asks for changes.',
  },
];

export default function Workflow() {
  return (
    <section
      id="workflow"
      data-sunset-reveal
      className="sunset-reveal scroll-mt-28"
    >
      <SectionHeading title="A clear path to on-brand.">
        Three steps, and a person at both ends.
      </SectionHeading>
      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="border-t-2 border-brand-obsidian pt-5">
            <span className="text-3xl font-black text-brand-obsidian">
              {i + 1}
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-brand-obsidian">
              {title}
            </h3>
            <p className="mt-2 leading-relaxed text-brand-inkSoft">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
