import { useState } from 'react';
import { Check } from 'lucide-react';
import SectionHeading from './SectionHeading';

const ROLES = {
  CREATOR: {
    name: 'Creator',
    summary:
      'Write freely, then ask for a check. You see what was flagged, why, and what you could write instead.',
    points: [
      'Check a draft against approved guidelines',
      'Accept or dismiss each suggestion yourself',
      'No silent rewrites of your work',
      'Submit the draft when you are ready',
    ],
  },
  REVIEWER: {
    name: 'Reviewer',
    summary:
      'Read submitted drafts next to their findings, then approve them or send them back with a note.',
    points: [
      'A queue of drafts waiting for review',
      'Findings shown with the rule they cite',
      'Approve, or request changes with a note',
      'Every approval and change request is audit-logged',
    ],
  },
  ADMIN: {
    name: 'Admin',
    summary:
      'Decide what BrandCheck may rely on, and who may use it. Only approved knowledge is used in checks.',
    points: [
      'Upload brand documents',
      'Approve, edit or disable knowledge items',
      'Invite people with links that expire after 7 days',
      'Keep each workspace’s data separate',
    ],
  },
};

export default function Approach() {
  const [activeRole, setActiveRole] = useState('CREATOR');
  const role = ROLES[activeRole];

  return (
    <section
      id="approach"
      data-sunset-reveal
      className="sunset-reveal scroll-mt-28 rounded-3xl bg-brand-sage p-6 sm:p-12"
    >
      <SectionHeading title="The right people, at the right moment.">
        Three roles share the work, and the last word always belongs to a
        person.
      </SectionHeading>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Role">
        {Object.entries(ROLES).map(([key, { name }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeRole === key}
            onClick={() => setActiveRole(key)}
            className={`focus-ring rounded-full px-5 py-2.5 text-sm font-bold transition ${
              activeRole === key
                ? 'bg-brand-obsidian text-white'
                : 'bg-white text-brand-obsidian hover:bg-brand-sageLight'
            }`}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-16"
        aria-live="polite"
      >
        <p className="text-xl font-semibold leading-relaxed text-brand-obsidian sm:text-2xl">
          {role.summary}
        </p>
        <ul className="space-y-3 text-brand-obsidian">
          {role.points.map((point) => (
            <li key={point} className="flex gap-3">
              <Check
                size={20}
                strokeWidth={2.5}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
