import React, { useState } from 'react';
import { Check, Trash2, Settings2, HardDrive, RotateCcw } from 'lucide-react';
import { PROJECT_CATEGORIES } from '../types/brief';
import type { ProjectCategory, WorkspacePreferences } from '../types/brief';

interface SettingsViewProps {
  preferences: WorkspacePreferences;
  savedCount: number;
  onSavePreferences: (prefs: WorkspacePreferences) => void;
  onClearAllProjects: () => void;
  onResetDemoProject?: () => void;
}

const CATEGORIES: readonly ProjectCategory[] = PROJECT_CATEGORIES;

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  savedCount,
  onSavePreferences,
  onClearAllProjects,
  onResetDemoProject,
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

  const handleClearProjects = () => {
    const confirmed = window.confirm(
      `Clear all ${savedCount} saved ${savedCount === 1 ? 'project' : 'projects'} stored in this browser? This cannot be undone.`
    );
    if (confirmed) {
      onClearAllProjects();
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header — terracotta & olive */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: '#C86B48' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 w-56 h-56 rounded-full opacity-25 blur-3xl"
          style={{ background: '#7D9651' }}
        />
        <div className="relative">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
            style={{
              background: 'rgba(200,107,72,0.12)',
              color: '#C86B48',
              border: '1px solid rgba(200,107,72,0.35)',
            }}
          >
            <Settings2 className="w-3 h-3" />
            Workspace Configuration
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Settings
          </h1>
          <p className="mt-1.5 text-sm text-[#18211F]/70">
            Configure local workspace defaults and manage stored brief drafts.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="ws-page-card rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_18px_44px_-30px_rgba(200,107,72,0.4)]"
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
              className="block text-xs font-bold text-[#18211F]/80 mb-1.5"
            >
              Lead Name
            </label>
            <input
              id="pref-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className="ws-input w-full rounded-xl px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="pref-org"
              className="block text-xs font-bold text-[#18211F]/80 mb-1.5"
            >
              Team or Studio Name
            </label>
            <input
              id="pref-org"
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g. Your Studio Name"
              className="ws-input w-full rounded-xl px-4 py-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="pref-category"
            className="block text-xs font-bold text-[#18211F]/80 mb-1.5"
          >
            Default Project Category
          </label>
          <select
            id="pref-category"
            value={defaultCategory}
            onChange={(e) =>
              setDefaultCategory(e.target.value as ProjectCategory)
            }
            className="ws-input w-full sm:w-72 rounded-xl px-4 py-3 text-sm"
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Check className="w-4 h-4" />
              <span>Preferences saved</span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-bold text-white rounded-xl transition-all cursor-pointer hover:brightness-110"
            style={{
              background:
                'linear-gradient(120deg, #C86B48 0%, #D98A5F 55%, #7D9651 140%)',
            }}
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Workspace Storage — muted lavender & terracotta card */}
      <div
        className="rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border"
        style={{
          background:
            'linear-gradient(135deg, rgba(175,161,215,0.22) 0%, rgba(200,107,72,0.1) 100%)',
          borderColor: 'rgba(200,107,72,0.3)',
        }}
      >
        <div className="flex items-start gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white"
            style={{
              background:
                'linear-gradient(135deg, #65456D 0%, #C86B48 130%)',
            }}
          >
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#18211F]">
              Workspace Storage
            </h2>
            <p className="text-xs text-[#18211F]/65 mt-1 leading-relaxed">
              Currently storing{' '}
              <span className="font-mono tabular-nums font-bold">
                {savedCount}
              </span>{' '}
              saved {savedCount === 1 ? 'project' : 'projects'} in this browser
              via localStorage. Data stays on this device — it is not synced to
              an external database.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={savedCount === 0}
          onClick={handleClearProjects}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[linear-gradient(120deg,#C86B48,#B8431D)] hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Saved Projects</span>
        </button>
      </div>

      {onResetDemoProject && (
        <div className="rounded-2xl p-5 sm:p-6 border border-[#56345C]/15 bg-[#56345C]/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#18211F]">
              Demonstration Project
            </h2>
            <p className="text-xs text-[#18211F]/65 mt-1 leading-relaxed">
              Reset the shared demo project (Northstar E-commerce Website
              Development) back to its original seeded state. This clears any
              demo answers, reviews and approvals — your own projects are not
              affected.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const confirmed = window.confirm(
                'Reset the demonstration project to its original state? Any answers or reviews submitted on it will be cleared.'
              );
              if (confirmed) onResetDemoProject();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[linear-gradient(120deg,#56345C,#7A4668)] hover:brightness-110 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Project</span>
          </button>
        </div>
      )}
    </div>
  );
};
