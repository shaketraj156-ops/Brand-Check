import { useSyncExternalStore } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthorizeControl from './AuthorizeControl';
import {
  AUDIT_EVENTS,
  CAPABILITIES,
  CATEGORIES,
  FINDINGS,
  LAYERS,
} from './storyData';
import { authStore, stepStore } from './storyState';

const useAuthorized = () =>
  useSyncExternalStore(authStore.subscribe, authStore.get);

function Panel({ step, title, intro, children }) {
  return (
    <div
      data-panel
      className="w-full max-w-md rounded-2xl border border-hud-line bg-hud-panel p-5 text-hud-text sm:p-7"
    >
      {step && (
        <p className="font-mono text-xs font-medium text-brand-lime">{step}</p>
      )}
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-relaxed sm:text-base">{intro}</p>
      {children}
    </div>
  );
}

function ExplodedPanel() {
  return (
    <Panel
      step="02 / Exploded view"
      title="One draft. Four things to check."
      intro="BrandCheck compares your draft with brand knowledge an administrator has approved, held in 9 knowledge categories."
    >
      <dl className="mt-4 space-y-2.5 border-t border-hud-line pt-4 text-sm">
        {LAYERS.map((layer) => (
          <div key={layer.id} className="grid grid-cols-[6.5rem_1fr] gap-3">
            <dt className="font-bold text-white">{layer.name}</dt>
            <dd>{layer.detail}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function LockPanel() {
  return (
    <Panel
      step="03 / Target lock"
      title="Flagged, with the reason attached."
      intro="Findings cite their approved rule. Claims without one are flagged, not guessed at."
    >
      <ul className="mt-4 space-y-3 border-t border-hud-line pt-4 text-sm">
        {FINDINGS.map((finding) => (
          <li key={finding.id} className="border-l-2 border-brand-coral pl-3">
            <p className="font-bold text-white">“{finding.phrase}”</p>
            <p className="mt-0.5 font-mono text-xs">
              {finding.ruleId} ·{' '}
              <span className="text-brand-coral">{finding.severity}</span> ·{' '}
              {finding.status}
            </p>
            <p className="mt-1">{finding.note}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-hud-text/80">
        Illustrative example, not customer content.
      </p>
    </Panel>
  );
}

function TunnelPanel({ still }) {
  const reached = useSyncExternalStore(stepStore.subscribe, stepStore.get);
  return (
    <Panel
      step="04 / Ring tunnel"
      title="Ten rings. Ten capabilities."
      intro="From the first uploaded guideline to the final report."
    >
      <ol className="mt-4 space-y-1 border-t border-hud-line pt-4 text-sm sm:text-[15px]">
        {CAPABILITIES.map((capability, i) => {
          const lit = still || i < reached;
          return (
            <li
              key={capability}
              className={`flex items-baseline gap-3 transition-colors duration-300 ${
                lit ? 'font-bold text-white' : 'text-hud-text/65'
              }`}
            >
              <span
                className={`w-5 shrink-0 text-right font-mono text-xs ${lit ? 'text-brand-lime' : ''}`}
              >
                {i + 1}
              </span>
              {capability}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function GraphPanel() {
  return (
    <Panel
      step="05 / Source graph"
      title="Follow a finding to its source."
      intro="“cheap” leads to a rule under Banned terms. “100% guaranteed” leads nowhere, and BrandCheck tells you so."
    >
      <div className="mt-4 border-t border-hud-line pt-4 text-sm">
        <h3 className="font-bold text-white">The 9 knowledge categories</h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => (
            <li
              key={category}
              className="rounded-md border border-hud-line px-2 py-0.5"
            >
              {category}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function AuthorizePanel({ still }) {
  return (
    <Panel
      step="06 / Human authorization"
      title="Nothing is applied until a person decides."
      intro="Creators accept or dismiss each suggestion. Reviewers and admins approve a draft or request changes. BrandCheck never publishes."
    >
      <AuthorizeControl still={still} />
      <p className="mt-2 text-xs text-hud-text/80">
        A demonstration. Nothing leaves this page.
      </p>
    </Panel>
  );
}

function AuditPanel() {
  const authorized = useAuthorized();
  return (
    <Panel
      step="07 / Audit trail"
      title="A trail you can read back."
      intro="Key review steps are audit-logged. Each record keeps the action, the item, the person and the time."
    >
      <ol className="mt-4 space-y-1 border-t border-hud-line pt-4 font-mono text-xs">
        {AUDIT_EVENTS.map((event) => {
          const pending = event === 'DRAFT_APPROVED' && !authorized;
          return (
            <li key={event} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className={pending ? 'text-brand-coral' : 'text-brand-lime'}
              >
                {pending ? '○' : '●'}
              </span>
              {pending ? 'Awaiting human decision' : event}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function OutroPanel({ still }) {
  const { user } = useAuth();
  const authorized = useAuthorized();
  return (
    <Panel
      title={
        authorized
          ? 'Checked. Cited. Decided by a person.'
          : 'Everything is ready except the decision.'
      }
      intro={
        authorized
          ? 'That is the whole idea: BrandCheck does the reading, and your team makes the call.'
          : 'BrandCheck stops here and waits for you, by design.'
      }
    >
      <AuthorizeControl still={still} />
      <div className="mt-5 flex flex-wrap gap-3">
        <NavLink
          to={user ? '/dashboard' : '/signup'}
          className="focus-ring rounded-full bg-[#d8f45a] px-6 py-3 font-bold text-brand-obsidianCard transition hover:bg-[#cbf03f]"
        >
          {user ? 'Go to dashboard' : 'Create a workspace'}
        </NavLink>
        <a
          href="#demo-studio"
          className="focus-ring rounded-full border border-white/50 px-6 py-3 font-bold text-white transition hover:bg-white/10"
        >
          Try the sample
        </a>
      </div>
    </Panel>
  );
}

/** Copy for each scene, keyed by scene id. `still` is true when there is no 3D story. */
export const SCENE_PANELS = {
  exploded: ExplodedPanel,
  lock: LockPanel,
  tunnel: TunnelPanel,
  graph: GraphPanel,
  authorize: AuthorizePanel,
  audit: AuditPanel,
  outro: OutroPanel,
};
