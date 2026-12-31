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
import { WorkspaceView } from './components/WorkspaceView';
import { NewAnalysisView } from './components/NewAnalysisView';
import type { AnalysisDraftInput } from './components/NewAnalysisView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { ClarificationQuestionsView } from './components/ClarificationQuestionsView';
import { ProjectBriefView } from './components/ProjectBriefView';
import { SignInView } from './components/SignInView';
import { DashboardShell } from './components/DashboardShell';
import { DashboardView } from './components/DashboardView';
import { ProjectsView } from './components/ProjectsView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { SupportView } from './components/SupportView';
import {
  loadSavedAnalyses,
  loadWorkspacePreferences,
  saveAnalysesList,
  saveWorkspacePreferences,
} from './data/storage';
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
  'workspace',
  'projects',
  'history',
  'settings',
  'support',
];

const ROUTE_LABELS: Record<AppRoute, string> = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  'new-analysis': 'New Analysis',
  results: 'Requirement Analysis',
  questions: 'Client Clarification Questions',
  brief: 'Project Brief',
  workspace: 'Reference Walkthrough',
  projects: 'My Projects',
  history: 'Requirement History',
  settings: 'Settings',
  support: 'Help & Support',
  signin: 'Sign In',
};

function parseHashRoute(): {
  route: AppRoute;
  exampleId?: string;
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
  if (hash.startsWith('#/workspace')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    return {
      route: 'workspace',
      exampleId: params.get('example') || undefined,
      projectId: params.get('project') || undefined,
    };
  }
  if (hash.startsWith('#/signin')) {
    return { route: 'signin' };
  }
  return { route: 'landing' };
}

export default function App() {
  const initial = parseHashRoute();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [workspaceExampleId, setWorkspaceExampleId] = useState<
    string | undefined
  >(initial.exampleId);
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(
    initial.projectId
  );
  const [returnDraft, setReturnDraft] = useState<
    AnalysisDraftInput | undefined
  >(undefined);

  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>(() =>
    loadSavedAnalyses()
  );
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() =>
    loadWorkspacePreferences()
  );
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
      setWorkspaceExampleId(next.exampleId);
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

      if (targetRoute === 'workspace') {
        setWorkspaceExampleId(exampleId);
        setActiveProjectId(projectId);
        if (projectId) {
          window.location.hash = `#/workspace?project=${encodeURIComponent(projectId)}`;
        } else if (exampleId) {
          window.location.hash = `#/workspace?example=${encodeURIComponent(exampleId)}`;
        } else {
          window.location.hash = '#/workspace';
        }
        setRoute('workspace');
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

      if (targetRoute === 'signin') {
        window.location.hash = '#/signin';
        setRoute('signin');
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

  const handleSaveAnalysis = useCallback((record: SavedAnalysis) => {
    setSavedAnalyses((prev) => {
      const exists = prev.some((item) => item.id === record.id);
      const next = exists
        ? prev.map((item) => (item.id === record.id ? record : item))
        : [record, ...prev];
      saveAnalysesList(next);
      return next;
    });
  }, []);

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

  const handleDeleteAnalysis = useCallback((id: string) => {
    setSavedAnalyses((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveAnalysesList(next);
      return next;
    });
  }, []);

  const handleClearAllProjects = useCallback(() => {
    setSavedAnalyses([]);
    saveAnalysesList([]);
  }, []);

  const handleSavePreferences = useCallback((prefs: WorkspacePreferences) => {
    setPreferences(prefs);
    saveWorkspacePreferences(prefs);
  }, []);

  const activeSavedAnalysis = activeProjectId
    ? savedAnalyses.find((item) => item.id === activeProjectId)
    : undefined;

  if (APP_SHELL_ROUTES.includes(route)) {
    return (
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
      >
        {route === 'dashboard' && (
          <DashboardView
            analyses={savedAnalyses}
            onStartNewAnalysis={handleStartFreshAnalysis}
            onOpenAnalysis={(id) =>
              navigate('results', undefined, undefined, id)
            }
            onOpenExampleWalkthrough={() =>
              navigate('workspace', undefined, 'modern-website')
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
            onOpenExampleWalkthrough={() =>
              navigate('workspace', undefined, 'modern-website')
            }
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

        {route === 'workspace' && (
          <WorkspaceView
            initialExampleId={workspaceExampleId}
            initialSavedAnalysis={activeSavedAnalysis}
            defaultCategory={preferences.defaultProjectCategory}
            onSaveAnalysis={handleSaveAnalysis}
            onViewDashboard={() => navigate('dashboard')}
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
          />
        )}

        {route === 'support' && (
          <SupportView onStartNewAnalysis={handleStartFreshAnalysis} />
        )}
      </DashboardShell>
    );
  }

  if (route === 'signin') {
    return (
      <SignInView
        onBackHome={() => navigate('landing')}
        onOpenWorkspace={() => navigate('dashboard')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#18211F]">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        activeSection={activeSection}
        entrancePhase={heroEntrancePhase}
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
        <ExampleAnalysisSection
          onOpenExampleInWorkspace={(exampleId) =>
            navigate('workspace', undefined, exampleId)
          }
        />
        <TargetUsersSection />
        <AboutAndCtaSection
          onOpenWorkspace={handleStartFreshAnalysis}
          onSeeExample={() => navigate('landing', 'example')}
        />
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
