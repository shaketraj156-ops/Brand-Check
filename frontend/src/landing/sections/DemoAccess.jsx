import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  FileText,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DEMO_ROLES = [
  {
    role: 'ADMIN',
    name: 'Admin demo',
    detail: 'Workspace and rules',
    icon: ShieldCheck,
  },
  {
    role: 'CREATOR',
    name: 'Creator demo',
    detail: 'Draft editor and checks',
    icon: FileText,
  },
  {
    role: 'REVIEWER',
    name: 'Reviewer demo',
    detail: 'Approval queue',
    icon: CheckSquare,
  },
];

export default function DemoAccess() {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState(null);

  const handleDemoLogin = async (role) => {
    if (loadingRole) return;
    setLoadingRole(role);
    try {
      const res = await demoLogin(role);
      if (res.success) {
        navigate('/dashboard');
      }
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <section
      data-sunset-reveal
      className="sunset-reveal rounded-3xl border border-brand-sage bg-white p-6 sm:p-9"
    >
      <h2 className="text-2xl font-extrabold tracking-tight text-brand-obsidian">
        1-Click Hackathon Evaluator Access
      </h2>
      <p className="mt-2 text-base text-brand-inkSoft">
        Judges and reviewers: pick a role to log in without registering.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {DEMO_ROLES.map(({ role, name, detail, icon: Icon }) => (
          <button
            key={role}
            type="button"
            disabled={loadingRole !== null}
            onClick={() => handleDemoLogin(role)}
            className="focus-ring group flex items-center gap-3 rounded-2xl border border-brand-sage bg-brand-surface p-4 text-left transition hover:border-brand-obsidian hover:bg-brand-lime active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-obsidian text-brand-lime">
              {loadingRole === role ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Icon size={20} />
              )}
            </span>
            <span className="flex-1">
              <span className="block font-bold text-brand-obsidian">
                {name}
              </span>
              <span className="block text-sm text-brand-inkSoft">{detail}</span>
            </span>
            <ArrowRight
              size={16}
              className="text-brand-obsidian transition group-hover:translate-x-1"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
