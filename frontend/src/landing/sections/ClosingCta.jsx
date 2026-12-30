import { NavLink } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ClosingCta() {
  const { user } = useAuth();
  return (
    <section
      data-sunset-reveal
      className="sunset-reveal rounded-3xl bg-brand-lime p-8 text-center sm:p-16"
    >
      <h2 className="mx-auto max-w-3xl text-4xl font-black tracking-tight text-brand-obsidian sm:text-6xl">
        More consistency. Never lose humanity.
      </h2>
      <p className="mx-auto mt-5 max-w-xl text-base text-brand-obsidian sm:text-lg">
        Bring your guidelines, check a draft, and keep the final decision with
        your team.
      </p>
      <NavLink
        to={user ? '/dashboard' : '/signup'}
        className="focus-ring mt-8 inline-flex items-center gap-2.5 rounded-full bg-brand-obsidian px-8 py-4 font-bold text-brand-lime transition hover:bg-brand-charcoal active:scale-[0.98]"
      >
        {user ? 'Go to dashboard' : 'Create a workspace'}
        <ArrowRight size={18} strokeWidth={2.5} />
      </NavLink>
    </section>
  );
}
