import React from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, AlertCircle } from 'lucide-react';

interface SupportViewProps {
  onStartNewAnalysis: () => void;
}

export const SupportView: React.FC<SupportViewProps> = ({
  onStartNewAnalysis,
}) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="pb-6 border-b border-[#18211F]/10">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-sm text-[#18211F]/70">
          How BriefReady structures client intake and resolves requirement ambiguity.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#18211F]/10 p-6 sm:p-7 space-y-5">
        <h2 className="text-base font-bold text-[#18211F]">
          Requirement Classification Guide
        </h2>

        <div className="divide-y divide-[#18211F]/10">
          <div className="py-4 first:pt-0">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2F7864]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Confirmed Requirements</span>
            </div>
            <p className="mt-1.5 text-sm text-[#18211F]/75 pl-6 leading-relaxed">
              Concrete deliverables or behaviors explicitly requested by the client
              (for example, &ldquo;Website&rdquo; or &ldquo;Monthly report download&rdquo;).
            </p>
          </div>

          <div className="py-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#D64F22]">
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>Unclear Requirements</span>
            </div>
            <p className="mt-1.5 text-sm text-[#18211F]/75 pl-6 leading-relaxed">
              Subjective adjectives or ambiguous terms (such as &ldquo;Modern&rdquo;,
              &ldquo;Quickly&rdquo;, or &ldquo;Seamless integration&rdquo;) that need
              concrete examples or technical boundaries before estimation.
            </p>
          </div>

          <div className="py-4 last:pb-0">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18211F]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Missing Decisions</span>
            </div>
            <p className="mt-1.5 text-sm text-[#18211F]/75 pl-6 leading-relaxed">
              Essential constraints absent from the request—such as target deadline,
              content ownership, user roles, or third-party API providers.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#18211F]/10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#18211F]/55">
            Product Team
          </div>
          <h2 className="text-base font-bold text-[#18211F] mt-0.5">
            Tech Dynamites
          </h2>
          <p className="text-sm text-[#18211F]/70 mt-1">
            Team Leader: Vedant Dalvi · Team Member: Prince Gupta
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          <span>Start New Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
