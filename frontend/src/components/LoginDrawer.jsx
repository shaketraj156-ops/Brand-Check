import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NavLink, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Loader2, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDialogFocus } from '../lib/useDialogFocus';
import FormField from './FormField';

const DEMO_ROLES = [
  { role: 'ADMIN', label: 'Admin' },
  { role: 'CREATOR', label: 'Creator' },
  { role: 'REVIEWER', label: 'Reviewer' },
];

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginDrawer({ isOpen, onClose }) {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const panelRef = useRef(null);
  useDialogFocus(panelRef, isOpen, onClose);

  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';

  const defaultRedirect = tokenParam
    ? `/accept-invitation?token=${encodeURIComponent(tokenParam)}`
    : location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: emailParam,
      password: '',
    },
  });

  useEffect(() => {
    if (emailParam) {
      setValue('email', emailParam);
    }
  }, [emailParam, setValue]);

  const handleDemoLogin = async (role) => {
    if (demoLoadingRole) return;
    setDemoLoadingRole(role);
    setSubmitError(null);
    try {
      const res = await demoLogin(role);
      if (res.success) {
        onClose();
        navigate(defaultRedirect, { replace: true });
      } else {
        setSubmitError(res.error);
      }
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await login({
        email: data.email,
        password: data.password,
      });

      if (result.success) {
        reset();
        onClose();
        navigate(defaultRedirect, { replace: true });
      } else {
        setSubmitError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Backdrop overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-brand-obsidian/60 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        aria-hidden="true"
      />

      {/* Slide-over Right Drawer */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        data-lenis-prevent
        aria-label="Login drawer"
        // Keeps the closed drawer out of the tab order. React 18 needs a string here.
        inert={isOpen ? undefined : ''}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-brand-line bg-white p-6 shadow-2xl outline-none transition-transform duration-300 ease-in-out sm:p-8 ${isOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'
          }`}
      >
        {/* Drawer Header with Close Button */}
        <div className="flex items-center justify-between border-b border-brand-line pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-obsidian text-brand-lime shadow-sm">
              <ShieldCheck size={22} />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-brand-obsidian">BrandCheck</span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                Polished before Published
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close login drawer"
            aria-label="Close login drawer"
            className="rounded-xl border border-brand-line p-2 text-brand-muted transition hover:bg-brand-sageLight hover:text-brand-obsidian active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-1 py-5">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-brand-obsidian">
              Welcome back
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Sign in to manage and audit your workspace brand standards.
            </p>
          </div>

          {tokenParam && (
            <div className="mt-4 rounded-xl border border-brand-sage bg-brand-sageLight p-3 text-xs font-semibold text-brand-forest">
              Sign in to accept your workspace invitation.
            </div>
          )}

          {/* 1-Click Evaluator Quick Access */}
          <div className="mt-5 rounded-2xl border border-brand-sage bg-brand-sageLight p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-brand-obsidian" />
                <span className="text-xs font-black uppercase tracking-wider text-brand-obsidian">
                  1-Click Evaluator Access
                </span>
              </div>
              <span className="rounded-full bg-brand-lime px-2 py-0.5 text-[10px] font-black text-brand-obsidian">
                Instant
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Instant login for hackathon judges &amp; reviewers:
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEMO_ROLES.map(({ role, label }) => (
                <button
                  key={role}
                  type="button"
                  disabled={demoLoadingRole !== null}
                  onClick={() => handleDemoLogin(role)}
                  className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-obsidian/15 bg-white px-2 py-2.5 text-xs font-bold text-brand-obsidian shadow-xs transition duration-150 hover:bg-brand-lime active:scale-[0.98] disabled:opacity-60"
                >
                  {demoLoadingRole === role && <Loader2 size={12} className="animate-spin" />}
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative my-5 text-center text-xs text-brand-muted">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-brand-line" />
            </div>
            <span className="relative bg-white px-3 font-semibold text-brand-muted">
              or sign in with credentials
            </span>
          </div>

          {/* The toast already announces this; the copy here stays put. */}
          {submitError && (
            <p className="mb-4 rounded-xl border border-brand-coral/40 bg-brand-coralWash p-3 text-sm font-semibold text-brand-coralDeep">
              {submitError}
            </p>
          )}

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <FormField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <FormField
              label="Password"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 py-3.5 text-sm font-extrabold text-brand-obsidian shadow-xs transition duration-150 hover:bg-brand-limeHover active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-brand-obsidian" />
                  <span>Logging in...</span>
                </>
              ) : (
                'Log in'
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            New to BrandCheck?{' '}
            <NavLink
              className="font-bold text-brand-obsidian underline decoration-brand-lime decoration-2 underline-offset-4 hover:text-black"
              to={tokenParam ? `/signup?email=${encodeURIComponent(emailParam)}&token=${tokenParam}` : '/signup'}
              onClick={onClose}
            >
              Create an account
            </NavLink>
          </p>
        </div>

        {/* Drawer Footer Notice */}
        <div className="border-t border-brand-line pt-3 text-center">
          <p className="text-[11px] font-medium text-brand-muted">
            Polished before Published • Zero silent AI rewrites
          </p>
        </div>
      </div>
    </>
  );
}
