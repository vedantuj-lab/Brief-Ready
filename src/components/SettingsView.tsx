import React, { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { PROJECT_CATEGORIES } from '../types/brief';
import type { ProjectCategory, WorkspacePreferences } from '../types/brief';

interface SettingsViewProps {
  preferences: WorkspacePreferences;
  savedCount: number;
  onSavePreferences: (prefs: WorkspacePreferences) => void;
  onClearAllProjects: () => void;
}

const CATEGORIES: readonly ProjectCategory[] = PROJECT_CATEGORIES;

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  savedCount,
  onSavePreferences,
  onClearAllProjects,
}) => {
  const [ownerName, setOwnerName] = useState(preferences.ownerName);
  const [organizationName, setOrganizationName] = useState(
    preferences.organizationName
  );
  const [defaultCategory, setDefaultCategory] = useState<ProjectCategory>(
    preferences.defaultProjectCategory
  );
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      ownerName: ownerName.trim(),
      organizationName: organizationName.trim(),
      defaultProjectCategory: defaultCategory,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2200);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="pb-6 border-b border-[#18211F]/10">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#18211F]/70">
          Configure local workspace defaults and manage stored brief drafts.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#18211F]/10 p-6 sm:p-7 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-[#18211F]">
            Workspace Defaults
          </h2>
          <p className="text-xs text-[#18211F]/65 mt-0.5">
            Stored locally in your browser for preparing project briefs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="pref-owner"
              className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
            >
              Lead Name
            </label>
            <input
              id="pref-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="pref-org"
              className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
            >
              Team or Studio Name
            </label>
            <input
              id="pref-org"
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g. Northbound Studio"
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="pref-category"
            className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
          >
            Default Project Category
          </label>
          <select
            id="pref-category"
            value={defaultCategory}
            onChange={(e) =>
              setDefaultCategory(e.target.value as ProjectCategory)
            }
            className="w-full sm:w-64 rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 flex items-center justify-between gap-4">
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F7864]">
              <Check className="w-4 h-4" />
              <span>Preferences saved</span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-[#F7F5F0] bg-[#18211F] hover:bg-[#24312E] rounded-lg transition-colors cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-[#18211F]/10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#18211F]">
            Workspace Storage
          </h2>
          <p className="text-xs text-[#18211F]/65 mt-1">
            Currently storing{' '}
            <span className="font-mono tabular-nums font-semibold">
              {savedCount}
            </span>{' '}
            saved {savedCount === 1 ? 'project' : 'projects'} in this browser.
            Clearing resets the dashboard back to its empty state.
          </p>
        </div>

        <button
          type="button"
          disabled={savedCount === 0}
          onClick={onClearAllProjects}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#D64F22] border border-[#F06435]/30 hover:bg-[#F06435]/8 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Saved Projects</span>
        </button>
      </div>
    </div>
  );
};
