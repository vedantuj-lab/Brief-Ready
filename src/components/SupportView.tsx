import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  Users,
  LifeBuoy,
} from 'lucide-react';

interface SupportViewProps {
  onStartNewAnalysis: () => void;
}

export const SupportView: React.FC<SupportViewProps> = ({
  onStartNewAnalysis,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header — deep teal & mustard */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: '#176B65' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 w-56 h-56 rounded-full opacity-30 blur-3xl"
          style={{ background: '#E5B94F' }}
        />
        <div className="relative">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
            style={{
              background: 'rgba(23,107,101,0.1)',
              color: '#176B65',
              border: '1px solid rgba(23,107,101,0.3)',
            }}
          >
            <LifeBuoy className="w-3 h-3" />
            Knowledge Centre
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Help &amp; Support
          </h1>
          <p className="mt-1.5 text-sm text-[#18211F]/70">
            Learn how BriefReady structures client intake and resolves requirement
            ambiguity.
          </p>
        </div>
      </div>

      {/* Classification Guide — three distinct cards */}
      <section aria-label="Requirement classification guide">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#18211F]/60 mb-4">
          Requirement Classification Guide
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Specified — teal & mint */}
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(150deg,#176B65_0%,#1E8578_100%)] border border-[#D8EFE5]/60 p-6 text-white shadow-[0_16px_36px_-20px_rgba(23,107,101,0.6)]">
            <CheckCircle2 className="w-7 h-7 text-[#D8EFE5] mb-3" />
            <div className="text-sm font-bold uppercase tracking-[0.12em]">
              Specified Requirements
            </div>
            <p className="mt-2 text-xs text-[#F8F5ED]/85 leading-relaxed">
              Concrete deliverables or behaviours explicitly requested by the
              client — for example, &ldquo;Website&rdquo; or &ldquo;Monthly report
              download&rdquo;.
            </p>
          </div>

          {/* Needs Clarification — mustard & plum */}
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(150deg,#65456D_0%,#8A5A8F_55%,#E5B94F_140%)] border border-[#E5B94F]/40 p-6 text-white shadow-[0_16px_36px_-20px_rgba(101,69,109,0.55)]">
            <HelpCircle className="w-7 h-7 text-[#F4EBDD] mb-3" />
            <div className="text-sm font-bold uppercase tracking-[0.12em]">
              Needs Clarification
            </div>
            <p className="mt-2 text-xs text-white/85 leading-relaxed">
              Subjective adjectives or ambiguous terms — such as
              &ldquo;Modern&rdquo;, &ldquo;Quickly&rdquo;, or &ldquo;Seamless
              integration&rdquo; — that need concrete examples or technical
              boundaries before estimation.
            </p>
          </div>

          {/* Not Provided — coral & dark plum */}
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(150deg,#45213F_0%,#6B2A4A_55%,#F07870_150%)] border border-[#F07870]/40 p-6 text-white shadow-[0_16px_36px_-20px_rgba(69,33,63,0.6)]">
            <AlertCircle className="w-7 h-7 text-[#F5E9D8] mb-3" />
            <div className="text-sm font-bold uppercase tracking-[0.12em]">
              Not Provided
            </div>
            <p className="mt-2 text-xs text-[#F5E9D8]/85 leading-relaxed">
              Essential constraints absent from the request — such as target
              deadline, content ownership, user roles, or third-party API
              providers.
            </p>
          </div>
        </div>
      </section>

      {/* Product Team + Quick Action */}
      <div
        className="rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border"
        style={{
          background:
            'linear-gradient(135deg, rgba(216,239,229,0.55) 0%, rgba(245,243,233,0.8) 100%)',
          borderColor: 'rgba(23,107,101,0.25)',
        }}
      >
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg"
            style={{
              background:
                'linear-gradient(135deg, #176B65 0%, #E5B94F 140%)',
            }}
          >
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B65]">
              Product Team
            </div>
            <h2 className="text-base font-bold text-[#18211F] mt-1">
              Tech Dynamites
            </h2>
            <p className="text-sm text-[#18211F]/70 mt-1">
              Team Leader: Vedant Dalvi · Team Member: Prince Gupta
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white rounded-xl transition-all cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0 self-start sm:self-center"
          style={{
            background:
              'linear-gradient(120deg, #176B65 0%, #1E8578 55%, #E5B94F 140%)',
          }}
        >
          <span>Start New Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
