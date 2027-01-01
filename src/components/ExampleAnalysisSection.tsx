import React from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, AlertCircle } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

/** Illustrative intake example shown on the marketing page — not user data. */
const ILLUSTRATIVE_EXAMPLE = {
  audience: 'Freelancer / Studio Intake',
  rawRequest: 'Build a modern website quickly.',
  questions: [
    'What is your target launch date, and is it tied to a specific event or campaign?',
    'Can you share 2–3 websites whose visual style and structure match what you mean by "modern"?',
    'What primary action should visitors take on the website (e.g., book a call, purchase, request a quote)?',
    'Will your team provide final copy, brand guidelines, and imagery, or should content creation be scoped?',
  ],
};

interface ExampleAnalysisSectionProps {
  onStartAnalysis: () => void;
}

export const ExampleAnalysisSection: React.FC<ExampleAnalysisSectionProps> = ({
  onStartAnalysis,
}) => {
  const example = ILLUSTRATIVE_EXAMPLE;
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
            Example Analysis · Reference Breakdown
          </p>
          <h2 className="landing-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#18211F] leading-tight text-balance">
            What a five-word client request actually leaves undecided.
          </h2>
          <p className="landing-body mt-4 text-base text-[#18211F]/75 leading-relaxed">
            Illustrative reference example showing how BriefReady separates specified
            intent, subjective descriptors, and constraints not provided.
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
              onClick={onStartAnalysis}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
            >
              <span>Analyse Your Own Request</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Three Primary Classifications */}
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#18211F]/10">
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2F7864] mb-3">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>SPECIFIED</span>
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
                <span>NEEDS CLARIFICATION</span>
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
                <span>NOT PROVIDED</span>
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
                <div key={idx} className="flex items-baseline gap-3 text-sm text-[#18211F]/85">
                  <span className="text-xs font-mono text-[#F06435] tabular-nums shrink-0">
                    Q{idx + 1}.
                  </span>
                  <span className="landing-body">{q}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
