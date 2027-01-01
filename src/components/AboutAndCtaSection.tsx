import React from 'react';
import { ArrowRight, Compass, Users } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface AboutAndCtaSectionProps {
  onOpenWorkspace: () => void;
  onSeeExample: () => void;
}

export const AboutAndCtaSection: React.FC<AboutAndCtaSectionProps> = ({
  onOpenWorkspace,
  onSeeExample,
}) => {
  const aboutReveal = useScrollReveal<HTMLElement>();
  const ctaReveal = useScrollReveal<HTMLElement>();

  return (
    <>
      {/* SECTION 4 (Continued): About BriefReady & Tech Dynamites Team Identity */}
      <section
        ref={aboutReveal.ref}
        id="about"
        className="relative overflow-hidden bg-[#F1E4D1] text-[#722F45] pt-10 pb-24 lg:pt-14 lg:pb-28"
      >
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="border-t border-[#722F45]/18 pt-14 lg:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left: Product Story */}
            <div
              className={`lg:col-span-6 landing-reveal ${
                aboutReveal.visible ? 'is-visible' : ''
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2D6E67] mb-3.5">
                ABOUT BRIEFREADY
              </p>
              <h2 className="landing-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#722F45] leading-tight text-balance">
                From Ambiguous Client Requests to Verified Project Requirements.
              </h2>
              <p className="landing-body mt-5 text-base leading-[1.7] text-[#4C1C2C]/85">
                BriefReady is built as a dedicated requirement intelligence layer between
                raw client intake and engineering execution. Instead of jumping straight
                from vague messages into estimates or design mockups, teams get a
                structured space to verify facts, surface decisions not provided, and agree on
                scope upfront.
              </p>
            </div>

            {/* Right: Tech Dynamites Team Identity Card */}
            <div
              style={{ transitionDelay: '120ms' }}
              className={`lg:col-span-6 landing-reveal ${
                aboutReveal.visible ? 'is-visible' : ''
              }`}
            >
              <div className="rounded-3xl overflow-hidden bg-white border border-[#722F45]/18 shadow-[0_24px_56px_-26px_rgba(114,47,69,0.35)]">
                {/* Burgundy Header Band */}
                <div className="bg-[#722F45] text-[#F1E4D1] px-6 py-5 sm:px-8 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#E6A6A6]">
                      Created By
                    </div>
                    <h3 className="landing-heading mt-1 text-2xl font-bold tracking-tight text-[#F1E4D1]">
                      Tech Dynamites
                    </h3>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-[#E6A6A6] text-[#722F45] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                {/* Body */}
                <div className="p-6 sm:p-8 bg-[#FAF5EE] space-y-6">
                  <p className="landing-body text-sm text-[#4C1C2C]/85 leading-relaxed">
                    Built to give freelancers, product teams, and agencies a disciplined
                    starting point for every client engagement.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#722F45] text-[#F1E4D1] p-4">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#E6A6A6]">
                        Team Leader
                      </div>
                      <div className="landing-heading mt-1 text-lg font-bold">
                        Vedant Dalvi
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#4F9991] text-white p-4">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#F1E4D1]">
                        Team Member
                      </div>
                      <div className="landing-heading mt-1 text-lg font-bold">
                        Prince Gupta
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom gradient blend into Deep Forest Green Final CTA */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background:
              'linear-gradient(180deg, rgba(241, 228, 209, 0) 0%, rgba(18, 61, 53, 0.24) 100%)',
          }}
        />
      </section>

      {/* SECTION 5: Final CTA — Cinematic / Bold / High-Contrast */}
      <section
        ref={ctaReveal.ref}
        className="relative overflow-hidden bg-[#123D35] text-[#F8F0DF] py-24 sm:py-28 lg:py-36"
      >
        {/* Top gradient bridge from Warm Beige */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20"
          style={{
            background:
              'linear-gradient(180deg, rgba(241, 228, 209, 0.14) 0%, rgba(18, 61, 53, 0) 100%)',
          }}
        />

        {/* Subtle gradient lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 w-[440px] h-[440px] rounded-full opacity-25 blur-3xl"
          style={{ background: '#F3C969' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-24 w-[480px] h-[480px] rounded-full opacity-25 blur-3xl"
          style={{ background: '#F07860' }}
        />

        {/* Oversized Abstract Geometric Shapes */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[380px] sm:w-[520px] h-[380px] sm:h-[520px] opacity-25 briefready-drift-slow"
          fill="none"
        >
          <circle cx="300" cy="300" r="240" stroke="#F3C969" strokeWidth="1.5" />
          <circle cx="300" cy="300" r="175" stroke="#F07860" strokeWidth="2" strokeDasharray="10 10" />
          <path d="M120 300H480M300 120V480" stroke="#F8F0DF" strokeOpacity="0.25" strokeWidth="1" />
        </svg>

        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Main Campaign Typography & CTAs */}
            <div
              className={`lg:col-span-8 landing-reveal ${
                ctaReveal.visible ? 'is-visible' : ''
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F3C969] mb-4">
                START WITH CLARITY
              </p>

              <h2 className="landing-heading text-[clamp(2.4rem,5vw,4.35rem)] font-bold tracking-[-0.03em] leading-[1.04] text-[#F8F0DF] text-balance">
                Start with <span className="text-[#F3C969]">clarity.</span> Build with{' '}
                <span className="text-[#F07860]">confidence.</span>
              </h2>

              <p className="landing-body mt-6 text-base sm:text-lg text-[#F8F0DF]/88 max-w-2xl leading-relaxed">
                Turn your next client request into a structured, evidence-backed project
                brief before development begins.
              </p>

              <div className="mt-9 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="group inline-flex items-center justify-between sm:justify-start gap-3.5 pl-6 pr-2.5 py-3 text-sm font-bold text-[#123D35] bg-[#F3C969] hover:bg-[#F7D787] rounded-full transition-all duration-200 shadow-[0_14px_34px_rgba(0,0,0,0.28)] hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F0DF]"
                >
                  <span>Analyse a Project Request</span>
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full bg-[#F07860] text-[#F8F0DF] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onSeeExample}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#F8F0DF] bg-[#184E44]/85 hover:bg-[#F07860] border border-[#F8F0DF]/30 hover:border-[#F07860] rounded-full transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C969]"
                >
                  <Compass className="w-4 h-4" />
                  <span>Explore BriefReady</span>
                </button>
              </div>
            </div>

            {/* Layered Coral Accent Card */}
            <div
              style={{ transitionDelay: '140ms' }}
              className={`lg:col-span-4 landing-reveal ${
                ctaReveal.visible ? 'is-visible' : ''
              }`}
            >
              <div className="rounded-3xl bg-[#F07860] text-[#123D35] p-6 sm:p-7 shadow-[0_24px_54px_-22px_rgba(0,0,0,0.5)]">
                <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#123D35] mb-3">
                  PRE-DEVELOPMENT AUDIT
                </div>

                <h3 className="landing-heading text-xl font-bold text-[#123D35] leading-snug">
                  Every brief stays anchored to the client’s exact words.
                </h3>

                <ul className="landing-body mt-4 space-y-2.5 text-sm font-medium text-[#123D35]/90">
                  <li className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#F3C969] mt-2 shrink-0" />
                    <span>Evidence-linked Specified &amp; Needs Clarification findings</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#123D35] mt-2 shrink-0" />
                    <span>Unspecified technical decisions flagged upfront</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#F8F0DF] mt-2 shrink-0" />
                    <span>Editable brief with &ldquo;To be specified&rdquo; guardrails</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
