import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import {
  DEPLOYMENT_ENVIRONMENTS,
  DEPLOYMENT_PLATFORMS,
  EMPTY_DEPLOYMENT_DRAFT,
  ENVIRONMENT_META,
  draftFromDeployment,
  isHttpsUrl,
  validateDeploymentDraft,
  type DeploymentDraft,
} from '../utils/deployments';
import type {
  DeploymentLink,
  ProjectActivityEvent,
  SavedAnalysis,
} from '../types/brief';

interface DeploymentManagerProps {
  analysis: SavedAnalysis;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
}

function deploymentEvent(
  analysis: SavedAnalysis,
  message: string
): ProjectActivityEvent {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: 'deployment-updated',
    message,
    at: new Date().toISOString(),
    actor: 'owner',
  };
}

const inputCls =
  'w-full rounded-lg border border-[#18211F]/15 bg-white px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]/40';
const labelCls =
  'block text-[10px] font-bold uppercase tracking-wide text-[#18211F]/55 mb-1';

export const DeploymentManager: React.FC<DeploymentManagerProps> = ({
  analysis,
  onUpdateAnalysis,
}) => {
  const deployments = analysis.deployments ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DeploymentDraft>(EMPTY_DEPLOYMENT_DRAFT);
  const [formError, setFormError] = useState('');

  const persistDeployments = (
    next: DeploymentLink[],
    eventMessage: string
  ) => {
    const now = new Date().toISOString();
    onUpdateAnalysis({
      ...analysis,
      deployments: next,
      activityLog: [
        ...(analysis.activityLog ?? []),
        deploymentEvent(analysis, eventMessage),
      ],
      updatedAt: now,
    });
  };

  const openAdd = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DEPLOYMENT_DRAFT });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (d: DeploymentLink) => {
    setEditingId(d.id);
    setDraft(draftFromDeployment(d));
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateDeploymentDraft(draft, deployments, editingId ?? undefined);
    if (error) {
      setFormError(error);
      return;
    }
    const now = new Date().toISOString();
    const base = {
      name: draft.name.trim(),
      url: draft.url.trim().replace(/\/+$/, ''),
      platform: draft.platform,
      environment: draft.environment,
      repoUrl: draft.repoUrl.trim()
        ? draft.repoUrl.trim().replace(/\/+$/, '')
        : undefined,
      docsUrl: draft.docsUrl.trim()
        ? draft.docsUrl.trim().replace(/\/+$/, '')
        : undefined,
      accessInstructions: draft.accessInstructions.trim() || undefined,
      sharedWithClient: draft.sharedWithClient,
      isPrimary: draft.isPrimary,
      updatedAt: now,
    };

    let next: DeploymentLink[];
    let message: string;
    if (editingId) {
      next = deployments.map((d) =>
        d.id === editingId
          ? { ...d, ...base, createdAt: d.createdAt }
          : d.isPrimary && base.isPrimary
          ? { ...d, isPrimary: false, updatedAt: d.updatedAt }
          : d
      );
      // Ensure exactly one primary
      const primaries = next.filter((d) => d.isPrimary);
      if (primaries.length === 0 && next.length > 0) {
        next = next.map((d, i) =>
          i === 0 ? { ...d, isPrimary: true } : d
        );
      }
      message = `Deployment link updated: ${base.name}`;
    } else {
      const record: DeploymentLink = {
        ...base,
        id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        isPrimary: draft.isPrimary || deployments.length === 0,
      };
      next = draft.isPrimary || deployments.length === 0
        ? deployments.map((d) => ({ ...d, isPrimary: false })).concat(record)
        : deployments.concat(record);
      message = `Deployment link added: ${base.name}`;
    }

    persistDeployments(next, message);
    setFormOpen(false);
    setEditingId(null);
    setDraft({ ...EMPTY_DEPLOYMENT_DRAFT });
    setFormError('');
  };

  const handleDelete = (d: DeploymentLink) => {
    const filtered = deployments.filter((x) => x.id !== d.id);
    // Promote the first remaining link to primary if needed.
    const next = filtered.some((x) => x.isPrimary)
      ? filtered
      : filtered.map((x, i) => (i === 0 ? { ...x, isPrimary: true } : x));
    persistDeployments(next, `Deployment link removed: ${d.name}`);
    if (editingId === d.id) {
      setFormOpen(false);
      setEditingId(null);
    }
  };

  const toggleFlag = (
    d: DeploymentLink,
    flag: 'isPrimary' | 'sharedWithClient'
  ) => {
    const turningOn = !d[flag];
    const now = new Date().toISOString();
    const next = deployments.map((x) => {
      if (x.id !== d.id) {
        // Exactly one primary: clear the flag everywhere else when enabling.
        return flag === 'isPrimary' && turningOn && x.isPrimary
          ? { ...x, isPrimary: false }
          : x;
      }
      return { ...x, [flag]: turningOn, updatedAt: now };
    });
    persistDeployments(
      next,
      flag === 'isPrimary'
        ? turningOn
          ? `Primary project URL set: ${d.name}`
          : `Primary project URL unset: ${d.name}`
        : `Client visibility ${turningOn ? 'enabled' : 'disabled'} for: ${d.name}`
    );
  };

  return (
    <section
      aria-labelledby="deployments-heading"
      className="bg-white rounded-xl border border-[#18211F]/12 overflow-hidden"
    >
      <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#18211F]/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="deployments-heading"
            className="text-base font-bold text-[#18211F] flex items-center gap-2"
          >
            <Globe className="w-4 h-4 text-[#D64F22]" />
            Deployment &amp; Live Project Links
          </h2>
          <p className="text-xs text-[#18211F]/65 mt-0.5">
            Share deployed URLs, repositories and documentation with the client.
            Only links marked visible appear in their portal.
          </p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white bg-[#F06435] hover:bg-[#DC5629] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Deployment Link
          </button>
        )}
      </div>

      <div className="p-6 space-y-4">
        {deployments.length === 0 && !formOpen && (
          <p className="text-sm text-[#18211F]/60 py-4 text-center">
            No deployment links yet. Add your production site, staging
            environment, repository or documentation URL.
          </p>
        )}

        {deployments.length > 0 && (
          <ul className="space-y-3">
            {deployments.map((d) => {
              const env = ENVIRONMENT_META[d.environment] ?? ENVIRONMENT_META.preview;
              return (
                <li
                  key={d.id}
                  className="rounded-xl border border-[#18211F]/10 bg-[#FBF9F4] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#18211F]">
                          {d.name}
                        </span>
                        {d.isPrimary && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#F2B544]/70 bg-[#F2B544]/20 px-2 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                            <Star className="w-2.5 h-2.5" /> Primary
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${env.classes}`}
                        >
                          {env.label}
                        </span>
                        <span className="rounded-full border border-[#18211F]/15 bg-white px-2 py-0.5 text-[10px] font-bold text-[#18211F]/60">
                          {d.platform}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            d.sharedWithClient
                              ? 'bg-[#31C5B0]/15 text-[#0F6B5C] border-[#31C5B0]/40'
                              : 'bg-[#18211F]/5 text-[#18211F]/45 border-[#18211F]/15'
                          }`}
                        >
                          {d.sharedWithClient ? 'Shared with client' : 'Hidden from client'}
                        </span>
                      </div>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#268C86] hover:underline break-all"
                      >
                        {d.url}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        {!isHttpsUrl(d.url) && (
                          <span className="text-[10px] font-bold text-[#8A6510]">
                            (http)
                          </span>
                        )}
                      </a>
                      {(d.repoUrl || d.docsUrl) && (
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-[#18211F]/55">
                          {d.repoUrl && (
                            <span>
                              Repo:{' '}
                              <span className="font-semibold text-[#268C86] break-all">
                                {d.repoUrl}
                              </span>
                            </span>
                          )}
                          {d.docsUrl && (
                            <span>
                              Docs:{' '}
                              <span className="font-semibold text-[#268C86] break-all">
                                {d.docsUrl}
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                      {d.accessInstructions && (
                        <p className="mt-1 text-[11px] text-[#18211F]/55">
                          Access: {d.accessInstructions}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] text-[#18211F]/40">
                        Updated {formatShortDate(d.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFlag(d, 'isPrimary')}
                        title={d.isPrimary ? 'Unset primary URL' : 'Set as primary project URL'}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                          d.isPrimary
                            ? 'bg-[#F2B544]/25 text-[#8A5A00] border-[#F2B544]/60'
                            : 'bg-white text-[#18211F]/60 border-[#18211F]/15 hover:border-[#F2B544]/60'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        {d.isPrimary ? 'Primary' : 'Make primary'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFlag(d, 'sharedWithClient')}
                        title="Toggle client visibility"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                          d.sharedWithClient
                            ? 'bg-[#31C5B0]/15 text-[#0F6B5C] border-[#31C5B0]/40'
                            : 'bg-white text-[#18211F]/60 border-[#18211F]/15 hover:border-[#31C5B0]/50'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {d.sharedWithClient ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        aria-label={`Edit ${d.name}`}
                        className="p-1.5 rounded-lg text-[#18211F]/50 hover:text-[#29336E] hover:bg-[#29336E]/10 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        aria-label={`Remove ${d.name}`}
                        className="p-1.5 rounded-lg text-[#18211F]/40 hover:text-[#D64F22] hover:bg-[#F06435]/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {formOpen && (
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-[#F06435]/30 bg-[#FFF7F2] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#18211F]">
                {editingId ? 'Edit Deployment Link' : 'New Deployment Link'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setFormError('');
                }}
                aria-label="Close form"
                className="p-1 rounded-lg text-[#18211F]/50 hover:text-[#18211F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor="dep-name">
                  Deployment Name
                </label>
                <input
                  id="dep-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Production Website, Staging Website, Backend API"
                  className={inputCls}
                  maxLength={120}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor="dep-url">
                  Deployment URL
                </label>
                <input
                  id="dep-url"
                  type="url"
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  placeholder="https://your-app.vercel.app"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="dep-platform">
                  Hosting Platform
                </label>
                <select
                  id="dep-platform"
                  value={draft.platform}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      platform: e.target.value as DeploymentDraft['platform'],
                    })
                  }
                  className={inputCls}
                >
                  {DEPLOYMENT_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="dep-env">
                  Environment
                </label>
                <select
                  id="dep-env"
                  value={draft.environment}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      environment:
                        e.target.value as DeploymentDraft['environment'],
                    })
                  }
                  className={inputCls}
                >
                  {DEPLOYMENT_ENVIRONMENTS.map((env) => (
                    <option key={env} value={env}>
                      {ENVIRONMENT_META[env].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="dep-repo">
                  Repository URL (optional)
                </label>
                <input
                  id="dep-repo"
                  type="url"
                  value={draft.repoUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, repoUrl: e.target.value })
                  }
                  placeholder="https://github.com/org/repo"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="dep-docs">
                  Documentation URL (optional)
                </label>
                <input
                  id="dep-docs"
                  type="url"
                  value={draft.docsUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, docsUrl: e.target.value })
                  }
                  placeholder="https://docs.example.com"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor="dep-access">
                  Access instructions (optional)
                </label>
                <input
                  id="dep-access"
                  type="text"
                  value={draft.accessInstructions}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      accessInstructions: e.target.value,
                    })
                  }
                  placeholder="e.g. Staging requires VPN access — contact the team."
                  className={inputCls}
                  maxLength={300}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#18211F]/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.sharedWithClient}
                  onChange={(e) =>
                    setDraft({ ...draft, sharedWithClient: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#F06435]"
                />
                Share this link with the client
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#18211F]/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isPrimary}
                  onChange={(e) =>
                    setDraft({ ...draft, isPrimary: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#F2B544]"
                />
                Mark as primary project URL
              </label>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-[#D64F22]" role="alert">
                {formError}
              </p>
            )}
            <p className="text-[10px] text-[#18211F]/45">
              URLs are validated before saving. Never enter passwords, API keys
              or deployment secrets here.
            </p>

            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white bg-[#F06435] hover:bg-[#DC5629] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {editingId ? 'Save Changes' : 'Add Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setFormError('');
                }}
                className="rounded-lg px-4 py-2 text-xs font-bold text-[#18211F]/60 bg-white border border-[#18211F]/15 hover:bg-[#18211F]/5 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
