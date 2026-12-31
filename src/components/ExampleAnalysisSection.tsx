import React from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, AlertCircle } from 'lucide-react';
import { REFERENCE_EXAMPLES } from '../data/examples';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface ExampleAnalysisSectionProps {
  onOpenExampleInWorkspace: (exampleId: string) => void;
}

export const ExampleAnalysisSection: React.FC<ExampleAnalysisSectionProps> = ({
  onOpenExampleInWorkspace,
}) => {
  const example = REFERENCE_EXAMPLES[0];
  const { ref, visible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      id="example"
      className="relative py-20 lg:py-24 bg-[#FAF7F2] text-[#18211F] border-b border-[#18211F]/10"
    >
      {/* Smooth top blend from Charcoal Features section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14"
        style={{
          background:
            'linear-gradient(180deg, rgba(32, 35, 43, 0.08) 0%, rgba(250, 247, 242, 0) 100%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div
          className={`max-w-2xl mb-12 landing-reveal ${visible ? 'is-visible' : ''}`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2F7864] mb-3">
            EXAMPLE ANALYSIS · REFERENCE BREAKDOWN
          </p>
          <h2 className="landing-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#18211F] leading-tight text-balance">
            What a five-word client request actually leaves undecided.
          </h2>
          <p className="landing-body mt-4 text-base text-[#18211F]/75 leading-relaxed">
            Illustrative reference example showing how BriefReady separates confirmed
            intent, subjective descriptors, and missing constraints.
          </p>
        </div>

        <div
          style={{ transitionDelay: '100ms' }}
          className={`landing-reveal ${
            visible ? 'is-visible' : ''
          } bg-white rounded-2xl border border-[#18211F]/12 shadow-[0_2px_6px_rgba(24,33,31,0.03),0_18px_40px_-18px_rgba(24,33,31,0.1)] overflow-hidden`}
        >
          {/* Request Header */}
          <div className="px-6 py-5 sm:px-8 border-b border-[#18211F]/10 bg-[#F4F2EA] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#18211F]/60 mb-1.5">
                Reference Example Request · {example.audience}
              </div>
              <p className="landing-heading text-xl sm:text-2xl font-bold text-[#18211F] tracking-tight">
                “{example.rawRequest}”
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenExampleInWorkspace(example.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
            >
              <span>Inspect Reference Walkthrough</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Three Primary Classifications */}
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#18211F]/10">
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2F7864] mb-3">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>CONFIRMED</span>
              </div>
              <div className="landing-heading text-xl font-bold text-[#18211F]">Website</div>
              <p className="landing-body mt-2.5 text-sm leading-relaxed text-[#18211F]/75">
                The deliverable format is unambiguous: a web-based site rather than a
                native mobile application or internal desktop tool.
              </p>
              <div className="mt-4 pt-4 border-t border-[#18211F]/8 text-xs font-mono text-[#18211F]/55">
                Evidence: “Build a ... website”
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D64F22] mb-3">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>UNCLEAR</span>
              </div>
              <div className="landing-heading text-xl font-bold text-[#18211F]">Modern</div>
              <p className="landing-body mt-2.5 text-sm leading-relaxed text-[#18211F]/75">
                Subjective aesthetic term without design references, layout scope, or
                functional expectations (animations, CMS, dark mode, or mobile layout).
              </p>
              <div className="mt-4 pt-4 border-t border-[#18211F]/8 text-xs font-mono text-[#18211F]/55">
                Evidence: “modern” · Also flagged: “quickly”
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#18211F]/80 mb-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>MISSING</span>
              </div>
              <div className="landing-heading text-xl font-bold text-[#18211F]">Deadline</div>
              <p className="landing-body mt-2.5 text-sm leading-relaxed text-[#18211F]/75">
                No target launch date, milestone review window, page list, content
                owner, or budget boundary is provided to estimate delivery safely.
              </p>
              <div className="mt-4 pt-4 border-t border-[#18211F]/8 text-xs font-mono text-[#18211F]/55">
                Absent from original request
              </div>
            </div>
          </div>

          {/* Clarification Questions Preview Row */}
          <div className="px-6 py-5 sm:px-8 border-t border-[#18211F]/10 bg-[#F4F2EA]">
            <div className="text-xs font-semibold text-[#18211F]/65 mb-3">
              Example Clarification Questions Generated Before Quoting
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
              {example.questions.map((q, idx) => (
                <div key={q.id} className="flex items-baseline gap-3 text-sm text-[#18211F]/85">
                  <span className="text-xs font-mono text-[#F06435] tabular-nums shrink-0">
                    Q{idx + 1}.
                  </span>
                  <span className="landing-body">{q.question}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
