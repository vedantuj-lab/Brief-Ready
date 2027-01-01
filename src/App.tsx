/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import type { HeroEntrancePhase } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProblemSection } from './components/ProblemSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { FeaturesSection } from './components/FeaturesSection';
import { ExampleAnalysisSection } from './components/ExampleAnalysisSection';

import { TargetUsersSection } from './components/TargetUsersSection';
import { AboutAndCtaSection } from './components/AboutAndCtaSection';
import { Footer } from './components/Footer';
import { NewAnalysisView } from './components/NewAnalysisView';
import type { AnalysisDraftInput } from './components/NewAnalysisView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { ClarificationQuestionsView } from './components/ClarificationQuestionsView';
import { ProjectBriefView } from './components/ProjectBriefView';
import { SignInView } from './components/SignInView';
import { ClientSignInView } from './components/ClientSignInView';
import { ClientPortalView } from './components/ClientPortalView';
import { DashboardShell } from './components/DashboardShell';
import { DashboardView } from './components/DashboardView';
import { ProjectsView } from './components/ProjectsView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { SupportView } from './components/SupportView';
import { CollaborationView } from './components/CollaborationView';
import { FloatingAssistant } from './components/FloatingAssistant';
import { applyBriefVersioning } from './utils/briefVersions';
import {
  loadSavedAnalyses,
  loadWorkspacePreferences,
  saveAnalysesList,
  saveWorkspacePreferences,
} from './data/storage';
import {
  DEMO_PROJECT_ID,
  dismissDemoProjectSeed,
  ensureDemoProjectSeed,
  resetDemoProjectSeed,
} from './data/demoProjectSeed';
import {
  getSession,
  login as authLogin,
  loginClient as authLoginClient,
  logout as authLogout,
  signUpAccount,
} from './services/auth';
import type { AuthSession, LoginResult } from './services/auth';
import { getCloudSession, isCloudConfigured } from './services/cloudAuth';
import {
  cloudClientAction,
  cloudDeleteAllProjects,
  cloudDeleteProject,
  cloudSaveProject,
  fetchCloudProjects,
  migrateLocalAnalysesOnce,
} from './services/projectStore';
import type {
  AppRoute,
  SavedAnalysis,
  WorkspacePreferences,
} from './types/brief';

const APP_SHELL_ROUTES: AppRoute[] = [
  'dashboard',
  'new-analysis',
  'results',
  'questions',
  'brief',
  'projects',
  'history',
  'settings',
  'support',
  'collaboration',
];

const ROUTE_LABELS: Record<AppRoute, string> = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  'new-analysis': 'New Analysis',
  results: 'Requirement Analysis',
  questions: 'Client Clarification Questions',
  brief: 'Project Brief',
  projects: 'My Projects',
  history: 'Requirement History',
  settings: 'Settings',
  support: 'Help & Support',
  collaboration: 'Collaboration',
  signin: 'Sign In',
  'client-signin': 'Client Sign In',
  'client-portal': 'Client Portal',
};

function parseHashRoute(): {
  route: AppRoute;
  projectId?: string;
} {
  const hash = window.location.hash;

  if (hash.startsWith('#/dashboard')) {
    return { route: 'dashboard' };
  }
  if (hash.startsWith('#/new-analysis')) {
    return { route: 'new-analysis' };
  }
  if (hash.startsWith('#/results')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    return {
      route: 'results',
      projectId: params.get('project') || undefined,
    };
  }
  if (hash.startsWith('#/questions')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    return {
      route: 'questions',
      projectId: params.get('project') || undefined,
    };
  }
  if (hash.startsWith('#/brief')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    return {
      route: 'brief',
      projectId: params.get('project') || undefined,
    };
  }
  if (hash.startsWith('#/projects')) {
    return { route: 'projects' };
  }
  if (hash.startsWith('#/history')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    return {
      route: 'history',
      projectId: params.get('project') || undefined,
    };
  }
  if (hash.startsWith('#/settings')) {
    return { route: 'settings' };
  }
  if (hash.startsWith('#/support')) {
    return { route: 'support' };
  }
  if (hash.startsWith('#/collaboration')) {
    return { route: 'collaboration' };
  }
  if (hash.startsWith('#/client-signin')) {
    return { route: 'client-signin' };
  }
  if (hash.startsWith('#/client-portal')) {
    return { route: 'client-portal' };
  }
  if (hash.startsWith('#/signin') || hash.startsWith('#/workspace-entry')) {
    return { route: 'signin' };
  }
  return { route: 'landing' };
}

export default function App() {
  const initial = parseHashRoute();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(
    initial.projectId
  );
  // Tracks which shared project the client portal currently has selected, so
  // the global assistant's context follows project switches.
  const [clientPortalProjectId, setClientPortalProjectId] = useState<
    string | null
  >(null);
  const [returnDraft, setReturnDraft] = useState<
    AnalysisDraftInput | undefined
  >(undefined);

  const cloudMode = isCloudConfigured();
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>(() => {
    const stored = loadSavedAnalyses();
    // Demo seed only applies to local demo mode — never pollute cloud data.
    if (cloudMode) return stored;
    const seeded = ensureDemoProjectSeed(stored);
    if (seeded !== stored) {
      saveAnalysesList(seeded);
    }
    return seeded;
  });
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() =>
    loadWorkspacePreferences()
  );
  const [session, setSession] = useState<AuthSession | null>(() =>
    cloudMode ? null : getSession()
  );

  // Restore a persisted Supabase session (async profile lookup).
  useEffect(() => {
    if (!cloudMode) return;
    let cancelled = false;
    void getCloudSession().then((s) => {
      if (!cancelled && s) setSession(s);
    });
    return () => {
      cancelled = true;
    };
  }, [cloudMode]);

  // Cloud mode: load projects from Supabase (RLS-filtered) whenever the
  // authenticated role changes; run one-time localStorage migration for owners.
  useEffect(() => {
    if (!cloudMode || !session) return;
    let cancelled = false;
    const isOwner = session.role === 'workspace-owner';
    void (async () => {
      if (isOwner) {
        await migrateLocalAnalysesOnce(loadSavedAnalyses(), true);
      }
      const remote = await fetchCloudProjects();
      if (!cancelled && remote.length > 0) {
        setSavedAnalyses(remote);
        saveAnalysesList(remote); // cache for resilience
      } else if (!cancelled && isOwner) {
        // Owner with no remote rows yet: keep local cache visible.
        setSavedAnalyses(loadSavedAnalyses());
      } else if (!cancelled) {
        setSavedAnalyses([]);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudMode, session?.email, session?.role]);
  const [heroEntrancePhase, setHeroEntrancePhase] = useState<HeroEntrancePhase>(() => {
    if (typeof window === 'undefined') return 'done';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return initial.route === 'landing' && !reduced ? 'pending' : 'done';
  });
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setRoute(next.route);
      setActiveProjectId(next.projectId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route !== 'landing') {
      setActiveSection(null);
      return;
    }

    const sectionIds = ['product', 'how-it-works', 'features', 'about'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 220) {
          setActiveSection(null);
          return;
        }
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -50% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));

    const onScrollTopCheck = () => {
      if (window.scrollY < 220) {
        setActiveSection(null);
      }
    };
    window.addEventListener('scroll', onScrollTopCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollTopCheck);
    };
  }, [route]);

  const handleHeroReady = useCallback(() => {
    setHeroEntrancePhase((prev) => (prev === 'pending' ? 'play' : prev));
  }, []);

  const handleEntranceComplete = useCallback(() => {
    setHeroEntrancePhase('done');
  }, []);

  const navigate = useCallback(
    (
      targetRoute: AppRoute,
      sectionId?: string,
      exampleId?: string,
      projectId?: string
    ) => {
      if (targetRoute === 'new-analysis') {
        window.location.hash = '#/new-analysis';
        setRoute('new-analysis');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'results') {
        setActiveProjectId(projectId);
        window.location.hash = projectId
          ? `#/results?project=${encodeURIComponent(projectId)}`
          : '#/results';
        setRoute('results');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'questions') {
        setActiveProjectId(projectId);
        window.location.hash = projectId
          ? `#/questions?project=${encodeURIComponent(projectId)}`
          : '#/questions';
        setRoute('questions');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'brief') {
        setActiveProjectId(projectId);
        window.location.hash = projectId
          ? `#/brief?project=${encodeURIComponent(projectId)}`
          : '#/brief';
        setRoute('brief');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'dashboard') {
        window.location.hash = '#/dashboard';
        setRoute('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'projects') {
        window.location.hash = '#/projects';
        setRoute('projects');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'history') {
        setActiveProjectId(projectId);
        window.location.hash = projectId
          ? `#/history?project=${encodeURIComponent(projectId)}`
          : '#/history';
        setRoute('history');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'settings') {
        window.location.hash = '#/settings';
        setRoute('settings');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'support') {
        window.location.hash = '#/support';
        setRoute('support');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'collaboration') {
        window.location.hash = '#/collaboration';
        setRoute('collaboration');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'signin') {
        window.location.hash = '#/signin';
        setRoute('signin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'client-signin') {
        window.location.hash = '#/client-signin';
        setRoute('client-signin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetRoute === 'client-portal') {
        window.location.hash = '#/client-portal';
        setRoute('client-portal');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Navigating to Landing Page or a specific section
      if (route !== 'landing') {
        window.location.hash = '#/';
        setRoute('landing');
        if (sectionId) {
          setTimeout(() => {
            document
              .getElementById(sectionId)
              ?.scrollIntoView({ behavior: 'smooth' });
          }, 60);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (sectionId) {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [route]
  );

  const handleSaveAnalysis = useCallback(
    (record: SavedAnalysis) => {
      const prevRecord = savedAnalyses.find((item) => item.id === record.id);
      const versioned = applyBriefVersioning(prevRecord, record, 'system');
      const exists = savedAnalyses.some((item) => item.id === record.id);
      const next = exists
        ? savedAnalyses.map((item) => (item.id === record.id ? versioned : item))
        : [versioned, ...savedAnalyses];
      setSavedAnalyses(next);
      saveAnalysesList(next); // local cache — never the source of truth in cloud mode

      // Cloud sync: owners upsert the whole document; clients submit through
      // the whitelist-merge endpoint. The authoritative response replaces
      // the local record so both sides converge on the same data.
      if (cloudMode && session) {
        const isOwner = session.role === 'workspace-owner';
        const pending = isOwner
          ? cloudSaveProject(versioned)
          : cloudClientAction(versioned.id, versioned);
        void pending.then((remote) => {
          if (remote) {
            setSavedAnalyses((prev) =>
              prev.map((item) => (item.id === remote.id ? remote : item))
            );
          }
        });
      }
    },
    [savedAnalyses, cloudMode, session]
  );

  const handleAnalysisCompleted = useCallback(
    (saved: SavedAnalysis) => {
      setReturnDraft(undefined);
      handleSaveAnalysis(saved);
      navigate('results', undefined, undefined, saved.id);
    },
    [handleSaveAnalysis, navigate]
  );

  const handleReturnToOriginalRequest = useCallback(
    (analysis: SavedAnalysis) => {
      setReturnDraft({
        projectName: analysis.projectName,
        projectCategory: analysis.projectCategory,
        originalRequest: analysis.rawRequest,
        optionalContext: analysis.optionalContext,
      });
      navigate('new-analysis');
    },
    [navigate]
  );

  const handleStartFreshAnalysis = useCallback(() => {
    setReturnDraft(undefined);
    navigate('new-analysis');
  }, [navigate]);

  const handleDeleteAnalysis = useCallback(
    (id: string) => {
      if (id === DEMO_PROJECT_ID) {
        dismissDemoProjectSeed();
      }
      if (cloudMode && session?.role === 'workspace-owner') {
        void cloudDeleteProject(id);
      }
      setSavedAnalyses((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveAnalysesList(next);
        return next;
      });
    },
    [cloudMode, session?.role]
  );

  const handleClearAllProjects = useCallback(() => {
    dismissDemoProjectSeed();
    if (cloudMode && session?.role === 'workspace-owner') {
      void cloudDeleteAllProjects();
    }
    setSavedAnalyses([]);
    saveAnalysesList([]);
  }, [cloudMode, session?.role]);

  const handleResetDemoProject = useCallback(() => {
    setSavedAnalyses((prev) => {
      const next = resetDemoProjectSeed(prev);
      saveAnalysesList(next);
      return next;
    });
  }, []);

  const handleSavePreferences = useCallback((prefs: WorkspacePreferences) => {
    setPreferences(prefs);
    saveWorkspacePreferences(prefs);
  }, []);

  const handleSignIn = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const result = await authLogin(email, password);
      if (!result.ok || !result.session) {
        return result;
      }
      setSession(result.session);
      window.location.hash = '#/dashboard';
      setRoute('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return result;
    },
    []
  );

  const handleClientSignIn = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const result = await authLoginClient(email, password);
      if (!result.ok || !result.session) {
        return result;
      }
      setSession(result.session);
      window.location.hash = '#/client-portal';
      setRoute('client-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return result;
    },
    []
  );

  const handleOwnerSignUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<LoginResult> => {
      const result = await signUpAccount(
        email,
        password,
        'workspace-owner',
        displayName
      );
      if (!result.ok || !result.session) return result;
      setSession(result.session);
      window.location.hash = '#/dashboard';
      setRoute('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return result;
    },
    []
  );

  const handleClientSignUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<LoginResult> => {
      const result = await signUpAccount(email, password, 'client', displayName);
      if (!result.ok || !result.session) return result;
      setSession(result.session);
      window.location.hash = '#/client-portal';
      setRoute('client-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return result;
    },
    []
  );

  const handleClientLogout = useCallback(() => {
    authLogout();
    setSession(null);
    window.location.hash = '#/client-signin';
    setRoute('client-signin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleClientShare = useCallback(
    (analysis: SavedAnalysis) => {
      const sharing = !analysis.sharedWithClient;
      let clientEmail: string | undefined;
      if (sharing) {
        if (cloudMode) {
          // Cloud mode: the client must be a registered account — ask for
          // their account email rather than guessing.
          const entered = window.prompt(
            'Enter the client account email to share this project with:',
            analysis.sharedClientEmail ?? ''
          );
          if (entered === null) return; // cancelled
          const trimmed = entered.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            window.alert('Please enter a valid client account email.');
            return;
          }
          clientEmail = trimmed;
        } else {
          clientEmail = 'client@briefready.demo';
        }
      }
      const now = new Date().toISOString();
      handleSaveAnalysis({
        ...analysis,
        sharedWithClient: sharing,
        sharedClientEmail: clientEmail,
        sharedAt: sharing ? now : analysis.sharedAt,
        activityLog: [
          ...(analysis.activityLog ?? []),
          {
            id: `act-${Date.now()}`,
            type: 'project-shared' as const,
            message: sharing
              ? 'Project shared with the client for review.'
              : 'Project unshared from the client portal.',
            at: now,
            actor: 'owner' as const,
          },
        ],
        updatedAt: now,
      });
    },
    [handleSaveAnalysis]
  );

  const handleLogout = useCallback(() => {
    authLogout();
    setSession(null);
    window.location.hash = '#/';
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeSavedAnalysis = activeProjectId
    ? savedAnalyses.find((item) => item.id === activeProjectId)
    : undefined;

  const isAuthenticated = session !== null;
  const isOwner = session?.role === 'workspace-owner';
  const isClient = session?.role === 'client';

  // One global assistant for every screen. Context is limited to data the
  // current session is authorised to see; visitors get public info only.
  const assistantRole: 'public' | 'workspace-owner' | 'client' = isOwner
    ? 'workspace-owner'
    : isClient
    ? 'client'
    : 'public';
  const sharedForClient =
    isClient && session
      ? savedAnalyses.filter(
          (a) =>
            a.sharedWithClient &&
            (a.sharedClientEmail ?? '').toLowerCase() ===
              session.email.toLowerCase()
        )
      : [];
  const assistantProject = isOwner
    ? savedAnalyses.find((a) => a.id === activeProjectId) ?? savedAnalyses[0]
    : isClient
    ? sharedForClient.find((a) => a.id === clientPortalProjectId) ??
      sharedForClient[0]
    : undefined;
  const floatingAssistant = (
    <FloatingAssistant role={assistantRole} project={assistantProject} />
  );

  // Keep the assistant's client context in sync with portal project switches.
  useEffect(() => {
    const onProjectChanged = (e: Event) => {
      setClientPortalProjectId((e as CustomEvent<string>).detail ?? null);
    };
    window.addEventListener('br-client-project-changed', onProjectChanged);
    return () =>
      window.removeEventListener('br-client-project-changed', onProjectChanged);
  }, []);

  // Role-aware redirects: keep each role inside its own portal.
  useEffect(() => {
    if (isClient && APP_SHELL_ROUTES.includes(route)) {
      window.location.hash = '#/client-portal';
      setRoute('client-portal');
      window.scrollTo({ top: 0 });
      return;
    }
    if (
      isOwner &&
      (route === 'client-portal' || route === 'client-signin')
    ) {
      window.location.hash = '#/dashboard';
      setRoute('dashboard');
      window.scrollTo({ top: 0 });
      return;
    }
    if (route === 'signin' && session) {
      const target = isClient ? '#/client-portal' : '#/dashboard';
      const nextRoute = isClient ? 'client-portal' : 'dashboard';
      window.location.hash = target;
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (route === 'client-signin' && isClient) {
      window.location.hash = '#/client-portal';
      setRoute('client-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [route, session, isClient, isOwner]);

  // Workspace-owner routes require the Workspace Owner role.
  if (APP_SHELL_ROUTES.includes(route) && !isOwner) {
    return (
      <>
        <SignInView
          onBackHome={() => navigate('landing')}
          onSignIn={handleSignIn}
          onSignUp={handleOwnerSignUp}
          onClientSignIn={() => navigate('client-signin')}
        />
        {floatingAssistant}
      </>
    );
  }

  if (APP_SHELL_ROUTES.includes(route)) {
    return (
      <>
      <DashboardShell
        activeRoute={route}
        onNavigate={(nextRoute) => {
          if (nextRoute === 'new-analysis') {
            handleStartFreshAnalysis();
          } else {
            navigate(nextRoute);
          }
        }}
        pageLabel={ROUTE_LABELS[route]}
        ownerName={preferences.ownerName}
        organizationName={preferences.organizationName}
        userEmail={session?.email}
        userRole={session?.role}
        onLogout={handleLogout}
      >
        {route === 'dashboard' && (
          <DashboardView
            analyses={savedAnalyses}
            onStartNewAnalysis={handleStartFreshAnalysis}
            onOpenAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onViewAllProjects={() => navigate('projects')}
          />
        )}

        {route === 'new-analysis' && (
          <NewAnalysisView
            defaultCategory={preferences.defaultProjectCategory}
            initialDraft={returnDraft}
            onAnalysisCompleted={handleAnalysisCompleted}
            onSaveDraft={handleSaveAnalysis}
            onViewDashboard={() => navigate('dashboard')}
          />
        )}

        {route === 'results' && (
          <AnalysisResultsView
            analysis={activeSavedAnalysis}
            onUpdateAnalysis={handleSaveAnalysis}
            onReturnToOriginalRequest={handleReturnToOriginalRequest}
            onOpenQuestionsPage={(id) =>
              navigate('questions', undefined, undefined, id)
            }
            onOpenBriefPage={(id) =>
              navigate('brief', undefined, undefined, id)
            }
            onOpenHistoryPage={(id) =>
              navigate('history', undefined, undefined, id)
            }
            onStartNewAnalysis={handleStartFreshAnalysis}
          />
        )}

        {route === 'questions' && (
          <ClarificationQuestionsView
            analysis={activeSavedAnalysis}
            onUpdateAnalysis={handleSaveAnalysis}
            onBackToResults={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onOpenBriefPage={(id) =>
              navigate('brief', undefined, undefined, id)
            }
            onStartNewAnalysis={handleStartFreshAnalysis}
          />
        )}

        {route === 'brief' && (
          <ProjectBriefView
            analysis={activeSavedAnalysis}
            onUpdateAnalysis={handleSaveAnalysis}
            onBackToAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onOpenHistoryPage={(id) =>
              navigate('history', undefined, undefined, id)
            }
            onStartNewAnalysis={handleStartFreshAnalysis}
          />
        )}

        {route === 'projects' && (
          <ProjectsView
            analyses={savedAnalyses}
            onStartNewAnalysis={handleStartFreshAnalysis}
            onOpenAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onDeleteAnalysis={handleDeleteAnalysis}
            onToggleClientShare={handleToggleClientShare}
          />
        )}

        {route === 'history' && (
          <HistoryView
            analyses={savedAnalyses}
            selectedProjectId={activeProjectId}
            onUpdateAnalysis={handleSaveAnalysis}
            onStartNewAnalysis={handleStartFreshAnalysis}
            onOpenAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onOpenQuestions={(id) =>
              navigate('questions', undefined, undefined, id)
            }
            onOpenBrief={(id) =>
              navigate('brief', undefined, undefined, id)
            }
          />
        )}

        {route === 'settings' && (
          <SettingsView
            preferences={preferences}
            savedCount={savedAnalyses.length}
            onSavePreferences={handleSavePreferences}
            onClearAllProjects={handleClearAllProjects}
            onResetDemoProject={handleResetDemoProject}
          />
        )}

        {route === 'support' && (
          <SupportView onStartNewAnalysis={handleStartFreshAnalysis} />
        )}

        {route === 'collaboration' && (
          <CollaborationView
            analyses={savedAnalyses}
            onUpdateAnalysis={handleSaveAnalysis}
            onOpenAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onOpenQuestions={(id) =>
              navigate('questions', undefined, undefined, id)
            }
            onOpenHistory={(id) =>
              navigate('history', undefined, undefined, id)
            }
          />
        )}

      </DashboardShell>
      {floatingAssistant}
      </>
    );
  }

  if (route === 'client-signin') {
    if (isClient) {
      return null;
    }
    return (
      <>
        <ClientSignInView
          onBackHome={() => navigate('landing')}
          onSignIn={handleClientSignIn}
          onSignUp={handleClientSignUp}
          onOwnerSignIn={() => navigate('signin')}
        />
        {floatingAssistant}
      </>
    );
  }

  if (route === 'client-portal') {
    if (!isClient || !session) {
      if (isOwner) {
        return null;
      }
      return (
        <>
          <ClientSignInView
            onBackHome={() => navigate('landing')}
            onSignIn={handleClientSignIn}
            onSignUp={handleClientSignUp}
            onOwnerSignIn={() => navigate('signin')}
          />
          {floatingAssistant}
        </>
      );
    }
    return (
      <>
        <ClientPortalView
          analyses={savedAnalyses}
          clientEmail={session.email}
          clientName={session.displayName}
          ownerName={preferences.ownerName}
          organizationName={preferences.organizationName}
          onUpdateAnalysis={handleSaveAnalysis}
          onLogout={handleClientLogout}
        />
        {floatingAssistant}
      </>
    );
  }

  if (route === 'signin') {
    if (isAuthenticated) {
      return null;
    }
    return (
      <>
        <SignInView
          onBackHome={() => navigate('landing')}
          onSignIn={handleSignIn}
          onSignUp={handleOwnerSignUp}
          onClientSignIn={() => navigate('client-signin')}
        />
        {floatingAssistant}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#18211F]">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        activeSection={activeSection}
        entrancePhase={heroEntrancePhase}
        isAuthenticated={isAuthenticated}
      />

      <main className="flex-1">
        <HeroSection
          onOpenWorkspace={handleStartFreshAnalysis}
          onSeeHowItWorks={() => navigate('landing', 'how-it-works')}
          onExploreNext={() => navigate('landing', 'product')}
          entrancePhase={heroEntrancePhase}
          onHeroReady={handleHeroReady}
          onEntranceComplete={handleEntranceComplete}
        />
        <ProblemSection />
        <HowItWorksSection onOpenWorkspace={handleStartFreshAnalysis} />
        <FeaturesSection />
        <ExampleAnalysisSection onStartAnalysis={handleStartFreshAnalysis} />
        <TargetUsersSection />
        <AboutAndCtaSection
          onOpenWorkspace={handleStartFreshAnalysis}
          onSeeExample={() => navigate('landing', 'example')}
        />
      </main>

      <Footer onNavigate={navigate} />
      {floatingAssistant}
    </div>
  );
}
