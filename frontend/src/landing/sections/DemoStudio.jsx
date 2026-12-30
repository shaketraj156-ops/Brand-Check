import { useState } from 'react';
import { Check, X } from 'lucide-react';
import SectionHeading from './SectionHeading';

/**
 * Sample findings. Scores follow the product's own maths: 100 minus 20 for each open ERROR
 * and 10 for each open WARNING, and only findings nobody has decided on count.
 */
const SAMPLES = {
  email: {
    tab: 'Marketing email',
    title: 'Product announcement',
    severity: 'ERROR',
    score: 80,
    before: 'Meet the next version of our workspace. ',
    highlight: '100% error-free and guaranteed',
    after: ', it is ready for your whole team.',
    suggestion: 'Built with reliability in mind',
    rule: 'Rule #14: Avoid absolute claims. Use statements we can support.',
    explanation: 'This is an absolute claim, and no approved fact supports it.',
  },
  social: {
    tab: 'Social post',
    title: 'Launch post',
    severity: 'WARNING',
    score: 90,
    before: 'Keeping a brand consistent across teams is hard. ',
    highlight: 'Hurry up and buy our product right now',
    after: ' and join the early preview.',
    suggestion: 'See how teams keep their voice consistent',
    rule: 'Rule #03: Keep a consultative tone. Avoid sales pressure.',
    explanation:
      'The approved voice is supportive. This line reads as pressure.',
  },
  press: {
    tab: 'Press release',
    title: 'Press release teaser',
    severity: 'ERROR',
    score: 80,
    before: 'Today we announced a ',
    highlight: 'cheap solution',
    after: ' for creative teams that review content together.',
    suggestion: 'cost-effective solution',
    rule: 'Rule #08: Call our pricing value-driven or accessible, never “cheap”.',
    explanation: '“Cheap” is a banned term in the approved guidelines.',
  },
};

const DECISIONS = {
  accepted: {
    icon: Check,
    text: 'Accepted. The suggestion replaced the original.',
  },
  dismissed: { icon: X, text: 'Dismissed. Your original wording stays.' },
};

export default function DemoStudio() {
  const [activeKey, setActiveKey] = useState('email');
  const [decision, setDecision] = useState(null);
  const sample = SAMPLES[activeKey];
  const score = decision ? 100 : sample.score;
  const Outcome = decision && DECISIONS[decision].icon;

  return (
    <section
      id="demo-studio"
      data-sunset-reveal
      className="sunset-reveal scroll-mt-28"
    >
      <SectionHeading title="Not just a flag. The reason behind it.">
        Each finding shows the rule it cites and a suggested change. Accept it
        or dismiss it: the text only changes if you say so.
      </SectionHeading>

      <div className="mt-8 rounded-3xl border border-brand-sage bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-sage pb-5">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Sample draft"
          >
            {Object.entries(SAMPLES).map(([key, { tab }]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeKey === key}
                onClick={() => {
                  setActiveKey(key);
                  setDecision(null);
                }}
                className={`focus-ring rounded-full px-4 py-2 text-sm font-bold transition ${
                  activeKey === key
                    ? 'bg-brand-obsidian text-white'
                    : 'bg-brand-sageLight text-brand-obsidian hover:bg-brand-sage'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <p className="text-sm text-brand-inkSoft">
            Sample content. It runs only in this page.
          </p>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[7fr_5fr]">
          <div>
            <h3 className="text-lg font-bold text-brand-obsidian">
              {sample.title}
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-brand-charcoal">
              {sample.before}
              {decision === 'accepted' ? (
                <mark className="rounded bg-brand-lime font-bold text-brand-obsidian">
                  {sample.suggestion}
                </mark>
              ) : (
                <mark
                  className={`rounded font-bold ${
                    decision
                      ? 'bg-brand-sageLight text-brand-obsidian'
                      : 'bg-[#fdebe6] text-brand-coralInk underline decoration-wavy underline-offset-4'
                  }`}
                >
                  {sample.highlight}
                </mark>
              )}
              {sample.after}
            </p>
            <div className="mt-8">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-brand-inkSoft">
                  Compliance score
                </span>
                <span className="text-xl font-extrabold text-brand-obsidian">
                  {score}
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-sageLight">
                <div
                  className={`h-full origin-left transition-transform duration-500 ${decision ? 'bg-brand-forest' : 'bg-brand-coral'}`}
                  style={{ transform: `scaleX(${score / 100})` }}
                />
              </div>
              <p className="mt-2 text-sm text-brand-inkSoft">
                Only findings that nobody has decided on lower the score.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-brand-surface p-5">
            <h3 className="font-bold text-brand-obsidian">
              Finding{' '}
              <span className="ml-1 font-mono text-xs text-brand-coralInk">
                {sample.severity}
              </span>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-brand-charcoal">
              {sample.explanation}
            </p>
            <p className="mt-3 border-l-2 border-brand-coral pl-3 text-sm text-brand-charcoal">
              {sample.rule}
            </p>
            <p className="mt-4 text-sm text-brand-inkSoft">Suggested change</p>
            <p className="font-bold text-brand-obsidian">
              “{sample.suggestion}”
            </p>

            <div className="mt-5 min-h-12" aria-live="polite">
              {decision ? (
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-brand-obsidian">
                  <Outcome size={16} strokeWidth={2.5} aria-hidden="true" />
                  {DECISIONS[decision].text}
                  <button
                    type="button"
                    onClick={() => setDecision(null)}
                    className="focus-ring rounded underline underline-offset-4"
                  >
                    Undo
                  </button>
                </p>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('accepted')}
                    className="focus-ring flex-1 rounded-xl bg-brand-obsidian px-4 py-3 text-sm font-bold text-brand-lime transition hover:bg-brand-charcoal active:scale-[0.98]"
                  >
                    Accept suggestion
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('dismissed')}
                    className="focus-ring rounded-xl border border-brand-muted bg-white px-4 py-3 text-sm font-bold text-brand-obsidian transition hover:bg-brand-sageLight"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
