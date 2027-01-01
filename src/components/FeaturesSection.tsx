import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileEdit,
  HelpCircle,
  History,
  Layers,
  Link2,
  MessageSquareQuote,
  SearchCode,
  Sparkles,
  AlertOctagon,
} from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export const FeaturesSection: React.FC = () => {
  const { ref, visible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      id="features"
      className="relative overflow-hidden bg-[#20232B] text-[#F8F8FA] py-24 lg:py-32"
    >
      {/* Top gradient bridge from Emerald section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(22, 139, 112, 0.25) 0%, rgba(32, 35, 43, 0) 100%)',
        }}
      />

      {/* Ambient futuristic violet + electric blue glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 w-[460px] h-[460px] rounded-full opacity-25 blur-3xl"
        style={{ background: '#522B8A' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -left-24 w-[420px] h-[420px] rounded-full opacity-20 blur-3xl"
        style={{ background: '#4965F5' }}
      />

      {/* Subtle geometric dot matrix */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(#FFB89A 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        {/* Section Heading */}
        <div
          className={`max-w-3xl mb-12 lg:mb-16 landing-reveal ${
            visible ? 'is-visible' : ''
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#FFB89A] mb-3.5">
            CORE CAPABILITIES
          </p>
          <h2 className="landing-heading text-[clamp(2.15rem,4vw,3.4rem)] font-bold tracking-[-0.025em] leading-[1.08] text-white text-balance">
            Built to surface ambiguity before{' '}
            <span className="text-[#FFB89A]">a single sprint begins.</span>
          </h2>
          <p className="landing-body mt-4 text-base sm:text-[17px] text-[#E4E7F2]/80 leading-relaxed max-w-2xl">
            Every stage of BriefReady focuses on turning unstructured prose into
            traceable, verifiable project decisions.
          </p>
        </div>

        {/* Asymmetrical 12-Column Grid of 8 Capabilities */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-6">
          {/* 01 — LARGE Card: AI Requirement Extraction (Electric Blue) */}
          <article
            style={{ transitionDelay: '60ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-2 lg:col-span-7 rounded-3xl p-6 sm:p-8 text-white shadow-[0_24px_54px_-24px_rgba(73,101,245,0.55)] transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
            aria-label="01 AI Requirement Extraction"
          >
            <div
              className="absolute inset-0 rounded-3xl -z-10"
              style={{
                background:
                  'linear-gradient(135deg, #4965F5 0%, #374CD6 55%, #522B8A 100%)',
              }}
            />
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="text-xs font-mono font-bold tracking-widest text-[#FFB89A]">
                  01 · EXTRACTION PIPELINE
                </span>
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#FFB89A]" />
                </div>
              </div>

              <h3 className="landing-heading text-2xl sm:text-[26px] font-bold tracking-tight">
                AI Requirement Extraction
              </h3>
              <p className="landing-body mt-2.5 text-sm sm:text-[15px] leading-relaxed text-white/88 max-w-xl">
                Transform dense client emails, call summaries, and intake paragraphs into
                discrete, inspectable requirement statements.
              </p>
            </div>

            {/* Visual Transformation Widget */}
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-11 gap-3 items-center rounded-2xl bg-[#161B2E]/75 border border-white/15 p-4 sm:p-5">
              <div className="sm:col-span-5 rounded-xl bg-[#20232B]/90 p-3.5 border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#FFB89A] mb-1.5">
                  Raw Client Text
                </div>
                <p className="text-xs leading-relaxed text-white/85">
                  &ldquo;Build a modern portal for order tracking and invoice exports ASAP.&rdquo;
                </p>
              </div>

              <div className="sm:col-span-1 flex justify-center">
                <div className="w-8 h-8 rounded-full bg-[#FFB89A] text-[#20232B] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4 rotate-90 sm:rotate-0" />
                </div>
              </div>

              <div className="sm:col-span-5 space-y-2">
                <div className="rounded-lg bg-white/12 px-3 py-2 text-xs font-medium text-white flex items-center justify-between gap-2">
                  <span>01. Customer Order Tracking</span>
                  <span className="text-[#FFB89A] font-mono text-[10px]">UNIT</span>
                </div>
                <div className="rounded-lg bg-white/12 px-3 py-2 text-xs font-medium text-white flex items-center justify-between gap-2">
                  <span>02. Invoice Export Workflow</span>
                  <span className="text-[#FFB89A] font-mono text-[10px]">UNIT</span>
                </div>
              </div>
            </div>
          </article>

          {/* 02 — MEDIUM Card: Specified / Needs Clarification / Not Provided Classification (Deep Violet) */}
          <article
            style={{ transitionDelay: '120ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-1 lg:col-span-5 rounded-3xl bg-[#522B8A] border border-white/12 p-6 sm:p-8 text-white shadow-[0_24px_54px_-24px_rgba(82,43,138,0.65)] transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="text-xs font-mono font-bold tracking-widest text-[#FFB89A]">
                  02 · READINESS TRIAGE
                </span>
                <div className="w-9 h-9 rounded-xl bg-white/12 flex items-center justify-center">
                  <Layers className="w-4 h-4 text-[#FFB89A]" />
                </div>
              </div>

              <h3 className="landing-heading text-xl sm:text-2xl font-bold tracking-tight">
                Specified / Needs Clarification / Not Provided Classification
              </h3>
              <p className="landing-body mt-2.5 text-sm leading-relaxed text-white/85">
                Separate explicit facts from subjective wording and silent decisions
                before estimation begins.
              </p>
            </div>

            {/* Three Status Indicators: Green / Orange / Coral-Red */}
            <div className="mt-6 space-y-2.5">
              <div className="rounded-xl bg-[#20232B]/70 border border-emerald-400/35 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-bold tracking-wide text-emerald-300">
                    SPECIFIED
                  </span>
                </div>
                <span className="text-xs text-white/80">Explicit &amp; unambiguous</span>
              </div>

              <div className="rounded-xl bg-[#20232B]/70 border border-orange-400/40 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="text-xs font-bold tracking-wide text-orange-300">
                    NEEDS CLARIFICATION
                  </span>
                </div>
                <span className="text-xs text-white/80">Vague or subjective term</span>
              </div>

              <div className="rounded-xl bg-[#20232B]/70 border border-rose-400/40 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-xs font-bold tracking-wide text-rose-300">
                    NOT PROVIDED
                  </span>
                </div>
                <span className="text-xs text-white/80">Decision absent from request</span>
              </div>
            </div>
          </article>

          {/* 03 — MEDIUM Card: Evidence-Linked Findings (Charcoal + Electric Blue) */}
          <article
            style={{ transitionDelay: '160ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-1 lg:col-span-6 rounded-2xl bg-[#282C38] border border-[#4965F5]/45 p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-mono font-bold tracking-widest text-[#8DA2FF]">
                  03 · SOURCE VERIFICATION
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#4965F5]/20 flex items-center justify-center">
                  <Link2 className="w-4 h-4 text-[#8DA2FF]" />
                </div>
              </div>

              <h3 className="landing-heading text-xl font-bold text-white tracking-tight">
                Evidence-Linked Findings
              </h3>
              <p className="landing-body mt-2 text-sm leading-relaxed text-[#E4E7F2]/80">
                Every Specified and Needs Clarification item keeps its exact verbatim phrase from the
                original client message—unverified assumptions are flagged for review.
              </p>
            </div>

            <div className="mt-5 rounded-xl bg-[#1A1D25] border border-white/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs font-mono text-[#FFB89A]">
                &ldquo;...where buyers can <span className="underline decoration-[#4965F5] decoration-2 underline-offset-4 text-white">update billing details</span>.&rdquo;
              </div>
              <ArrowRight className="w-4 h-4 text-[#4965F5] shrink-0 hidden sm:block" />
              <div className="text-xs font-semibold text-emerald-300 shrink-0">
                Linked: Billing Profile
              </div>
            </div>
          </article>

          {/* 04 — Soft Peach Card: Ambiguity Detection */}
          <article
            style={{ transitionDelay: '200ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-2 lg:col-span-6 rounded-2xl bg-[#FFB89A] text-[#20232B] p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-mono font-bold tracking-widest text-[#522B8A]">
                  04 · SUBJECTIVE WORDING
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#20232B] text-[#FFB89A] flex items-center justify-center">
                  <SearchCode className="w-4 h-4" />
                </div>
              </div>

              <h3 className="landing-heading text-xl font-bold tracking-tight">
                Ambiguity Detection
              </h3>
              <p className="landing-body mt-2 text-sm leading-relaxed text-[#20232B]/85">
                Spot subjective phrases like &ldquo;modern&rdquo;, &ldquo;fast&rdquo;, or
                &ldquo;ASAP&rdquo; that create mismatched expectations if left undefined.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#20232B] text-white px-3.5 py-2.5 text-xs">
                <span className="font-mono text-[#FFB89A]">&ldquo;fast&rdquo;</span>
                <span className="block text-white/75 mt-0.5">
                  Unspecified latency / load target
                </span>
              </div>
              <div className="rounded-xl bg-[#522B8A] text-white px-3.5 py-2.5 text-xs">
                <span className="font-mono text-[#FFB89A]">&ldquo;modern&rdquo;</span>
                <span className="block text-white/80 mt-0.5">
                  Needs design reference links
                </span>
              </div>
            </div>
          </article>

          {/* 05 — Context-Aware Gap Analysis (Deep Violet) */}
          <article
            style={{ transitionDelay: '240ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-1 lg:col-span-4 rounded-2xl bg-[#3D2168] border border-[#B9A7F5]/25 p-6 transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <span className="text-xs font-mono font-bold tracking-widest text-[#FFB89A] block mb-3">
                05 · GAP INTELLIGENCE
              </span>
              <h3 className="landing-heading text-lg font-bold text-white">
                Context-Aware Gap Analysis
              </h3>
              <p className="landing-body mt-2 text-sm leading-relaxed text-white/82">
                Checks for decisions not provided, tailored to each category—from e-commerce gateways
                to automation retry logic.
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-white/15 space-y-1.5 text-xs font-mono text-[#E4E7F2]">
              <div className="text-[#FFB89A]">Category: E-commerce Website</div>
              <div>• Payment gateway provider missing</div>
              <div>• Shipping &amp; tax rules unstated</div>
            </div>
          </article>

          {/* 06 — Client Clarification Questions (Charcoal + Peach) */}
          <article
            style={{ transitionDelay: '280ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-1 lg:col-span-4 rounded-2xl bg-[#272B36] border border-[#FFB89A]/30 p-6 transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold tracking-widest text-[#FFB89A]">
                  06 · CLIENT QUESTIONS
                </span>
                <MessageSquareQuote className="w-4 h-4 text-[#FFB89A]" />
              </div>
              <h3 className="landing-heading text-lg font-bold text-white">
                Client Clarification Questions
              </h3>
              <p className="landing-body mt-2 text-sm leading-relaxed text-white/80">
                Prioritised Critical, Important, and Optional questions tied straight to
                real gaps—editable and one-click copyable.
              </p>
            </div>

            <div className="mt-5 space-y-2 text-xs">
              <div className="rounded-lg bg-[#20232B] px-3 py-2 border border-white/10">
                <span className="text-[#FFB89A] font-mono font-bold">CRITICAL · </span>
                <span className="text-white/90">Which payment gateway do you prefer?</span>
              </div>
              <div className="rounded-lg bg-[#20232B] px-3 py-2 border border-white/10">
                <span className="text-[#8DA2FF] font-mono font-bold">IMPORTANT · </span>
                <span className="text-white/90">How many products launch initially?</span>
              </div>
            </div>
          </article>

          {/* 07 — Editable Project Briefs (Electric Blue Dark Panel) */}
          <article
            style={{ transitionDelay: '320ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-2 lg:col-span-4 rounded-2xl bg-[#2B3EC2] border border-white/18 p-6 transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold tracking-widest text-[#FFB89A]">
                  07 · SIGN-OFF DOCUMENT
                </span>
                <FileEdit className="w-4 h-4 text-white" />
              </div>
              <h3 className="landing-heading text-lg font-bold text-white">
                Editable Project Briefs
              </h3>
              <p className="landing-body mt-2 text-sm leading-relaxed text-white/88">
                Ten structured sections generated strictly from verified scope—unstated
                constraints explicitly show &ldquo;To be specified&rdquo;.
              </p>
            </div>

            <div className="mt-5 rounded-xl bg-white text-[#20232B] p-3.5 text-xs space-y-1.5">
              <div className="font-bold text-[#2B3EC2]">Your Project Brief</div>
              <div className="flex justify-between text-[#20232B]/75 border-b border-[#20232B]/10 pb-1">
                <span>Specified Features</span>
                <span className="font-mono text-[#168B70]">Verified</span>
              </div>
              <div className="flex justify-between text-[#20232B]/75">
                <span>Project Constraints</span>
                <span className="font-mono text-[#522B8A]">To be specified</span>
              </div>
            </div>
          </article>

          {/* 08 — WIDE Card: Continuous Requirement Verification (Charcoal -> Deep Violet Timeline) */}
          <article
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } md:col-span-2 lg:col-span-12 rounded-3xl border border-white/15 p-6 sm:p-8 transition-transform duration-300 hover:-translate-y-0.5`}
            style={{
              background:
                'linear-gradient(115deg, #272B36 0%, #392363 58%, #20232B 100%)',
              transitionDelay: '360ms',
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-2.5 text-xs font-mono font-bold tracking-widest text-[#FFB89A] mb-3">
                  <History className="w-4 h-4" />
                  <span>08 · AUDITABLE HISTORY</span>
                </div>
                <h3 className="landing-heading text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Continuous Requirement Verification
                </h3>
                <p className="landing-body mt-2.5 text-sm leading-relaxed text-[#E4E7F2]/85">
                  Log client clarification replies without overwriting the original
                  request—every promotion or revert keeps a clear chronological audit trail.
                </p>
              </div>

              {/* Visual Verification Timeline */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                <div className="rounded-2xl bg-[#20232B]/90 border border-rose-400/35 p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-mono font-bold text-rose-300">
                    INITIAL · NOT PROVIDED
                  </span>
                  <div className="mt-2 text-sm font-bold text-white">
                    Payment Provider
                  </div>
                  <p className="mt-1 text-xs text-white/65">
                    Absent from initial request
                  </p>
                </div>

                <div className="rounded-2xl bg-[#4965F5]/22 border border-[#4965F5]/50 p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-mono font-bold text-[#FFB89A]">
                    CLIENT CLARIFICATION
                  </span>
                  <div className="mt-2 text-sm font-semibold text-white">
                    &ldquo;We want to use Razorpay.&rdquo;
                  </div>
                  <p className="mt-1 text-xs text-white/70">
                    Original text kept untouched
                  </p>
                </div>

                <div className="rounded-2xl bg-[#20232B]/90 border border-emerald-400/45 p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-mono font-bold text-emerald-300">
                    UPDATED · SPECIFIED
                  </span>
                  <div className="mt-2 text-sm font-bold text-white">
                    Payment Provider: Razorpay
                  </div>
                  <p className="mt-1 text-xs text-emerald-300/85">
                    Specified via clarification
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
