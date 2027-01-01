import React, { useState } from 'react';
import {
  ArrowRight,
  Search,
  Trash2,
  FolderKanban,
  Share2,
  UserCheck,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import { PROJECT_CATEGORIES } from '../types/brief';
import type { ProjectCategory, SavedAnalysis } from '../types/brief';

interface ProjectsViewProps {
  analyses: SavedAnalysis[];
  onStartNewAnalysis: () => void;
  onOpenAnalysis: (id: string) => void;
  onDeleteAnalysis: (id: string) => void;
  onToggleClientShare?: (analysis: SavedAnalysis) => void;
}

const CATEGORY_FILTERS: Array<'All' | ProjectCategory> = [
  'All',
  ...PROJECT_CATEGORIES,
];

/** Rotating accent combinations so each card feels distinct but coordinated. */
const CARD_ACCENTS = [
  {
    chip: 'bg-[#6847C9]/12 text-[#6847C9] border-[#6847C9]/30',
    bar: 'linear-gradient(90deg,#6847C9,#268C86)',
    countSpecified: 'text-emerald-700',
    countNeedsClarification: 'text-[#B45309]',
    countNotProvided: 'text-[#6847C9]',
    hoverRing: 'hover:border-[#6847C9]/50',
  },
  {
    chip: 'bg-[#F06435]/12 text-[#C2410C] border-[#F28B82]/50',
    bar: 'linear-gradient(90deg,#F06435,#B9A7F5)',
    countSpecified: 'text-emerald-700',
    countNeedsClarification: 'text-[#C2410C]',
    countNotProvided: 'text-[#45213F]',
    hoverRing: 'hover:border-[#F28B82]/70',
  },
  {
    chip: 'bg-[#F2B544]/20 text-[#8A5A00] border-[#F2B544]/60',
    bar: 'linear-gradient(90deg,#F2B544,#6847C9)',
    countSpecified: 'text-emerald-700',
    countNeedsClarification: 'text-[#B45309]',
    countNotProvided: 'text-[#6847C9]',
    hoverRing: 'hover:border-[#F2B544]/70',
  },
  {
    chip: 'bg-[#31C5B0]/15 text-[#0F6B5C] border-[#31C5B0]/50',
    bar: 'linear-gradient(90deg,#31C5B0,#3449C8)',
    countSpecified: 'text-emerald-700',
    countNeedsClarification: 'text-[#0F6B5C]',
    countNotProvided: 'text-[#3449C8]',
    hoverRing: 'hover:border-[#31C5B0]/60',
  },
];

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  analyses,
  onStartNewAnalysis,
  onOpenAnalysis,
  onDeleteAnalysis,
  onToggleClientShare,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProjectCategory>(
    'All'
  );

  const filtered = analyses.filter((item) => {
    const matchesCategory =
      categoryFilter === 'All' || item.projectCategory === categoryFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      item.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.rawRequest.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header — violet & teal treatment */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: '#6847C9' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-40 w-60 h-60 rounded-full opacity-25 blur-3xl"
          style={{ background: '#268C86' }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
              style={{
                background: 'rgba(104,71,201,0.1)',
                color: '#6847C9',
                border: '1px solid rgba(104,71,201,0.3)',
              }}
            >
              <FolderKanban className="w-3 h-3" />
              Project Gallery
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
              My Projects
            </h1>
            <p className="mt-1.5 text-sm text-[#18211F]/70">
              Review, filter and reopen saved requirement analyses and project briefs.
            </p>
          </div>

          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="ws-btn-gradient inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            style={{
              background:
                'linear-gradient(120deg, #6847C9 0%, #7B5BD6 55%, #268C86 140%)',
            }}
          >
            <span>Start New Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {analyses.length === 0 ? (
        <div className="ws-page-card rounded-2xl px-6 py-16 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 text-white shadow-lg"
            style={{
              background:
                'linear-gradient(135deg, #6847C9 0%, #268C86 130%)',
            }}
          >
            <FolderKanban className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-[#18211F]">
            No projects yet.
          </p>
          <p className="mt-2 text-sm text-[#18211F]/65 max-w-md mx-auto">
            Your analysed projects will appear here once you create your first
            analysis.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="ws-btn-gradient mt-6 inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl cursor-pointer"
            style={{
              background:
                'linear-gradient(120deg, #6847C9 0%, #7B5BD6 55%, #268C86 140%)',
            }}
          >
            <span>Start New Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="ws-page-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:max-w-xs">
              <Search className="w-4 h-4 text-[#6847C9]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by project name..."
                className="ws-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_FILTERS.map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-full transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer border ${
                      isActive
                        ? 'bg-[#6847C9] text-white border-[#6847C9] shadow-[0_8px_18px_-8px_rgba(104,71,201,0.7)]'
                        : 'bg-[#EAE3FA]/60 text-[#45213F]/80 border-[#6847C9]/20 hover:bg-[#268C86]/15 hover:text-[#176B65] hover:border-[#268C86]/50'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Projects Gallery */}
          {filtered.length === 0 ? (
            <div className="ws-page-card rounded-2xl p-10 text-center text-sm text-[#18211F]/65">
              No projects match the current search or category filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filtered.map((item, index) => {
                const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
                const specified = item.requirements.filter(
                  (r) => r.category === 'confirmed'
                ).length;
                const unclear = item.requirements.filter(
                  (r) => r.category === 'unclear'
                ).length;
                const missing = item.requirements.filter(
                  (r) => r.category === 'missing'
                ).length;

                return (
                  <div
                    key={item.id}
                    className={`ws-page-card group relative rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_-24px_rgba(104,71,201,0.5)] ${accent.hoverRing}`}
                  >
                    {/* Accent bar */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-1"
                      style={{ background: accent.bar }}
                    />

                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold border ${accent.chip}`}
                            >
                              {item.projectCategory}
                            </span>
                            <span className="text-[#18211F]/50 font-mono tabular-nums">
                              {formatShortDate(item.updatedAt)}
                            </span>
                            {item.sharedWithClient && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#31C5B0]/20 text-[#0F6B5C] border border-[#31C5B0]/50">
                                <UserCheck className="w-2.5 h-2.5" />
                                Shared
                              </span>
                            )}
                          </div>
                          <h2 className="mt-2 text-lg font-bold text-[#18211F] truncate">
                            {item.projectName}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAnalysis(item.id)}
                          aria-label={`Delete ${item.projectName}`}
                          className="p-1.5 text-[#18211F]/35 hover:text-[#D64F22] hover:bg-[#F06435]/10 rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="mt-3 text-sm text-[#18211F]/70 line-clamp-2 leading-relaxed">
                        {item.rawRequest || 'No client request text entered.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t flex items-center justify-between gap-4" style={{ borderColor: 'var(--ws-border)' }}>
                      <div className="text-xs font-mono tabular-nums">
                        <span className={`font-bold ${accent.countSpecified}`}>
                          {specified} Specified
                        </span>
                        {' · '}
                        <span className={`font-bold ${accent.countNeedsClarification}`}>
                          {unclear} Needs Clarification
                        </span>
                        {' · '}
                        <span className={`font-bold ${accent.countNotProvided}`}>
                          {missing} Not Provided
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {onToggleClientShare && (
                          <button
                            type="button"
                            onClick={() => onToggleClientShare(item)}
                            title={
                              item.sharedWithClient
                                ? 'Shared with client — click to unshare'
                                : 'Share this project with the client portal'
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                              item.sharedWithClient
                                ? 'bg-[#31C5B0]/15 text-[#0F6B5C] border-[#31C5B0]/50 hover:bg-[#31C5B0]/25'
                                : 'bg-white text-[#6847C9] border-[#6847C9]/30 hover:bg-[#6847C9]/10'
                            }`}
                          >
                            <Share2 className="w-3 h-3" />
                            {item.sharedWithClient ? 'Shared' : 'Share'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAnalysis(item.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer group-hover:gap-2.5"
                          style={{ color: '#6847C9' }}
                        >
                          <span>Open Brief</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
