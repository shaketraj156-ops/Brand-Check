export default function SectionHeading({ title, children }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-3xl font-extrabold tracking-tight text-brand-obsidian sm:text-5xl">
        {title}
      </h2>
      {children && (
        <p className="mt-4 text-base leading-relaxed text-brand-inkSoft sm:text-lg">
          {children}
        </p>
      )}
    </div>
  );
}
