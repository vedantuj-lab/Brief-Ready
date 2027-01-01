import React from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  HelpCircle,
  AlertCircle,
  FileText,
  Clock,
  Layers,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import type { SavedAnalysis } from '../types/brief';

interface DashboardViewProps {
  analyses: SavedAnalysis[];
  onStartNewAnalysis: () => void;
  onOpenAnalysis: (analysisId: string) => void;
  onViewAllProjects: () => void;
}

interface StatCardConfig {
  label: string;
  value: number;
  emptyNote: string;
  populatedNote: string;
  icon: React.ComponentType<{ className?: string }>;
  cardClass: string;
  iconWrapClass: string;
  valueClass: string;
  noteClass: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  analyses,
  onStartNewAnalysis,
  onOpenAnalysis,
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

  const overviewCards: StatCardConfig[] = [
    {
      label: 'Total Projects',
      value: totalAnalyses,
      emptyNote: 'No projects yet',
      populatedNote:
        totalAnalyses === 1 ? '1 project recorded' : `${totalAnalyses} projects recorded`,
      icon: Layers,
      cardClass:
        'bg-[linear-gradient(140deg,#45213F_0%,#5C2B52_60%,#3A1B3E_100%)] border-[#B9A7F5]/30 shadow-[0_18px_40px_-18px_rgba(69,33,63,0.65)]',
      iconWrapClass: 'bg-[#B9A7F5]/20 text-[#D9CCFF]',
      valueClass: 'text-white',
      noteClass: 'text-[#F5E9D8]/70',
    },
    {
      label: 'Requirements Specified',
      value: confirmedTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Verified scope statements',
      icon: CheckCircle2,
      cardClass:
        'bg-[linear-gradient(140deg,#0F5132_0%,#1E7A55_60%,#0B3D28_100%)] border-emerald-300/40 shadow-[0_18px_40px_-18px_rgba(15,81,50,0.55)]',
      iconWrapClass: 'bg-emerald-300/25 text-emerald-100',
      valueClass: 'text-white',
      noteClass: 'text-emerald-100/75',
    },
    {
      label: 'Requirements Needing Clarification',
      value: unclearTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Require client clarification',
      icon: HelpCircle,
      cardClass:
        'bg-[linear-gradient(140deg,#F06435_0%,#F28B82_60%,#C94E22_100%)] border-[#F28B82]/50 shadow-[0_18px_40px_-18px_rgba(240,100,53,0.6)]',
      iconWrapClass: 'bg-white/20 text-white',
      valueClass: 'text-white',
      noteClass: 'text-white/80',
    },
    {
      label: 'Decisions Not Provided',
      value: missingTotal,
      emptyNote: 'Awaiting first analysis',
      populatedNote: 'Unstated scope or timelines',
      icon: AlertCircle,
      cardClass:
        'bg-[linear-gradient(140deg,#1E2420_0%,#2A332C_60%,#141A16_100%)] border-[#C8A24B]/35 shadow-[0_18px_40px_-18px_rgba(20,26,22,0.6)]',
      iconWrapClass: 'bg-[#C8A24B]/20 text-[#E8C87A]',
      valueClass: 'text-white',
      noteClass: 'text-[#F5E9D8]/65',
    },
  ];

  const renderStatusLabel = (status: SavedAnalysis['status']) => {
    if (status === 'Brief Ready') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300/60">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Brief Ready</span>
        </span>
      );
    }
    if (status === 'Clarification Needed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300/60">
          <HelpCircle className="w-3 h-3 shrink-0" />
          <span>Clarification Needed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E9E7F7] text-[#29336E] border border-[#B9A7F5]/60">
        <Clock className="w-3 h-3 shrink-0" />
        <span>Draft</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Main Dashboard Header + Quick Action */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_20px_50px_-30px_rgba(69,33,63,0.4)]">
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg"
            style={{
              background:
                'linear-gradient(135deg, #45213F 0%, #F06435 120%)',
            }}
          >
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
              Welcome to BriefReady
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#45213F]/75">
              Turn ambiguous project requests into clear project requirements.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="ws-btn-gradient inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#45213F] shadow-[0_14px_30px_-14px_rgba(240,100,53,0.8)]"
        >
          <span>Start New Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Analytics Cards — each with its own colour identity */}
      <section aria-label="Requirement overview metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {overviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 ${card.cardClass}`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/10 blur-2xl"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className={`text-[11px] font-bold uppercase tracking-[0.14em] ${card.noteClass}`}>
                      {card.label}
                    </div>
                    <div
                      className={`mt-3 text-4xl font-bold tracking-tight font-mono tabular-nums ${card.valueClass}`}
                    >
                      {card.value}
                    </div>
                    <div className={`mt-2 text-xs ${card.noteClass}`}>
                      {totalAnalyses === 0 && card.label !== 'Total Analyses'
                        ? card.emptyNote
                        : card.populatedNote}
                    </div>
                  </div>
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconWrapClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Analyses / Empty State */}
      <section aria-label="Recent Analyses">
        <div className="ws-page-card rounded-2xl overflow-hidden shadow-[0_18px_44px_-30px_rgba(69,33,63,0.45)]">
          <div
            className="px-5 py-4 sm:px-6 border-b flex items-center justify-between gap-4"
            style={{
              background:
                'linear-gradient(90deg, rgba(69,33,63,0.08) 0%, rgba(240,100,53,0.07) 100%)',
              borderColor: 'var(--ws-border)',
            }}
          >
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
                className="text-xs font-bold text-[#45213F] hover:text-[#F06435] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                View all projects →
              </button>
            )}
          </div>

          {recentAnalyses.length === 0 ? (
            /* Empty State */
            <div className="px-6 py-14 sm:py-16 text-center max-w-lg mx-auto">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 text-white shadow-lg"
                style={{
                  background:
                    'linear-gradient(135deg, #45213F 0%, #B9A7F5 130%)',
                }}
              >
                <FileText className="w-6 h-6" />
              </div>

              <p className="text-base font-semibold text-[#18211F] text-balance">
                Your workspace is ready.
              </p>
              <p className="mt-2 text-sm text-[#18211F]/65 leading-relaxed">
                Start your first project analysis to see your requirements and
                project insights here.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onStartNewAnalysis}
                  className="ws-btn-gradient inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start New Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Populated State Table (Desktop/Tablet) + Clean Mobile Rows */
            <>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b text-[11px] font-bold uppercase tracking-[0.12em]"
                      style={{
                        color: 'rgba(24,33,31,0.55)',
                        borderColor: 'var(--ws-border)',
                        background: 'rgba(69,33,63,0.05)',
                      }}
                    >
                      <th className="py-3.5 px-6">Project Name</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Last Updated</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-6 text-right">Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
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
                          className="hover:bg-[#45213F]/[0.05] focus:outline-none focus-visible:bg-[#45213F]/[0.06] transition-colors cursor-pointer"
                        >
                          <td className="py-4 px-6 font-semibold text-[#18211F]">
                            <span className="inline-flex items-center gap-2">
                              {item.projectName}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#45213F]/8 text-[#45213F] border border-[#45213F]/15">
                              {item.projectCategory}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-[#18211F]/70 font-mono text-xs tabular-nums whitespace-nowrap">
                            {formatShortDate(item.updatedAt)}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            {renderStatusLabel(item.status)}
                          </td>
                          <td className="py-4 px-6 text-right text-xs font-mono tabular-nums text-[#18211F]/70">
                            <span className="text-emerald-700 font-bold">{cCount} specified</span>
                            {' · '}
                            <span className="text-[#D64F22] font-bold">{uCount} need clarification</span>
                            {' · '}
                            <span className="text-[#45213F] font-bold">{mCount} not provided</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="sm:hidden divide-y" style={{ borderColor: 'var(--ws-border)' }}>
                {recentAnalyses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenAnalysis(item.id)}
                    className="w-full text-left px-5 py-4 space-y-2 hover:bg-[#45213F]/[0.05] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-semibold text-sm text-[#18211F] inline-flex items-center gap-2">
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

      {/* Requirement Legend — three colour-coded cards */}
      <section aria-label="Classification guide" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(140deg,#0F5132_0%,#1E7A55_100%)] border border-emerald-300/40 p-5 text-white shadow-[0_16px_36px_-20px_rgba(15,81,50,0.6)]">
          <CheckCircle2 className="w-6 h-6 text-emerald-200 mb-3" />
          <div className="text-sm font-bold uppercase tracking-[0.12em]">
            Specified
          </div>
          <p className="mt-1.5 text-xs text-emerald-50/85 leading-relaxed">
            Explicitly stated deliverables backed by direct client wording.
          </p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(140deg,#F06435_0%,#F28B82_100%)] border border-[#F28B82]/50 p-5 text-white shadow-[0_16px_36px_-20px_rgba(240,100,53,0.6)]">
          <HelpCircle className="w-6 h-6 text-white/90 mb-3" />
          <div className="text-sm font-bold uppercase tracking-[0.12em]">
            Needs Clarification
          </div>
          <p className="mt-1.5 text-xs text-white/85 leading-relaxed">
            Subjective phrases or undefined boundaries needing client follow-up.
          </p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(140deg,#1E2420_0%,#2A332C_100%)] border border-[#C8A24B]/40 p-5 text-white shadow-[0_16px_36px_-20px_rgba(20,26,22,0.55)]">
          <AlertCircle className="w-6 h-6 text-[#E8C87A] mb-3" />
          <div className="text-sm font-bold uppercase tracking-[0.12em]">
            Not Provided
          </div>
          <p className="mt-1.5 text-xs text-[#F5E9D8]/80 leading-relaxed">
            Absent decisions such as deadlines, user roles, or content ownership.
          </p>
        </div>
      </section>
    </div>
  );
};
