import React from 'react';
import { AlertTriangle, Compass, RefreshCw } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

const FAILURE_MODES = [
  {
    number: '01',
    title: 'Silent misunderstandings before kickoff',
    summary:
      'Clients write broad phrases like "simple dashboard" or "clean redesign" assuming their mental model matches yours. Both sides sign off on different projects.',
    consequence: 'Misaligned expectations surface during mid-sprint demos instead of discovery.',
    Icon: Compass,
  },
  {
    number: '02',
    title: 'Scope disagreements mid-delivery',
    summary:
      'When decisions not provided—such as user roles, third-party integrations, or admin workflows—are left unstated at intake, teams discover them halfway through implementation.',
    consequence: 'Engineers pause delivery while project leads renegotiate scope and budget.',
    Icon: AlertTriangle,
  },
  {
    number: '03',
    title: 'Avoidable rework and delayed launches',
    summary:
      'Building UI or data models around unverified guesses forces teams to tear down and rebuild completed features once stakeholders review real screens.',
    consequence: 'Hours go to rewriting settled code instead of shipping verified requirements.',
    Icon: RefreshCw,
  },
];

export const ProblemSection: React.FC = () => {
  const { ref, visible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      id="product"
      className="relative overflow-hidden bg-[#45213F] text-[#F5E9D8] py-24 lg:py-32"
    >
      {/* Top gradient bridge from dark cinematic hero into deep plum */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background:
            'linear-gradient(180deg, rgba(3, 8, 11, 0.78) 0%, rgba(69, 33, 63, 0) 100%)',
        }}
      />

      {/* Ambient burnt-orange and coral studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
        style={{ background: '#F06435' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full opacity-20 blur-3xl"
        style={{ background: '#F28B82' }}
      />

      {/* Subtle decorative geometric arc */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        className="pointer-events-none hidden lg:block absolute right-10 top-12 w-56 h-56 opacity-15 text-[#F5E9D8]"
        fill="none"
      >
        <circle cx="160" cy="160" r="140" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
        <circle cx="160" cy="160" r="95" stroke="#F06435" strokeWidth="1.5" />
      </svg>

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left Editorial Storytelling Column */}
          <div
            className={`lg:col-span-5 lg:sticky lg:top-28 landing-reveal ${
              visible ? 'is-visible' : ''
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F28B82] mb-4">
              WHY PROJECTS DRIFT
            </p>

            <h2 className="landing-heading text-[clamp(2.15rem,4vw,3.35rem)] font-bold tracking-[-0.025em] leading-[1.08] text-[#F5E9D8] text-balance">
              Incomplete client requests turn{' '}
              <span className="text-[#F06435]">kickoff assumptions</span> into{' '}
              <span className="text-[#F28B82]">costly rework.</span>
            </h2>

            <p className="landing-body mt-6 text-base sm:text-[17px] leading-[1.68] text-[#F5E9D8]/85 max-w-lg">
              Most software delays do not start in code—they start in the first email,
              proposal, or discovery note where critical decisions were never named.
              BriefReady audits raw client requests before estimation or development starts.
            </p>

            {/* Editorial geometric studio divider */}
            <div className="mt-9 flex items-center gap-3">
              <span className="h-1.5 w-16 rounded-full bg-[#F06435]" />
              <span className="h-1.5 w-8 rounded-full bg-[#F28B82]" />
              <span className="h-1.5 w-3 rounded-full bg-[#F5E9D8]/45" />
            </div>

            <div className="mt-6 pt-5 border-t border-[#F5E9D8]/15 flex items-center gap-3 text-xs uppercase tracking-[0.16em] text-[#F5E9D8]/70">
              <span>Audit Before Estimation</span>
              <span aria-hidden="true" className="text-[#F06435]">
                /
              </span>
              <span>Evidence Over Guesswork</span>
            </div>
          </div>

          {/* Right Column: Three Visually Distinct Editorial Cards */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Card 01: Warm Cream Card with Burnt Orange Strip */}
            <article
              style={{ transitionDelay: '100ms' }}
              className={`landing-reveal ${
                visible ? 'is-visible' : ''
              } relative overflow-hidden bg-[#F5E9D8] text-[#45213F] rounded-tl-3xl rounded-br-3xl rounded-tr-xl rounded-bl-xl shadow-[0_20px_48px_-20px_rgba(12,4,10,0.55)] transition-transform duration-300 hover:-translate-y-1`}
            >
              <div className="h-2 w-full bg-[#F06435]" />
              <div className="p-6 sm:p-8 relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute right-5 top-3 text-7xl sm:text-8xl font-extrabold tracking-tighter text-[#F06435]/18 leading-none"
                >
                  01
                </span>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#45213F] text-[#F5E9D8] flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono font-semibold tracking-wider text-[#F06435]">
                    STAGE 01 · INTAKE GAP
                  </span>
                </div>

                <h3 className="landing-heading text-xl sm:text-2xl font-bold tracking-tight text-[#45213F] pr-14">
                  {FAILURE_MODES[0].title}
                </h3>

                <p className="landing-body mt-3 text-sm sm:text-[15px] leading-relaxed text-[#45213F]/82 max-w-xl">
                  {FAILURE_MODES[0].summary}
                </p>

                <div className="mt-5 pt-4 border-t border-[#45213F]/15 flex items-baseline gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F06435] shrink-0">
                    Result
                  </span>
                  <span className="landing-body text-xs sm:text-sm font-medium text-[#45213F]">
                    {FAILURE_MODES[0].consequence}
                  </span>
                </div>
              </div>
            </article>

            {/* Card 02: Coral Pink Card with Deep Plum Contrast Inset */}
            <article
              style={{ transitionDelay: '200ms' }}
              className={`landing-reveal ${
                visible ? 'is-visible' : ''
              } relative overflow-hidden bg-[#F28B82] text-[#45213F] rounded-2xl p-6 sm:p-8 shadow-[0_20px_48px_-20px_rgba(12,4,10,0.5)] lg:ml-6 transition-transform duration-300 hover:-translate-y-1`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute right-5 top-4 text-7xl sm:text-8xl font-extrabold tracking-tighter text-[#45213F]/14 leading-none"
              >
                02
              </span>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#F5E9D8] text-[#45213F] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-semibold tracking-wider text-[#45213F]/85">
                  STAGE 02 · HIDDEN DECISIONS
                </span>
              </div>

              <h3 className="landing-heading text-xl sm:text-2xl font-bold tracking-tight text-[#45213F] pr-14">
                {FAILURE_MODES[1].title}
              </h3>

              <p className="landing-body mt-3 text-sm sm:text-[15px] leading-relaxed text-[#45213F]/90 max-w-xl">
                {FAILURE_MODES[1].summary}
              </p>

              <div className="mt-5 rounded-xl bg-[#45213F] text-[#F5E9D8] px-4 py-3.5 flex items-baseline gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F06435] shrink-0">
                  Result
                </span>
                <span className="landing-body text-xs sm:text-sm font-medium">
                  {FAILURE_MODES[1].consequence}
                </span>
              </div>
            </article>

            {/* Card 03: Deep Plum-Charcoal Card with Burnt Orange Accent Frame */}
            <article
              style={{ transitionDelay: '300ms' }}
              className={`landing-reveal ${
                visible ? 'is-visible' : ''
              } relative overflow-hidden bg-[#2E132A] text-[#F5E9D8] border border-[#F06435]/45 rounded-tr-3xl rounded-bl-3xl rounded-tl-xl rounded-br-xl p-6 sm:p-8 shadow-[0_20px_48px_-20px_rgba(12,4,10,0.6)] transition-transform duration-300 hover:-translate-y-1`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute right-5 top-4 text-7xl sm:text-8xl font-extrabold tracking-tighter text-[#F06435]/20 leading-none"
              >
                03
              </span>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#F06435] text-white flex items-center justify-center shrink-0">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-semibold tracking-wider text-[#F28B82]">
                  STAGE 03 · DELIVERY COST
                </span>
              </div>

              <h3 className="landing-heading text-xl sm:text-2xl font-bold tracking-tight text-[#F5E9D8] pr-14">
                {FAILURE_MODES[2].title}
              </h3>

              <p className="landing-body mt-3 text-sm sm:text-[15px] leading-relaxed text-[#F5E9D8]/85 max-w-xl">
                {FAILURE_MODES[2].summary}
              </p>

              <div className="mt-5 pt-4 border-t border-[#F28B82]/25 flex items-baseline gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F28B82] shrink-0">
                  Result
                </span>
                <span className="landing-body text-xs sm:text-sm font-medium text-[#F5E9D8]">
                  {FAILURE_MODES[2].consequence}
                </span>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* Smooth angled/gradient blend toward Emerald section below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(69, 33, 63, 0) 0%, rgba(22, 139, 112, 0.28) 100%)',
        }}
      />
    </section>
  );
};
