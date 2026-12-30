import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NavLink } from 'react-router-dom';
import {
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Loader2,
  Mail,
  FileText,
  CheckSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

const inviteSchema = z.object({
  email: z.string().email('Please enter a valid email address').trim().toLowerCase(),
  role: z.enum(['CREATOR', 'REVIEWER'], {
    required_error: 'Please select a role',
  }),
});

export default function InviteMemberPage() {
  const { currentWorkspace } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [sentInvitation, setSentInvitation] = useState(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      role: 'CREATOR',
    },
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setCopied(false);

    try {
      const res = await api.post('/invitations', {
        email: data.email,
        role: data.role,
      });

      const payload = res.data?.data || res.data;
      const invitation = payload.invitation || payload;
      const inviteLink = payload.inviteLink || payload.inviteUrl || '';
      setSentInvitation({
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
        inviteLink,
      });

      toast.success('Invitation link generated!');
      reset();
    } catch (error) {
      const msg =
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        error.message ||
        'Failed to send invitation';
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!sentInvitation?.inviteLink) return;
    try {
      await navigator.clipboard.writeText(sentInvitation.inviteLink);
      setCopied(true);
      toast.success('Invitation link copied to clipboard!');
      setTimeout(() => setCopied(false), 2500);
    } catch (_err) {
      toast.error('Unable to copy automatically. Please copy the link manually.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <NavLink
        to="/dashboard/admin"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted transition hover:text-brand-obsidian"
      >
        <ArrowLeft size={14} /> Back to Admin Dashboard
      </NavLink>

      <div className="rounded-3xl border border-brand-line bg-white p-7 shadow-xs sm:p-9">
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-obsidian text-brand-lime shadow-xs">
          <UserPlus size={22} />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-obsidian">Invite Team Member</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Invite a collaborator to join{' '}
          <strong className="text-brand-obsidian">{currentWorkspace?.name || 'your workspace'}</strong>.
        </p>

        {sentInvitation ? (
          <div className="mt-8 rounded-2xl border border-brand-sage bg-brand-sageLight p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-forest" />
              <div className="space-y-1">
                <h3 className="font-bold text-brand-forest">Invitation link generated</h3>
                <p className="text-sm text-brand-forestSoft">
                  Share this link with{' '}
                  <strong className="font-semibold text-brand-forest">{sentInvitation.email}</strong>{' '}
                  to join as a <span className="font-bold uppercase">{sentInvitation.role}</span>.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-brand-sage bg-white p-3.5">
              <p className="text-xs font-medium text-brand-muted">Direct Invitation Link:</p>
              {sentInvitation.inviteLink ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    readOnly
                    aria-label="Direct Invitation Link"
                    value={sentInvitation.inviteLink}
                    className="w-full bg-transparent font-mono text-xs text-brand-obsidian outline-none select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-obsidian px-3.5 py-1.5 text-xs font-bold text-brand-lime transition hover:bg-brand-obsidianHover"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              ) : (
                <p className="mt-1.5 text-xs font-medium text-brand-muted">
                  No invitation link was returned. Please try creating a new invitation.
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setSentInvitation(null);
                  setSubmitError(null);
                  setCopied(false);
                }}
                className="rounded-xl bg-brand-obsidian px-4 py-2.5 text-xs font-bold text-brand-lime shadow-xs hover:bg-brand-obsidianHover"
              >
                Invite Another Member
              </button>
              <NavLink
                to="/dashboard/admin"
                className="rounded-xl border border-brand-line bg-white px-4 py-2.5 text-xs font-semibold text-brand-obsidian hover:bg-brand-paper"
              >
                View Workspace Members
              </NavLink>
            </div>
          </div>
        ) : (
          <form className="mt-7 space-y-6" onSubmit={handleSubmit(onSubmit)} noValidate>
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-brand-coral/40 bg-brand-coralWash p-3.5 text-xs font-medium text-brand-coralDeep"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-coralInk" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label htmlFor="invite-email" className="block text-sm font-semibold text-brand-obsidian">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-brand-muted">
                  <Mail size={16} />
                </div>
                <input
                  id="invite-email"
                  className="w-full rounded-xl border border-brand-line bg-white py-2.5 pl-10 pr-4 text-sm text-brand-obsidian placeholder-slate-500 outline-none transition focus:border-brand-obsidian focus:ring-2 focus:ring-brand-lime/60"
                  type="email"
                  placeholder="teammate@company.com"
                  aria-invalid={errors.email ? 'true' : undefined}
                  aria-describedby={errors.email ? 'invite-email-error' : undefined}
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p id="invite-email-error" className="mt-1 text-xs font-semibold text-brand-coralInk">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div role="radiogroup" aria-labelledby="invite-role-label">
              <p id="invite-role-label" className="block text-sm font-semibold text-brand-obsidian">
                Assign Role
              </p>
              <p className="mt-0.5 text-xs text-brand-muted">
                Choose the permissions this member will have in this workspace.
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="relative flex cursor-pointer rounded-2xl border border-brand-line bg-white p-4 shadow-xs transition hover:border-brand-obsidian focus-within:border-brand-obsidian has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:checked]:border-brand-obsidian has-[:checked]:bg-brand-paper has-[:checked]:ring-1 has-[:checked]:ring-brand-obsidian">
                  <input
                    type="radio"
                    value="CREATOR"
                    className="sr-only"
                    {...register('role')}
                  />
                  <div className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-obsidian text-brand-lime">
                      <FileText size={17} />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-brand-obsidian">Creator</p>
                      <p className="mt-0.5 text-xs leading-normal text-brand-muted">
                        Drafts content, runs brand checks, and addresses reviewer findings.
                      </p>
                    </div>
                  </div>
                </label>

                <label className="relative flex cursor-pointer rounded-2xl border border-brand-line bg-white p-4 shadow-xs transition hover:border-brand-obsidian focus-within:border-brand-obsidian has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:checked]:border-brand-obsidian has-[:checked]:bg-brand-paper has-[:checked]:ring-1 has-[:checked]:ring-brand-obsidian">
                  <input
                    type="radio"
                    value="REVIEWER"
                    className="sr-only"
                    {...register('role')}
                  />
                  <div className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-obsidian text-brand-coral">
                      <CheckSquare size={17} />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-brand-obsidian">Reviewer</p>
                      <p className="mt-0.5 text-xs leading-normal text-brand-muted">
                        Reviews queue drafts, verifies brand compliance, and approves publishing.
                      </p>
                    </div>
                  </div>
                </label>
              </div>
              {errors.role && (
                <p className="mt-1 text-xs font-medium text-brand-coralInk">{errors.role.message}</p>
              )}
            </div>

            <div className="rounded-2xl border border-brand-line bg-brand-paper p-4 text-xs text-slate-600">
              <span className="font-bold text-brand-obsidian">Note:</span> Sending an invitation
              generates a secure one-time link valid for 7 days that you can copy and share
              directly.
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 py-3 text-sm font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-brand-obsidian" />
                  <span>Sending Invitation...</span>
                </>
              ) : (
                'Send Invitation'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
