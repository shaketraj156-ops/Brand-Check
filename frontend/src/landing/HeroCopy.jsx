import { useNavigate } from 'react-router-dom';

const HEADLINE = [
  ['Keep', 'the'],
  ['character.'],
  ['Check', 'the'],
  ['content.'],
];

function Headline() {
  let order = 0;
  return (
    <h1 className="mt-4 text-5xl font-black leading-[0.96] tracking-[-0.035em] text-white sm:text-7xl xl:text-[92px]">
      {HEADLINE.map((words) => (
        <span key={words.join('-')} className="block">
          {words.map((word) => (
            <span key={word}>
              <span className="word-mask">
                <span
                  className="word-wipe"
                  style={{ animationDelay: `${order++ * 70}ms` }}
                >
                  {word}
                </span>
              </span>{' '}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/** Headline, copy and actions. Part of the main bundle, so it never waits for WebGL. */
export default function HeroCopy() {
  const navigate = useNavigate();

  return (
    <div className="max-w-2xl text-left">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-hud-text/80 sm:text-sm">
        BrandCheck • Polished before Published
      </p>
      <Headline />
      <p className="mt-5 max-w-xl text-base leading-relaxed text-hud-text/90 sm:text-lg">
        Check content against your approved guidelines. Understand every
        finding. Keep every final decision in human hands.
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
        <button
          onClick={() => {
            const el = document.getElementById('demo-studio');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
            else navigate('/signup');
          }}
          className="focus-ring inline-flex items-center justify-center rounded-full bg-[#d8f45a] px-7 py-3.5 text-base font-bold text-brand-obsidianCard transition hover:bg-[#cbf03f] active:scale-[0.98] sm:px-9 sm:py-4"
        >
          Open working demo
        </button>
        <a
          href="#approach"
          className="focus-ring inline-flex items-center justify-center rounded-full border border-white/50 px-7 py-3.5 text-base font-bold text-white transition hover:bg-white/10 active:scale-[0.98] sm:px-9 sm:py-4"
        >
          Our approach
        </a>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-brand-lime">
        <span className="type-line">BRANDCHECK CORE ONLINE</span>
        <a
          href="#after-story"
          className="focus-ring rounded text-hud-text underline decoration-brand-lime/60 underline-offset-4 hover:text-white"
        >
          Skip the story
        </a>
      </div>
    </div>
  );
}
