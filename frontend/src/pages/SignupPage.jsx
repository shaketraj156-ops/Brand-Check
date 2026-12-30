import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';

const signupSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').trim(),
    email: z
      .string()
      .email('Please enter a valid email address')
      .trim()
      .toLowerCase(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    workspaceName: z
      .string()
      .min(2, 'Workspace name must be at least 2 characters')
      .max(100)
      .trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: emailParam,
      password: '',
      confirmPassword: '',
      workspaceName: '',
    },
  });

  useEffect(() => {
    if (emailParam) {
      setValue('email', emailParam);
    }
  }, [emailParam, setValue]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await signup({
        name: data.name,
        email: data.email,
        password: data.password,
        workspaceName: data.workspaceName,
      });

      if (result.success) {
        if (tokenParam) {
          navigate(`/accept-invitation?token=${encodeURIComponent(tokenParam)}`);
        } else {
          navigate('/dashboard/admin');
        }
      } else {
        setSubmitError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto my-4 w-full max-w-md rounded-3xl border border-brand-line bg-white p-6 shadow-xl sm:my-8 sm:p-9">
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-obsidian text-brand-lime shadow-md">
        <ShieldCheck size={24} />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
        Create your account
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Set up a workspace, add your brand knowledge and check your first draft.
      </p>

      {tokenParam && (
        <div className="mt-4 rounded-xl border border-brand-sage bg-brand-sageLight p-3 text-xs font-semibold text-brand-forest">
          You are signing up to accept a workspace invitation.
        </div>
      )}

      {/* The toast already announces this; the copy here stays put. */}
      {submitError && (
        <p className="mt-4 rounded-xl border border-brand-coral/40 bg-brand-coralWash p-3 text-sm font-semibold text-brand-coralDeep">
          {submitError}
        </p>
      )}

      <form
        className="mt-7 space-y-4"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <FormField
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Jane Doe"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          label="Workspace name"
          autoComplete="organization"
          placeholder="e.g. Acme Marketing"
          error={errors.workspaceName?.message}
          {...register('workspaceName')}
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
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 py-3.5 text-sm font-extrabold text-brand-obsidian shadow-sm transition duration-150 hover:bg-brand-limeHover active:scale-[0.98] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Creating your workspace...</span>
            </>
          ) : (
            'Create account & workspace'
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <NavLink
          to="/?login=true"
          className="font-bold text-brand-obsidian underline decoration-brand-lime decoration-2 underline-offset-4 hover:text-black"
        >
          Sign in
        </NavLink>
      </p>
    </section>
  );
}
