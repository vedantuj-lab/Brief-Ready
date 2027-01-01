import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  Mail,
  MessageCircleQuestion,
  Sparkles,
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../services/auth';
import type { LoginResult } from '../services/auth';
import { isCloudConfigured } from '../services/cloudAuth';

interface ClientSignInViewProps {
  onBackHome: () => void;
  onSignIn: (email: string, password: string) => Promise<LoginResult>;
  onSignUp?: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<LoginResult>;
  onOwnerSignIn: () => void;
}

const BURGUNDY = '#5B2333';
const CHAMPAGNE = '#E7C78B';
const ROSE = '#D995A5';
const NAVY = '#20263E';

const PORTAL_PREVIEW = [
  {
    icon: FileCheck2,
    label: 'Project Requirements',
    detail: 'Specified scope & open decisions',
    tint: 'rgba(231,199,139,0.16)',
    color: '#F3E3BC',
  },
  {
    icon: MessageCircleQuestion,
    label: 'Questions Awaiting You',
    detail: 'Answer to unblock the build',
    tint: 'rgba(217,149,165,0.18)',
    color: '#F6C9D3',
  },
  {
    icon: Sparkles,
    label: 'Brief Awaiting Review',
    detail: 'Approve or request changes',
    tint: 'rgba(32,38,62,0.35)',
    color: '#C7CBE0',
  },
];

export const ClientSignInView: React.FC<ClientSignInViewProps> = ({
  onBackHome,
  onSignIn,
  onSignUp,
  onOwnerSignIn,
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
      errors.email = 'Please enter your client email.';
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
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const handleUseDemoCredentials = () => {
    setEmail(DEMO_ACCOUNTS.client.email);
    setPassword(DEMO_ACCOUNTS.client.password);
    setFieldErrors({});
    setError(null);
  };

  const inputBase =
    'w-full rounded-xl border bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/35 outline-none transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60';
  const focusHandlers = (hasError?: string) => ({
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
      if (!hasError) {
        e.currentTarget.style.borderColor = 'rgba(231,199,139,0.85)';
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(231,199,139,0.15)';
      }
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.style.borderColor = hasError
        ? 'rgba(217,149,165,0.9)'
        : 'rgba(255,255,255,0.18)';
      e.currentTarget.style.boxShadow = 'none';
    },
  });

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#2A1420] text-white">
      {/* Burgundy backdrop with champagne/rose/navy light */}
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_15%,#3A1B2C_0%,#5B2333_50%,#2A1420_100%)]" />
        <div
          className="absolute -top-24 right-0 h-[420px] w-[420px] rounded-full blur-[110px] opacity-45"
          style={{ backgroundColor: 'rgba(231,199,139,0.3)' }}
        />
        <div
          className="absolute top-1/3 -left-32 h-[400px] w-[400px] rounded-full blur-[110px] opacity-40"
          style={{ backgroundColor: 'rgba(217,149,165,0.3)' }}
        />
        <div
          className="absolute -bottom-24 right-1/4 h-[360px] w-[360px] rounded-full blur-[110px] opacity-35"
          style={{ backgroundColor: 'rgba(32,38,62,0.55)' }}
        />
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1400px] grid-cols-1 lg:grid-cols-12">
        {/* LEFT — brand & preview */}
        <div className="relative flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-7 lg:px-14 lg:py-12">
          <button
            type="button"
            onClick={onBackHome}
            className="flex w-fit items-center gap-3 transition-opacity hover:opacity-85 cursor-pointer"
            aria-label="Back to BriefReady home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-lg">
              <Sparkles className="h-5 w-5" style={{ color: BURGUNDY }} />
            </div>
            <span className="font-['Syne'] text-lg font-bold tracking-tight text-white sm:text-xl">
              Brief<span style={{ color: CHAMPAGNE }}>Ready</span>
              <span className="ml-2 rounded-full border border-white/25 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-widest text-[#F3E3BC]">
                Client Portal
              </span>
            </span>
          </button>

          <div className="my-10 space-y-8 lg:my-0">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#F3E3BC] backdrop-blur-sm">
                <span
                  className="h-1.5 w-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: CHAMPAGNE }}
                />
                For clients &amp; stakeholders
              </div>
              <h1 className="font-['Syne'] text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Your project. Your voice.{' '}
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: `linear-gradient(120deg, ${CHAMPAGNE}, ${ROSE} 55%, #F6C9D3)`,
                  }}
                >
                  Your clarity.
                </span>
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-[#F6E4D4]/80 sm:text-lg">
                Review project requirements, resolve open questions and stay
                aligned with your development team.
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">
                What you can do here
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PORTAL_PREVIEW.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/12 bg-white/[0.06] p-4 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/[0.1]"
                    >
                      <div
                        className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: item.tint }}
                      >
                        <Icon className="h-4 w-4" style={{ color: item.color }} />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {item.label}
                      </div>
                      <div className="mt-1 text-xs text-white/55">
                        {item.detail}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="max-w-md text-xs leading-relaxed text-white/45">
            Everything you approve here stays linked to the exact requirements
            your team analysed — nothing is assumed on your behalf.
          </p>
        </div>

        {/* RIGHT — form */}
        <div className="relative flex items-center justify-center px-5 py-10 sm:px-8 lg:col-span-5 lg:px-10">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/[0.08] p-7 shadow-[0_30px_80px_-20px_rgba(20,5,12,0.7)] backdrop-blur-xl sm:p-9">
            <div className="mb-7 space-y-2">
              <div className="flex items-center gap-2">
                <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Welcome to your client portal.
                </h2>
                <span className="rounded-full border border-[#E7C78B]/50 bg-[#E7C78B]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F3E3BC]">
                  Demo Account
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#F3E3BC]/85">
                Sign in to review your project and share the decisions your
                team needs.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
                  style={{
                    borderColor: 'rgba(217,149,165,0.6)',
                    backgroundColor: 'rgba(217,149,165,0.12)',
                    color: '#F6C9D3',
                  }}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="client-signup-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                  >
                    Your Name
                  </label>
                  <input
                    id="client-signup-name"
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

              <div>
                <label
                  htmlFor="client-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                >
                  Client Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="client-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email)
                        setFieldErrors((p) => ({ ...p, email: undefined }));
                      if (error) setError(null);
                    }}
                    disabled={loading}
                    className={inputBase}
                    style={{
                      borderColor: fieldErrors.email
                        ? 'rgba(217,149,165,0.9)'
                        : 'rgba(255,255,255,0.18)',
                    }}
                    {...focusHandlers(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-[#F6C9D3]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="client-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="client-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                      if (error) setError(null);
                    }}
                    disabled={loading}
                    className={`${inputBase} pr-12`}
                    style={{
                      borderColor: fieldErrors.password
                        ? 'rgba(217,149,165,0.9)'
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
                  <p className="mt-1.5 text-xs font-medium text-[#F6C9D3]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-sm font-bold text-[#5B2333] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${CHAMPAGNE}, #F3E3BC)`,
                  boxShadow: '0 12px 30px -10px rgba(231,199,139,0.45)',
                }}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#5B2333]/30 border-t-[#5B2333]" />
                    <span>{mode === 'signup' ? 'Creating account…' : 'Signing in…'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signup' ? 'Create Client Account' : 'Access Client Portal'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>

              {cloudMode && onSignUp && (
                <p className="pt-1 text-center text-xs text-white/55">
                  {mode === 'signin' ? (
                    <>
                      New client?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          setError(null);
                        }}
                        className="font-semibold text-[#E7C78B] underline-offset-2 hover:underline cursor-pointer"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signin');
                          setError(null);
                        }}
                        className="font-semibold text-[#E7C78B] underline-offset-2 hover:underline cursor-pointer"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>

            {/* Demo Access Credentials Card */}
            <div className="mt-6 rounded-2xl border border-[#E7C78B]/40 bg-[#E7C78B]/10 p-4 text-xs backdrop-blur-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#F3E3BC] tracking-wide uppercase text-[11px] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#E7C78B]" />
                  Demo Access Credentials
                </span>
                <span className="rounded-md bg-[#E7C78B]/20 px-2 py-0.5 text-[10px] font-bold text-[#F3E3BC] border border-[#E7C78B]/30">
                  CLIENT PORTAL
                </span>
              </div>

              <div className="space-y-2 mt-3">
                <div className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 border border-white/10">
                  <div>
                    <span className="block text-[10px] text-white/50 uppercase font-medium">Email</span>
                    <code className="text-xs font-mono text-white select-all">{DEMO_ACCOUNTS.client.email}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(DEMO_ACCOUNTS.client.email);
                      setCopiedField('email');
                      setTimeout(() => setCopiedField(null), 2000);
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#F3E3BC] hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'email' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedField === 'email' ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 border border-white/10">
                  <div>
                    <span className="block text-[10px] text-white/50 uppercase font-medium">Password</span>
                    <code className="text-xs font-mono text-white select-all">{DEMO_ACCOUNTS.client.password}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(DEMO_ACCOUNTS.client.password);
                      setCopiedField('password');
                      setTimeout(() => setCopiedField(null), 2000);
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#F3E3BC] hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer"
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
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7C78B]/50 bg-[#E7C78B]/20 py-2.5 text-xs font-bold text-[#F3E3BC] transition-colors hover:bg-[#E7C78B]/35 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Fill Client Credentials
              </button>
            </div>

            <p className="mt-5 text-center text-xs text-white/50">
              Workspace owner?{' '}
              <button
                type="button"
                onClick={onOwnerSignIn}
                className="font-semibold text-[#E7C78B] underline-offset-2 hover:underline cursor-pointer"
              >
                Sign in to the owner workspace
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
