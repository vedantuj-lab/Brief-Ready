import React from 'react';
import { Briefcase, FileCheck2, GitBranch } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export const TargetUsersSection: React.FC = () => {
  const { ref, visible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className="relative overflow-hidden bg-[#F1E4D1] text-[#722F45] pt-24 pb-16 lg:pt-28 lg:pb-20"
    >
      {/* Subtle Dusty Pink & Muted Teal decorative organic accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full opacity-35 blur-3xl"
        style={{ background: '#E6A6A6' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-20 w-80 h-80 rounded-full opacity-20 blur-3xl"
        style={{ background: '#4F9991' }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div
          className={`max-w-3xl mb-12 lg:mb-14 landing-reveal ${
            visible ? 'is-visible' : ''
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#722F45] mb-3.5">
            WHO BRIEFREADY IS BUILT FOR
          </p>
          <h2 className="landing-heading text-[clamp(2.1rem,4vw,3.3rem)] font-bold tracking-[-0.025em] leading-[1.08] text-[#722F45] text-balance">
            Designed for teams accountable for{' '}
            <span className="text-[#2D6E67]">scope and delivery.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {/* 01 — Freelancers (Deep Burgundy Surface) */}
          <article
            style={{ transitionDelay: '80ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } rounded-3xl bg-[#722F45] text-[#F1E4D1] p-6 sm:p-8 shadow-[0_22px_50px_-24px_rgba(114,47,69,0.55)] transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="text-xs font-mono font-bold tracking-widest text-[#E6A6A6]">
                  01 · FREELANCERS
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#E6A6A6] text-[#722F45] flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
              </div>

              <h3 className="landing-heading text-2xl font-bold tracking-tight text-[#F1E4D1]">
                Freelancers
              </h3>

              <p className="mt-2.5 text-sm font-semibold text-[#E6A6A6] leading-snug">
                Protect fixed-price proposals from unspoken expectations.
              </p>

              <p className="landing-body mt-3.5 text-sm leading-relaxed text-[#F1E4D1]/88">
                Independent designers and developers rarely have a dedicated project
                manager. BriefReady helps turn casual client messages into clear scope
                boundaries and targeted discovery questions before you send a quote.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E6A6A6]/25 text-xs font-medium text-[#E6A6A6] leading-relaxed">
              Takeaway: Clarify deliverables, revision limits, and assets not provided, prior
              to contract sign-off.
            </div>
          </article>

          {/* 02 — Development Teams (Muted Teal Surface) */}
          <article
            style={{ transitionDelay: '160ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } rounded-3xl bg-[#4F9991] text-[#0F2725] p-6 sm:p-8 shadow-[0_22px_50px_-24px_rgba(45,110,103,0.45)] transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="text-xs font-mono font-bold tracking-widest text-[#F1E4D1]">
                  02 · ENGINEERING
                </span>
                <div className="w-10 h-10 rounded-full bg-[#F1E4D1] text-[#174641] flex items-center justify-center shrink-0">
                  <GitBranch className="w-5 h-5" />
                </div>
              </div>

              <h3 className="landing-heading text-2xl font-bold tracking-tight text-white">
                Development Teams
              </h3>

              <p className="mt-2.5 text-sm font-semibold text-[#F1E4D1] leading-snug">
                Eliminate mid-sprint blockers caused by technical decisions not provided.
              </p>

              <p className="landing-body mt-3.5 text-sm leading-relaxed text-[#0C2422] font-medium">
                Engineering teams lose velocity when tickets begin with vague stakeholder
                requests. Surface API details not provided, authentication rules, and edge
                cases while requirements are still in planning.
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-[#F1E4D1] text-[#143B37] px-4 py-3 text-xs font-semibold leading-relaxed">
              Takeaway: Hand off verified specifications with explicit open-decision
              owners.
            </div>
          </article>

          {/* 03 — Digital Agencies (Dusty Pink Surface with Burgundy Ink) */}
          <article
            style={{ transitionDelay: '240ms' }}
            className={`landing-reveal ${
              visible ? 'is-visible' : ''
            } rounded-3xl bg-[#E6A6A6] text-[#4C1C2C] p-6 sm:p-8 shadow-[0_22px_50px_-24px_rgba(114,47,69,0.35)] transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="text-xs font-mono font-bold tracking-widest text-[#722F45]">
                  03 · AGENCIES
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#722F45] text-[#F1E4D1] flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
              </div>

              <h3 className="landing-heading text-2xl font-bold tracking-tight text-[#4C1C2C]">
                Digital Agencies
              </h3>

              <p className="mt-2.5 text-sm font-semibold text-[#722F45] leading-snug">
                Standardise client intake across account managers and delivery leads.
              </p>

              <p className="landing-body mt-3.5 text-sm leading-relaxed text-[#4C1C2C]/90">
                Align sales handoffs with production reality. Every client brief enters
                delivery with consistent classification, evidence quotes from discovery
                calls, and a documented trail of unresolved questions.
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-[#722F45] text-[#F1E4D1] px-4 py-3 text-xs font-medium leading-relaxed">
              Takeaway: Prevent scope disagreements between client services and
              engineering.
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
