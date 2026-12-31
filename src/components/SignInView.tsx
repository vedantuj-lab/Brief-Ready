import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface SignInViewProps {
  onBackHome: () => void;
  onOpenWorkspace: () => void;
}

type PreviewFilter = 'all' | 'confirmed' | 'unclear' | 'missing';

export const SignInView: React.FC<SignInViewProps> = ({
  onBackHome,
  onOpenWorkspace,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [previewFilter, setPreviewFilter] = useState<PreviewFilter>('all');
  const submitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    // Preserve existing authentication foundation behavior without logging or storing credentials.
    setIsSubmitting(true);
    submitTimerRef.current = window.setTimeout(() => {
      submitTimerRef.current = null;
      setIsSubmitting(false);
      setSubmittedNotice(true);
    }, 220);
  };

  const isConfirmedActive = previewFilter === 'all' || previewFilter === 'confirmed';
  const isUnclearActive = previewFilter === 'all' || previewFilter === 'unclear';
  const isMissingActive = previewFilter === 'all' || previewFilter === 'missing';

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F5E9D8] text-[#18211F] overflow-x-hidden">
      {/* LEFT PANEL (~52% on Desktop): Multicolour BriefReady Brand Experience */}
      <aside
        aria-label="BriefReady overview"
        className="relative lg:w-[52%] flex flex-col justify-between overflow-hidden px-6 py-7 sm:px-10 sm:py-10 lg:px-12 lg:py-11 text-[#F5E9D8]"
        style={{
          background:
            'linear-gradient(142deg, #45213F 0%, #5C2847 46%, #A8443A 82%, #F06435 100%)',
        }}
      >
        {/* Decorative Atmospheric Layers & Geometric Grid (strictly behind text) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-[420px] h-[420px] rounded-full opacity-35 blur-3xl"
          style={{ background: '#B9A7F5' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 w-[380px] h-[380px] rounded-full opacity-35 blur-3xl"
          style={{ background: '#F06435' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #F5E9D8 1px, transparent 1px), linear-gradient(to bottom, #F5E9D8 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none hidden lg:block absolute -right-16 top-16 w-72 h-72 opacity-20"
          fill="none"
        >
          <circle cx="180" cy="180" r="155" stroke="#B9A7F5" strokeWidth="1.25" />
          <circle
            cx="180"
            cy="180"
            r="108"
            stroke="#F5E9D8"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
        </svg>

        {/* Top-Left Brand Lockup */}
        <div
          className="relative z-10 flex items-center justify-between gap-4 signin-enter"
          style={{ animationDelay: '40ms' }}
        >
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#F5E9D8] text-[#18211F] shadow-[0_10px_28px_rgba(20,8,18,0.32)] hover:bg-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B9A7F5]"
          >
            <BrandMark className="w-7 h-7 shrink-0" />
            <span className="landing-heading text-base font-bold tracking-tight">
              BriefReady
            </span>
          </button>

          <span className="hidden sm:inline text-[11px] font-mono uppercase tracking-[0.2em] text-[#F5E9D8]/75">
            Requirement Intelligence
          </span>
        </div>

        {/* Center Brand Headline + Interactive Product Preview */}
        <div className="relative z-10 my-7 lg:my-8 space-y-6">
          <div className="space-y-3.5">
            <h1
              className="landing-heading text-[clamp(1.85rem,3.4vw,3.15rem)] font-bold tracking-[-0.03em] leading-[1.07] text-[#F5E9D8] text-balance signin-enter"
              style={{ animationDelay: '110ms' }}
            >
              Every great project{' '}
              <span className="text-[#B9A7F5]">starts with clarity.</span>
            </h1>

            <p
              className="landing-body text-sm sm:text-base leading-[1.65] text-[#F5E9D8]/88 max-w-xl signin-enter"
              style={{ animationDelay: '180ms' }}
            >
              Turn unclear client requests into structured requirements, verified
              decisions and actionable project briefs.
            </p>
          </div>

          {/* Interactive Product Visualisation (Hidden on compact mobile to keep login fast) */}
          <div
            className="hidden sm:block rounded-3xl bg-[#1C121D]/78 backdrop-blur-md border border-[#F5E9D8]/16 p-5 shadow-[0_24px_60px_-24px_rgba(10,3,9,0.75)] signin-enter"
            style={{ animationDelay: '250ms' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#B9A7F5]">
                Illustrative Product Preview · Example Request
              </span>

              {/* Interactive Focus Selector */}
              <div
                role="tablist"
                aria-label="Highlight requirement category in preview"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/8"
              >
                {(['all', 'confirmed', 'unclear', 'missing'] as PreviewFilter[]).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={previewFilter === tab}
                      onClick={() => setPreviewFilter(tab)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B9A7F5] ${
                        previewFilter === tab
                          ? 'bg-[#F5E9D8] text-[#18211F]'
                          : 'text-[#F5E9D8]/75 hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Source Client Request with Dynamic Phrase Highlighting */}
            <div className="mt-3.5 rounded-2xl bg-[#2B192B]/85 border border-white/10 px-4 py-3">
              <p className="landing-body text-xs sm:text-[13px] leading-relaxed text-[#F5E9D8]/92">
                &ldquo;Build a{' '}
                <span
                  className={`px-1 rounded transition-colors ${
                    isUnclearActive
                      ? 'bg-[#F06435]/35 text-[#F5E9D8] underline decoration-[#F06435] underline-offset-4'
                      : 'text-[#F5E9D8]/60'
                  }`}
                >
                  modern
                </span>{' '}
                <span
                  className={`px-1 rounded transition-colors ${
                    isConfirmedActive
                      ? 'bg-emerald-500/30 text-white underline decoration-emerald-400 underline-offset-4'
                      : 'text-[#F5E9D8]/60'
                  }`}
                >
                  e-commerce website
                </span>{' '}
                with{' '}
                <span
                  className={`px-1 rounded transition-colors ${
                    isConfirmedActive
                      ? 'bg-emerald-500/30 text-white underline decoration-emerald-400 underline-offset-4'
                      : 'text-[#F5E9D8]/60'
                  }`}
                >
                  customer login
                </span>{' '}
                and{' '}
                <span
                  className={`px-1 rounded transition-colors ${
                    isConfirmedActive
                      ? 'bg-emerald-500/30 text-white underline decoration-emerald-400 underline-offset-4'
                      : 'text-[#F5E9D8]/60'
                  }`}
                >
                  payment options
                </span>
                . Deliver it{' '}
                <span
                  className={`px-1 rounded transition-colors ${
                    isUnclearActive
                      ? 'bg-[#F06435]/35 text-[#F5E9D8] underline decoration-[#F06435] underline-offset-4'
                      : 'text-[#F5E9D8]/60'
                  }`}
                >
                  ASAP
                </span>
                .&rdquo;
              </p>
            </div>

            {/* Visual Connector Indicator */}
            <div
              aria-hidden="true"
              className="flex items-center justify-around py-1.5 text-[#F5E9D8]/35"
            >
              <span className="w-px h-3 bg-emerald-400/60" />
              <span className="w-px h-3 bg-[#F06435]/70" />
              <span className="w-px h-3 bg-[#F28B82]/70" />
            </div>

            {/* Three Compact Requirement Panels */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* CONFIRMED */}
              <div
                className={`rounded-xl border p-3 transition-opacity duration-200 ${
                  isConfirmedActive
                    ? 'bg-emerald-950/55 border-emerald-400/40 opacity-100'
                    : 'bg-white/5 border-white/10 opacity-45'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-300 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>CONFIRMED</span>
                </div>
                <ul className="space-y-1 text-[11px] text-[#F5E9D8]/90 leading-snug">
                  <li>E-commerce site</li>
                  <li>Customer login</li>
                  <li>Payment options</li>
                </ul>
              </div>

              {/* UNCLEAR */}
              <div
                className={`rounded-xl border p-3 transition-opacity duration-200 ${
                  isUnclearActive
                    ? 'bg-[#F06435]/22 border-[#F06435]/50 opacity-100'
                    : 'bg-white/5 border-white/10 opacity-45'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#FFB89A] mb-2">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>UNCLEAR</span>
                </div>
                <ul className="space-y-1 text-[11px] text-[#F5E9D8]/90 leading-snug">
                  <li>Modern design</li>
                  <li>ASAP timeline</li>
                </ul>
              </div>

              {/* MISSING */}
              <div
                className={`rounded-xl border p-3 transition-opacity duration-200 ${
                  isMissingActive
                    ? 'bg-[#F28B82]/18 border-[#F28B82]/50 opacity-100'
                    : 'bg-white/5 border-white/10 opacity-45'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#F28B82] mb-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>MISSING</span>
                </div>
                <ul className="space-y-1 text-[11px] text-[#F5E9D8]/90 leading-snug">
                  <li>Payment gateway</li>
                  <li>Delivery date</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Left Signature Message */}
        <div
          className="relative z-10 pt-3 border-t border-[#F5E9D8]/16 flex flex-wrap items-center justify-between gap-2 signin-enter"
          style={{ animationDelay: '320ms' }}
        >
          <p className="text-xs sm:text-[13px] font-medium tracking-wide text-[#F5E9D8]/85">
            Less guessing. Better planning. Stronger delivery.
          </p>
        </div>
      </aside>

      {/* RIGHT PANEL (~48% on Desktop): Warm Cream & Lavender Auth Surface */}
      <main className="relative lg:w-[48%] flex flex-col justify-between px-5 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-11 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-[#F5E9D8] overflow-hidden">
        {/* Subtle Lavender & Burnt-Orange Ambient Details */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full opacity-45 blur-3xl"
          style={{ background: '#B9A7F5' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: '#F06435' }}
        />

        {/* Top Back Link */}
        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#45213F] hover:text-[#F06435] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] rounded-md py-1 px-1.5 -ml-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to BriefReady</span>
          </button>
        </div>

        {/* Elevated Authentication Card */}
        <div className="relative z-10 w-full max-w-[440px] mx-auto my-8">
          <div
            className="rounded-3xl bg-[#FBF6EE]/92 backdrop-blur-md border border-[#45213F]/14 shadow-[0_26px_64px_-24px_rgba(69,33,63,0.24)] overflow-hidden signin-enter"
            style={{ animationDelay: '100ms' }}
          >
            {/* Multicolour Top Accent Strip */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full"
              style={{
                background:
                  'linear-gradient(90deg, #45213F 0%, #B9A7F5 50%, #F06435 100%)',
              }}
            />

            <div className="p-6 sm:p-8 lg:p-9">
              {/* Logo + Heading */}
              <div
                className="signin-enter"
                style={{ animationDelay: '150ms' }}
              >
                <div className="inline-flex items-center gap-2.5 mb-5">
                  <BrandMark className="w-7 h-7 shrink-0" />
                  <span className="landing-heading text-base font-bold text-[#18211F] tracking-tight">
                    BriefReady
                  </span>
                </div>

                <h2 className="landing-heading text-2xl sm:text-3xl font-bold text-[#18211F] tracking-tight">
                  Welcome back.
                </h2>
                <p className="landing-body mt-2 text-sm text-[#45213F]/80 leading-relaxed">
                  Sign in to continue turning project requests into clear, actionable
                  briefs.
                </p>
              </div>

              {submittedNotice ? (
                <div className="mt-7 space-y-5 briefready-panel-enter">
                  <div
                    role="status"
                    className="rounded-2xl border border-[#45213F]/15 bg-[#EFE6FA] p-4 sm:p-5 text-sm text-[#18211F] leading-relaxed"
                  >
                    <p className="font-bold text-[#45213F]">
                      Account authentication setup pending
                    </p>
                    <p className="landing-body mt-1.5 text-xs sm:text-[13px] text-[#18211F]/80 leading-relaxed">
                      BriefReady&rsquo;s backend currently powers AI requirement analysis,
                      while user sign-in is not yet connected. No credentials were
                      transmitted or stored.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={onOpenWorkspace}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-[#18211F] rounded-xl transition-all duration-200 hover:scale-[1.01] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#45213F]"
                      style={{
                        background:
                          'linear-gradient(135deg, #F06435 0%, #F28B82 100%)',
                      }}
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmittedNotice(false)}
                      className="py-3 px-4 text-sm font-semibold text-[#45213F] bg-white border border-[#45213F]/18 hover:bg-[#F5E9D8]/60 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435]"
                    >
                      Edit Email
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#F06435]/40 bg-[#F28B82]/22 px-4 py-3 text-xs sm:text-[13px] font-semibold text-[#45213F]"
                    >
                      {errorMsg}
                    </div>
                  )}

                  {/* Work Email Field */}
                  <div
                    className="signin-enter"
                    style={{ animationDelay: '210ms' }}
                  >
                    <label
                      htmlFor="signin-email"
                      className="block text-xs font-bold uppercase tracking-wider text-[#45213F]/85 mb-2"
                    >
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        className="w-4 h-4 text-[#45213F]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full rounded-xl border border-[#45213F]/18 bg-white pl-10 pr-4 py-3 text-sm text-[#18211F] placeholder:text-[#18211F]/40 focus:outline-none focus:border-[#F06435] focus:ring-4 focus:ring-[#B9A7F5]/45 transition-all"
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div
                    className="signin-enter"
                    style={{ animationDelay: '270ms' }}
                  >
                    <label
                      htmlFor="signin-password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#45213F]/85 mb-2"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        aria-hidden="true"
                        className="w-4 h-4 text-[#45213F]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-[#45213F]/18 bg-white pl-10 pr-11 py-3 text-sm text-[#18211F] placeholder:text-[#18211F]/40 focus:outline-none focus:border-[#F06435] focus:ring-4 focus:ring-[#B9A7F5]/45 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 px-3.5 flex items-center text-[#45213F]/55 hover:text-[#45213F] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] rounded-r-xl"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Primary Sign In Button */}
                  <div
                    className="pt-1 signin-enter"
                    style={{ animationDelay: '330ms' }}
                  >
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="group w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-xl text-sm font-bold text-[#18211F] shadow-[0_14px_30px_-14px_rgba(240,100,53,0.7)] hover:shadow-[0_18px_36px_-14px_rgba(240,100,53,0.85)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#45213F]"
                      style={{
                        background:
                          'linear-gradient(135deg, #F06435 0%, #F28B82 100%)',
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing In…</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Understated Right Panel Footer */}
        <div className="relative z-10 text-center">
          <p className="landing-body text-xs text-[#45213F]/68">
            Your workspace for clearer project decisions.
          </p>
        </div>
      </main>
    </div>
  );
};
