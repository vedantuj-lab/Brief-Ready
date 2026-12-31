import React, { useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FolderKanban,
  History,
  Settings,
  HelpCircle,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { AppRoute } from '../types/brief';

interface DashboardShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  pageLabel: string;
  ownerName?: string;
  organizationName?: string;
  children: React.ReactNode;
}

interface SidebarNavItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV_ITEMS: SidebarNavItem[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'new-analysis', label: 'New Analysis', icon: FilePlus2 },
  { route: 'projects', label: 'My Projects', icon: FolderKanban },
  { route: 'history', label: 'Requirement History', icon: History },
];

const SECONDARY_NAV_ITEMS: SidebarNavItem[] = [
  { route: 'settings', label: 'Settings', icon: Settings },
  { route: 'support', label: 'Help & Support', icon: HelpCircle },
];

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activeRoute,
  onNavigate,
  pageLabel,
  ownerName,
  organizationName,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectRoute = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#18211F]/10">
      {/* Sidebar Brand Zone */}
      <div className="h-16 px-5 border-b border-[#18211F]/10 flex items-center justify-between shrink-0">
        <a
          href="#/dashboard"
          onClick={(e) => {
            e.preventDefault();
            handleSelectRoute('dashboard');
          }}
          className="inline-flex items-center gap-2.5 text-[#18211F] font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] rounded-md"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span>BriefReady</span>
        </a>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-[#18211F]/70 hover:text-[#18211F] hover:bg-[#18211F]/5"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-5 flex flex-col justify-between gap-6">
        <nav aria-label="Workspace navigation" className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelectRoute(item.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] ${
                  isActive
                    ? 'bg-[#18211F] text-[#F7F5F0] font-semibold'
                    : 'text-[#18211F]/75 hover:text-[#18211F] hover:bg-[#F7F5F0]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#F06435]' : 'text-[#18211F]/55'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 pt-4 border-t border-[#18211F]/10">
          <nav aria-label="Workspace settings and support" className="space-y-1">
            {SECONDARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleSelectRoute(item.route)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] ${
                    isActive
                      ? 'bg-[#18211F] text-[#F7F5F0] font-semibold'
                      : 'text-[#18211F]/75 hover:text-[#18211F] hover:bg-[#F7F5F0]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#F06435]' : 'text-[#18211F]/55'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#18211F]/10 space-y-2">
            <button
              type="button"
              onClick={() => handleSelectRoute('settings')}
              className="w-full text-left px-3 py-2 rounded-lg bg-[#FAF9F6] hover:bg-[#F7F5F0] border border-[#18211F]/8 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-[#18211F] truncate">
                {ownerName?.trim() || 'Workspace Lead'}
              </div>
              <div className="text-[11px] text-[#18211F]/55 truncate">
                {organizationName?.trim() || 'Configure team profile'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRoute('landing')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#18211F]/65 hover:text-[#18211F] hover:bg-[#F7F5F0] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Back to Website</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#18211F] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#18211F]/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-xl">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Application Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual App Top Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#18211F]/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#18211F] hover:bg-[#18211F]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#18211F]/50 hidden sm:inline">
                BriefReady
              </span>
              <span className="text-[#18211F]/35 hidden sm:inline">/</span>
              <span className="font-semibold text-[#18211F] truncate">
                {pageLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => onNavigate('new-analysis')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18211F]"
              >
                Start New Analysis
              </button>
            )}
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
};
