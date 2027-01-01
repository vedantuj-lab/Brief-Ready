import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Check,
  ChevronRight,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../services/auth';
import type { LoginResult } from '../services/auth';
import { isCloudConfigured } from '../services/cloudAuth';

interface SignInViewProps {
  onBackHome: () => void;
  onSignIn: (email: string, password: string) => Promise<LoginResult>;
  onSignUp?: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<LoginResult>;
  onClientSignIn?: () => void;
}

const CHARCOAL = '#1C1917';
const FOREST = '#1E5C46';
const ORANGE = '#C2410C';
const AMBER = '#F2B544';
const IVORY = '#F5F0E6';

const PIPELINE_STEPS = [
  {
    icon: FileText,
    label: 'Original Request',
    chip: 'Client message',
    chipStyle: { backgroundColor: 'rgba(46, 139, 102, 0.22)', color: '#D9F2E4' },
  },
  {
    icon: Cpu,
    label: 'AI Analysis',
    chip: 'Gemini powered',
    chipStyle: { backgroundColor: 'rgba(242, 181, 68, 0.2)', color: '#F7E3B0' },
  },
  {
    icon: Check,
    label: 'Verified Requirements',
    chip: 'Evidence checked',
    chipStyle: { backgroundColor: 'rgba(194, 65, 12, 0.28)', color: '#F6C9A8' },
  },
  {
    icon: Briefcase,
    label: 'Project Brief',
    chip: 'Structured output',
    chipStyle: { backgroundColor: 'rgba(46, 139, 102, 0.22)', color: '#D9F2E4' },
  },
];

export const SignInView: React.FC<SignInViewProps> = ({
  onBackHome,
  onSignIn,
  onSignUp,
  onClientSignIn,
}) => {
  const cloudMode = isCloudConfigured();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Please enter your work email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Please enter your password.';
    }
    if (mode === 'signup' && password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validate()) return;

    setLoading(true);

    try {
      const result =
        mode === 'signup' && onSignUp
          ? await onSignUp(email, password, displayName.trim() || email.trim())
          : await onSignIn(email, password);
      if (!result.ok) {
        setError(
          result.error || 'Sign in failed. Please check your credentials.'
        );
        setLoading(false);
      }
      // On success App navigates to the dashboard; keep loading state visible.
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const handleUseDemoCredentials = () => {
    setEmail(DEMO_ACCOUNTS.owner.email);
    setPassword(DEMO_ACCOUNTS.owner.password);
    setFieldErrors({});
    setError(null);
  };

  const inputBase =
    'w-full rounded-xl border bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/35 outline-none transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60';
  const focusHandlers = (hasError?: string) => ({
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
      if (!hasError) {
        e.currentTarget.style.borderColor = 'rgba(242,181,68,0.8)';
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(242,181,68,0.15)';
      }
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.style.borderColor = hasError
        ? 'rgba(251,146,60,0.7)'
        : 'rgba(255,255,255,0.18)';
      e.currentTarget.style.boxShadow = 'none';
    },
  });

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#101C17] text-white">
      {/* Cinematic backdrop: charcoal-green base with forest/amber/orange light orbs */}
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_15%_10%,#1E4D3B_0%,#16382B_48%,#101C17_100%)]" />
        <div
          className="absolute -top-32 -left-24 h-[480px] w-[480px] rounded-full blur-[110px] opacity-50"
          style={{ backgroundColor: 'rgba(46,139,102,0.4)' }}
        />
        <div
          className="absolute top-1/3 -right-32 h-[420px] w-[420px] rounded-full blur-[110px] opacity-40"
          style={{ backgroundColor: 'rgba(242,181,68,0.3)' }}
        />
        <div
          className="absolute -bottom-32 left-1/4 h-[380px] w-[380px] rounded-full blur-[110px] opacity-35"
          style={{ backgroundColor: 'rgba(194,65,12,0.4)' }}
        />
        {/* Subtle grid lines for a tech feel */}
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
      </div>

      {/* Split layout */}
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1400px] grid-cols-1 lg:grid-cols-12">
        {/* ================= LEFT PANEL: Brand & Pipeline Preview ================= */}
        <div className="relative flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-7 lg:px-14 lg:py-12">
          {/* Brand */}
          <button
            type="button"
            onClick={onBackHome}
            className="flex w-fit items-center gap-3 transition-opacity hover:opacity-85 cursor-pointer"
            aria-label="Back to BriefReady home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-lg">
              <Sparkles className="h-5 w-5" style={{ color: FOREST }} />
            </div>
            <span className="font-['Syne'] text-lg font-bold tracking-tight text-white sm:text-xl">
              Brief<span style={{ color: AMBER }}>Ready</span>
            </span>
          </button>

          {/* Headline + pipeline */}
          <div className="my-10 space-y-8 lg:my-0">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#F5E9D8] backdrop-blur-sm">
                <span
                  className="h-1.5 w-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: AMBER }}
                />
                Requirement Intelligence Platform
              </div>
              <h1 className="font-['Syne'] text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Clarity begins{' '}
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: `linear-gradient(120deg, ${IVORY}, ${AMBER} 55%, ${ORANGE})`,
                  }}
                >
                  before development.
                </span>
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-[#F3EAD8]/80 sm:text-lg">
                Transform incomplete client requests into structured,
                evidence-backed project requirements.
              </p>
            </div>

            {/* Pipeline preview */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">
                How BriefReady works
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PIPELINE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <React.Fragment key={step.label}>
                      <div className="group rounded-2xl border border-white/12 bg-white/[0.06] p-4 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/[0.1]">
                        <div
                          className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: step.chipStyle.backgroundColor,
                          }}
                        >
                          <Icon
                            className="h-4 w-4"
                            style={{ color: step.chipStyle.color }}
                          />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {step.label}
                        </div>
                        <div
                          className="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={step.chipStyle}
                        >
                          {step.chip}
                        </div>
                      </div>
                      {idx < PIPELINE_STEPS.length - 1 && (
                        <div className="hidden items-center justify-center sm:flex">
                          <ChevronRight className="h-5 w-5 text-white/30" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer note */}
          <p className="max-w-md text-xs leading-relaxed text-white/45">
            Built for freelancers, agencies, and product teams who need
            requirements they can actually build from.
          </p>
        </div>

        {/* ================= RIGHT PANEL: Auth Form ================= */}
        <div className="relative flex items-center justify-center px-5 py-10 sm:px-8 lg:col-span-5 lg:px-10">
          {/* Floating glass card */}
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/[0.08] p-7 shadow-[0_30px_80px_-20px_rgba(12,20,16,0.7)] backdrop-blur-xl sm:p-9">
            {/* Heading */}
            <div className="mb-7 space-y-2">
              <div className="flex items-center gap-2">
                <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Welcome back.
                </h2>
                <span className="rounded-full border border-[#F2B544]/50 bg-[#F2B544]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F7E3B0]">
                  Demo Account
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#F5E9D8]/85">
                Access your BriefReady workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Error banner */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
                  style={{
                    borderColor: 'rgba(251,146,60,0.45)',
                    backgroundColor: 'rgba(251,146,60,0.12)',
                    color: '#FED7AA',
                  }}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="signup-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                  >
                    Your Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jane Doe"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={loading}
                    className={inputBase}
                    style={{ borderColor: 'rgba(255,255,255,0.18)' }}
                    {...focusHandlers()}
                  />
                </div>
              )}

              {/* Email */}
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          email: undefined,
                        }));
                      }
                      if (error) setError(null);
                    }}
                    disabled={loading}
                    className={inputBase}
                    style={{
                      borderColor: fieldErrors.email
                        ? 'rgba(251,146,60,0.7)'
                        : 'rgba(255,255,255,0.18)',
                    }}
                    {...focusHandlers(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-[#FDBA74]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signin-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                      if (error) setError(null);
                    }}
                    disabled={loading}
                    className={`${inputBase} pr-12`}
                    style={{
                      borderColor: fieldErrors.password
                        ? 'rgba(251,146,60,0.7)'
                        : 'rgba(255,255,255,0.18)',
                    }}
                    {...focusHandlers(fieldErrors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs font-medium text-[#FDBA74]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-sm font-bold text-[#FFF8EC] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${FOREST}, ${ORANGE})`,
                  boxShadow: '0 12px 30px -10px rgba(194,65,12,0.55)',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{mode === 'signup' ? 'Creating account…' : 'Signing in…'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>

              {cloudMode && onSignUp && (
                <p className="pt-1 text-center text-xs text-white/55">
                  {mode === 'signin' ? (
                    <>
                      New workspace owner?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          setError(null);
                        }}
                        className="font-semibold text-[#F2B544] underline-offset-2 hover:underline cursor-pointer"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signin');
                          setError(null);
                        }}
                        className="font-semibold text-[#F2B544] underline-offset-2 hover:underline cursor-pointer"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>

            {/* Demo Access Credentials Card */}
            <div className="mt-6 rounded-2xl border border-[#F2B544]/40 bg-[#F2B544]/10 p-4 text-xs backdrop-blur-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#F7E3B0] tracking-wide uppercase text-[11px] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#F2B544]" />
                  Demo Access Credentials
                </span>
                <span className="rounded-md bg-[#F2B544]/20 px-2 py-0.5 text-[10px] font-bold text-[#F7E3B0] border border-[#F2B544]/30">
                  WORKSPACE OWNER
                </span>
              </div>

              <div className="space-y-2 mt-3">
                <div className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 border border-white/10">
                  <div>
                    <span className="block text-[10px] text-white/50 uppercase font-medium">Email</span>
                    <code className="text-xs font-mono text-white select-all">{DEMO_ACCOUNTS.owner.email}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(DEMO_ACCOUNTS.owner.email);
                      setCopiedField('email');
                      setTimeout(() => setCopiedField(null), 2000);
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#F7E3B0] hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'email' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedField === 'email' ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 border border-white/10">
                  <div>
                    <span className="block text-[10px] text-white/50 uppercase font-medium">Password</span>
                    <code className="text-xs font-mono text-white select-all">{DEMO_ACCOUNTS.owner.password}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(DEMO_ACCOUNTS.owner.password);
                      setCopiedField('password');
                      setTimeout(() => setCopiedField(null), 2000);
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#F7E3B0] hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'password' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedField === 'password' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleUseDemoCredentials}
                disabled={loading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#F2B544]/50 bg-[#F2B544]/20 py-2.5 text-xs font-bold text-[#F7E3B0] transition-colors hover:bg-[#F2B544]/35 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Fill Owner Credentials
              </button>
            </div>

            {onClientSignIn && (
              <p className="mt-5 text-center text-xs text-white/50">
                Are you a client reviewing a project?{' '}
                <button
                  type="button"
                  onClick={onClientSignIn}
                  className="font-semibold text-[#F2B544] underline-offset-2 hover:underline cursor-pointer"
                >
                  Sign in to the client portal
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
