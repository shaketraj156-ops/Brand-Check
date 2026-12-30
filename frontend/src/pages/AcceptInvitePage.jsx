import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, NavLink } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ShieldCheck,
  AlertTriangle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import FormField from '../components/FormField';
import { LoadingRegion, Skeleton } from '../components/Skeleton';

const acceptSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').trim(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function getRoleDashboardPath(role) {
  if (role === 'ADMIN') return '/dashboard/admin';
  if (role === 'REVIEWER') return '/dashboard/reviewer';
  return '/dashboard/creator';
}

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  const navigate = useNavigate();

  const { setSession } = useAuth();
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewError, setPreviewError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(acceptSchema),
    defaultValues: {
      name: '',
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (!token) {
      setPreviewError('Missing invitation token. Please check your invitation email or link.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchPreview() {
      try {
        setLoading(true);
        setPreviewError(null);
        const res = await api.get(`/invitations/preview?token=${encodeURIComponent(token)}`);
        const data = res.data?.data || res.data;
        if (!cancelled) {
          if (!data || !data.workspaceName || !data.role || !data.email) {
            setPreviewError('Invitation details could not be loaded.');
          } else {
            setInvitation(data);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err.response?.data?.error?.message ||
            err.response?.data?.message ||
            'This invitation link is invalid, expired, or has already been used.';
          setPreviewError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchPreview();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await api.post('/invitations/accept', {
        token,
        name: data.name,
        password: data.password,
      });

      const resData = res.data?.data || res.data;
      const { user: acceptedUser, workspace: joinedWorkspace, accessToken } = resData;

      setSession({
        user: acceptedUser,
        workspace: joinedWorkspace,
        accessToken,
      });

      toast.success(
        `Joined ${joinedWorkspace.name} as ${joinedWorkspace.role}!`
      );
      navigate(getRoleDashboardPath(joinedWorkspace.role), { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        'Failed to accept invitation';
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <LoadingRegion
        label="Verifying invitation"
        className="mx-auto max-w-md rounded-3xl border border-brand-line bg-white p-7 shadow-xs sm:p-9"
      >
        <Skeleton className="h-12 w-12 rounded-2xl" />
        <Skeleton className="mt-5 h-7 w-3/4" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-8 h-11 w-full" />
        <Skeleton className="mt-4 h-11 w-full" />
        <Skeleton className="mt-4 h-11 w-full" />
      </LoadingRegion>
    );
  }

  if (previewError || !invitation) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-brand-coral/30 bg-white p-7 text-center shadow-xs sm:p-9">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-coralWash text-brand-coralInk">
          <AlertTriangle size={24} />
        </div>
        <h1 className="text-xl font-bold text-brand-obsidian">Invalid or Expired Invitation</h1>
        <p className="mt-2 text-sm text-slate-600">
          {previewError || 'This invitation link is invalid, expired, or has already been used.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <NavLink
            to="/?login=true"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-obsidian px-5 py-2.5 text-xs font-bold text-brand-lime transition hover:bg-brand-obsidianHover"
          >
            Go to Login
          </NavLink>
          <NavLink
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-brand-line bg-white px-4 py-2.5 text-xs font-semibold text-brand-obsidian hover:bg-brand-paper"
          >
            Back to Home
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-brand-line bg-white p-7 shadow-xs sm:p-9">
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-obsidian text-brand-lime shadow-xs">
        <ShieldCheck size={24} />
      </div>

      <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-1 text-xs font-bold text-brand-forest">
        Workspace Invitation
      </span>

      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-obsidian">
        Join {invitation.workspaceName} as {invitation.role}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Create your account details below to accept your invitation and join{' '}
        <strong className="font-semibold text-brand-obsidian">{invitation.workspaceName}</strong>.
      </p>

      <div className="mt-4 rounded-xl border border-brand-line bg-brand-paper p-3.5 text-xs text-slate-600">
        Invitation for:{' '}
        <strong className="font-semibold text-brand-obsidian">{invitation.email}</strong>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-brand-coral/40 bg-brand-coralWash p-3.5 text-xs text-brand-coralDeep"
        >
          <p className="font-semibold">{submitError}</p>
          <NavLink
            to={`/?login=true&email=${encodeURIComponent(invitation.email)}`}
            className="mt-2 inline-block font-bold text-brand-obsidian underline"
          >
            Go to Login
          </NavLink>
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Jane Doe"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 py-3 text-sm font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-brand-obsidian" />
              <span>Joining Workspace...</span>
            </>
          ) : (
            <>
              <span>Join {invitation.workspaceName} as {invitation.role}</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
