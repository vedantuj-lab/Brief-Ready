import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  FileText,
  Clock,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import type { SavedAnalysis } from '../types/brief';

interface DashboardViewProps {
  analyses: SavedAnalysis[];
  onStartNewAnalysis: () => void;
  onOpenAnalysis: (analysisId: string) => void;
  onOpenExampleWalkthrough: () => void;
  onViewAllProjects: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  analyses,
  onStartNewAnalysis,
  onOpenAnalysis,
  onOpenExampleWalkthrough,
  onViewAllProjects,
}) => {
  const totalAnalyses = analyses.length;

  const confirmedTotal = analyses.reduce(
    (sum, item) =>
      sum + item.requirements.filter((req) => req.category === 'confirmed').length,
    0
  );

  const unclearTotal = analyses.reduce(
    (sum, item) =>
      sum + item.requirements.filter((req) => req.category === 'unclear').length,
    0
  );

  const missingTotal = analyses.reduce(
    (sum, item) =>
      sum + item.requirements.filter((req) => req.category === 'missing').length,
    0
  );

  const recentAnalyses = [...analyses]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 6);

  const overviewCards = [
    {
      label: 'Total Analyses',
      value: totalAnalyses,
      emptyNote: 'No analyses saved yet',
      populatedNote:
        totalAnalyses === 1 ? '1 project brief recorded' : `${totalAnalyses} project briefs recorded`,
      accentClass: 'text-[#18211F]',
    },
    {
      label: 'Confirmed Requirements',
      value: confirmedTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Verified scope statements',
      accentClass: 'text-[#2F7864]',
    },
    {
      label: 'Unclear Requirements',
      value: unclearTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Require client clarification',
      accentClass: 'text-[#D64F22]',
    },
    {
      label: 'Missing Decisions',
      value: missingTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Unstated scope or timelines',
      accentClass: 'text-[#18211F]',
    },
  ];

  const renderStatusLabel = (status: SavedAnalysis['status']) => {
    if (status === 'Brief Ready') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F7864]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Brief Ready</span>
        </span>
      );
    }
    if (status === 'Clarification Needed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D64F22]">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Clarification Needed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18211F]/70">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Draft</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Main Dashboard Header + Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[#18211F]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Welcome to BriefReady
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#18211F]/70">
            Turn unclear project requests into clear project requirements.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors duration-150 shadow-xs whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18211F] self-start sm:self-auto"
        >
          <span>Start New Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Overview Cards */}
      <section aria-label="Requirement overview metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {overviewCards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-[#18211F]/10 p-5 sm:p-6 shadow-[0_1px_2px_rgba(24,33,31,0.03)]"
            >
              <div className="text-xs font-semibold text-[#18211F]/60">
                {card.label}
              </div>
              <div
                className={`mt-3 text-3xl font-bold tracking-tight font-mono tabular-nums ${card.accentClass}`}
              >
                {card.value}
              </div>
              <div className="mt-2 text-xs text-[#18211F]/55">
                {totalAnalyses === 0 ? card.emptyNote : card.populatedNote}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Analyses / Empty State */}
      <section aria-label="Recent Analyses">
        <div className="bg-white rounded-xl border border-[#18211F]/10 shadow-[0_1px_2px_rgba(24,33,31,0.03)] overflow-hidden">
          <div className="px-5 py-4 sm:px-6 border-b border-[#18211F]/10 flex items-center justify-between gap-4 bg-[#FAF9F6]">
            <div>
              <h2 className="text-base font-bold text-[#18211F]">
                Recent Analyses
              </h2>
              <p className="text-xs text-[#18211F]/60 mt-0.5">
                Project briefs structured from client requests
              </p>
            </div>

            {analyses.length > 0 && (
              <button
                type="button"
                onClick={onViewAllProjects}
                className="text-xs font-semibold text-[#2F7864] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all projects
              </button>
            )}
          </div>

          {recentAnalyses.length === 0 ? (
            /* Empty State */
            <div className="px-6 py-14 sm:py-16 text-center max-w-lg mx-auto">
              <div className="w-11 h-11 rounded-xl bg-[#F7F5F0] border border-[#18211F]/10 flex items-center justify-center mx-auto mb-4 text-[#18211F]/70">
                <FileText className="w-5 h-5" />
              </div>

              <p className="text-base font-semibold text-[#18211F] text-balance">
                Your workspace is ready. Start by analysing your first client request.
              </p>
              <p className="mt-2 text-sm text-[#18211F]/65 leading-relaxed">
                Paste a raw client message to separate confirmed scope from unclear
                assumptions and missing decisions, or inspect a reference example first.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onStartNewAnalysis}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start New Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenExampleWalkthrough}
                  className="inline-flex items-center px-4 py-2.5 text-sm font-semibold text-[#18211F] bg-[#F7F5F0] hover:bg-[#18211F]/8 border border-[#18211F]/12 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect Example Request
                </button>
              </div>
            </div>
          ) : (
            /* Populated State Table (Desktop/Tablet) + Clean Mobile Rows */
            <>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#18211F]/10 text-xs font-semibold text-[#18211F]/55">
                      <th className="py-3 px-6">Project Name</th>
                      <th className="py-3 px-4">Project Category</th>
                      <th className="py-3 px-4">Last Updated</th>
                      <th className="py-3 px-4">Analysis Status</th>
                      <th className="py-3 px-6 text-right">Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18211F]/8 text-sm">
                    {recentAnalyses.map((item) => {
                      const cCount = item.requirements.filter(
                        (r) => r.category === 'confirmed'
                      ).length;
                      const uCount = item.requirements.filter(
                        (r) => r.category === 'unclear'
                      ).length;
                      const mCount = item.requirements.filter(
                        (r) => r.category === 'missing'
                      ).length;

                      return (
                        <tr
                          key={item.id}
                          tabIndex={0}
                          onClick={() => onOpenAnalysis(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenAnalysis(item.id);
                            }
                          }}
                          className="hover:bg-[#F7F5F0]/70 focus:outline-none focus-visible:bg-[#F7F5F0] transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-6 font-semibold text-[#18211F]">
                            {item.projectName}
                          </td>
                          <td className="py-3.5 px-4 text-[#18211F]/75">
                            {item.projectCategory}
                          </td>
                          <td className="py-3.5 px-4 text-[#18211F]/70 font-mono text-xs tabular-nums whitespace-nowrap">
                            {formatShortDate(item.updatedAt)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {renderStatusLabel(item.status)}
                          </td>
                          <td className="py-3.5 px-6 text-right text-xs font-mono tabular-nums text-[#18211F]/70 whitespace-nowrap">
                            <span className="text-[#2F7864]">{cCount}C</span>
                            {' · '}
                            <span className="text-[#D64F22]">{uCount}U</span>
                            {' · '}
                            <span>{mCount}M</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="sm:hidden divide-y divide-[#18211F]/10">
                {recentAnalyses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenAnalysis(item.id)}
                    className="w-full text-left px-5 py-4 space-y-2 hover:bg-[#F7F5F0]/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-semibold text-sm text-[#18211F]">
                        {item.projectName}
                      </span>
                      {renderStatusLabel(item.status)}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#18211F]/65">
                      <span>{item.projectCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatShortDate(item.updatedAt)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* BriefReady Classification Reference Strip (clean informational footer inside dashboard) */}
      <section aria-label="Classification guide" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#18211F]/10 p-4 flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-[#2F7864] mt-0.5 shrink-0" />
          <div>
            <div className="text-xs font-bold text-[#18211F]">Confirmed</div>
            <p className="text-xs text-[#18211F]/65 mt-0.5 leading-relaxed">
              Explicitly stated deliverables backed by direct client wording.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#18211F]/10 p-4 flex items-start gap-3">
          <HelpCircle className="w-4 h-4 text-[#F06435] mt-0.5 shrink-0" />
          <div>
            <div className="text-xs font-bold text-[#18211F]">Unclear</div>
            <p className="text-xs text-[#18211F]/65 mt-0.5 leading-relaxed">
              Subjective phrases or undefined integration boundaries needing follow-up.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#18211F]/10 p-4 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-[#18211F]/70 mt-0.5 shrink-0" />
          <div>
            <div className="text-xs font-bold text-[#18211F]">Missing</div>
            <p className="text-xs text-[#18211F]/65 mt-0.5 leading-relaxed">
              Absent decisions such as deadlines, user roles, or content ownership.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
