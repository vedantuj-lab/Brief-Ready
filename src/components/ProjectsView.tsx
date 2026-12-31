import React, { useState } from 'react';
import { ArrowRight, Search, Trash2, FolderKanban } from 'lucide-react';
import { formatShortDate } from '../data/storage';
import { PROJECT_CATEGORIES } from '../types/brief';
import type { ProjectCategory, SavedAnalysis } from '../types/brief';

interface ProjectsViewProps {
  analyses: SavedAnalysis[];
  onStartNewAnalysis: () => void;
  onOpenAnalysis: (id: string) => void;
  onDeleteAnalysis: (id: string) => void;
}

const CATEGORY_FILTERS: Array<'All' | ProjectCategory> = [
  'All',
  ...PROJECT_CATEGORIES,
];

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  analyses,
  onStartNewAnalysis,
  onOpenAnalysis,
  onDeleteAnalysis,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#18211F]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-[#18211F]/70">
            Review, filter, and reopen saved requirement analyses and project briefs.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <span>Start New Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {analyses.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#18211F]/10 px-6 py-16 text-center">
          <div className="w-11 h-11 rounded-xl bg-[#F7F5F0] border border-[#18211F]/10 flex items-center justify-center mx-auto mb-4 text-[#18211F]/70">
            <FolderKanban className="w-5 h-5" />
          </div>
          <p className="text-base font-semibold text-[#18211F]">
            Your workspace is ready. Start by analysing your first client request.
          </p>
          <p className="mt-2 text-sm text-[#18211F]/65 max-w-md mx-auto">
            Saved analyses and editable briefs will appear here for ongoing review.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
          >
            <span>Start New Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:max-w-xs">
              <Search className="w-4 h-4 text-[#18211F]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by project name..."
                className="w-full rounded-lg border border-[#18211F]/15 bg-white pl-9 pr-3 py-2 text-sm text-[#18211F] placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#18211F] text-white'
                      : 'bg-white border border-[#18211F]/12 text-[#18211F]/70 hover:text-[#18211F]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Projects List */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#18211F]/10 p-10 text-center text-sm text-[#18211F]/65">
              No saved projects match the current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => {
                const confirmed = item.requirements.filter(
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
                    className="bg-white rounded-xl border border-[#18211F]/10 p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#18211F]/55">
                            {item.projectCategory} · Updated{' '}
                            <span className="font-mono tabular-nums">
                              {formatShortDate(item.updatedAt)}
                            </span>
                          </div>
                          <h2 className="mt-1 text-lg font-bold text-[#18211F] truncate">
                            {item.projectName}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAnalysis(item.id)}
                          aria-label={`Delete ${item.projectName}`}
                          className="p-1.5 text-[#18211F]/40 hover:text-[#D64F22] rounded-md transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="mt-3 text-sm text-[#18211F]/75 line-clamp-2 leading-relaxed">
                        {item.rawRequest || 'No client request text entered.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#18211F]/10 flex items-center justify-between gap-4">
                      <div className="text-xs font-mono tabular-nums text-[#18211F]/70">
                        <span className="text-[#2F7864] font-semibold">
                          {confirmed} Confirmed
                        </span>
                        {' · '}
                        <span className="text-[#D64F22] font-semibold">
                          {unclear} Unclear
                        </span>
                        {' · '}
                        <span>{missing} Missing</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenAnalysis(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18211F] hover:text-[#F06435] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Open Brief</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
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
