import React, { useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FolderKanban,
  History,
  Settings,
  HelpCircle,
  MessagesSquare,
  Menu,
  X,
  ArrowLeft,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { AppRoute } from '../types/brief';
import { getWorkspaceTheme, themeToCssVars } from '../theme/workspaceTheme';

interface DashboardShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  pageLabel: string;
  ownerName?: string;
  organizationName?: string;
  userEmail?: string;
  userRole?: string;
  onLogout?: () => void;
  children: React.ReactNode;
}

interface SidebarNavItem {
  route: AppRoute;
  label: string;
  icon: LucideIcon;
  /** Colour used for the icon and the active-state gradient accent. */
  accent: string;
  activeGradient: string;
}

const PRIMARY_NAV_ITEMS: SidebarNavItem[] = [
  {
    route: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    accent: '#F06435',
    activeGradient: 'linear-gradient(120deg, #45213F 0%, #6B3560 55%, #F06435 130%)',
  },
  {
    route: 'new-analysis',
    label: 'New Analysis',
    icon: FilePlus2,
    accent: '#31C5B0',
    activeGradient: 'linear-gradient(120deg, #3449C8 0%, #3E63D8 55%, #31C5B0 135%)',
  },
  {
    route: 'projects',
    label: 'My Projects',
    icon: FolderKanban,
    accent: '#B9A7F5',
    activeGradient: 'linear-gradient(120deg, #6847C9 0%, #7B5BD6 55%, #268C86 140%)',
  },
  {
    route: 'history',
    label: 'Requirement History',
    icon: History,
    accent: '#83C9EA',
    activeGradient: 'linear-gradient(120deg, #29336E 0%, #3A4A8F 55%, #F07870 145%)',
  },
  {
    route: 'collaboration',
    label: 'Collaboration',
    icon: MessagesSquare,
    accent: '#4FAE8E',
    activeGradient: 'linear-gradient(120deg, #286653 0%, #1E7A55 55%, #C86B48 140%)',
  },
];

const SECONDARY_NAV_ITEMS: SidebarNavItem[] = [
  {
    route: 'settings',
    label: 'Settings',
    icon: Settings,
    accent: '#D9A05B',
    activeGradient: 'linear-gradient(120deg, #C86B48 0%, #D98A5F 55%, #7D9651 140%)',
  },
  {
    route: 'support',
    label: 'Help & Support',
    icon: HelpCircle,
    accent: '#E5B94F',
    activeGradient: 'linear-gradient(120deg, #176B65 0%, #1E8578 55%, #E5B94F 145%)',
  },
];

const SIDEBAR_BG =
  'linear-gradient(178deg, #2A1530 0%, #35203B 52%, #1D1020 100%)';

function NavButton({
  item,
  isActive,
  onSelect,
}: {
  item: SidebarNavItem;
  isActive: boolean;
  onSelect: (route: AppRoute) => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={() => onSelect(item.route)}
      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B9A7F5] ${
        isActive
          ? 'text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]'
          : 'text-[#F5E9D8]/72 hover:text-[#F5E9D8] hover:bg-white/[0.07]'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-xl"
          style={{ background: item.activeGradient }}
        />
      )}
      <Icon
        className="relative z-10 w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110"
        style={{ color: isActive ? '#FFFFFF' : item.accent }}
      />
      <span className="relative z-10">{item.label}</span>
      {isActive && (
        <span
          aria-hidden="true"
          className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-white/90"
        />
      )}
    </button>
  );
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activeRoute,
  onNavigate,
  pageLabel,
  ownerName,
  organizationName,
  userEmail,
  userRole,
  onLogout,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const theme = getWorkspaceTheme(activeRoute);

  const handleSelectRoute = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  const renderNavContent = () => (
    <div
      className="flex flex-col h-full text-[#F5E9D8]"
      style={{ background: SIDEBAR_BG }}
    >
      {/* Sidebar Brand Zone */}
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between shrink-0">
        <a
          href="#/dashboard"
          onClick={(e) => {
            e.preventDefault();
            handleSelectRoute('dashboard');
          }}
          className="inline-flex items-center gap-2.5 font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B9A7F5] rounded-md"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span>BriefReady</span>
        </a>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-[#F5E9D8]/70 hover:text-[#F5E9D8] hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-5 flex flex-col justify-between gap-6">
        <nav aria-label="Workspace navigation" className="space-y-1.5">
          <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5E9D8]/40">
            Workspace
          </p>
          {PRIMARY_NAV_ITEMS.map((item) => (
            <NavButton
              key={item.route}
              item={item}
              isActive={activeRoute === item.route}
              onSelect={handleSelectRoute}
            />
          ))}
        </nav>

        <div className="space-y-4 pt-4 border-t border-white/10">
          <nav
            aria-label="Workspace settings and support"
            className="space-y-1.5"
          >
            <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5E9D8]/40">
              System
            </p>
            {SECONDARY_NAV_ITEMS.map((item) => (
              <NavButton
                key={item.route}
                item={item}
                isActive={activeRoute === item.route}
                onSelect={handleSelectRoute}
              />
            ))}
          </nav>

          <div className="space-y-2">
            <div className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10">
              <div className="text-xs font-semibold text-[#F5E9D8] truncate">
                {ownerName?.trim() || userEmail || 'Workspace Lead'}
              </div>
              <div className="text-[11px] text-[#F5E9D8]/55 truncate">
                {organizationName?.trim() ||
                  (userRole === 'workspace-owner'
                    ? 'Workspace Owner'
                    : 'Configure team profile')}
              </div>
              {userEmail && (
                <div className="text-[11px] text-[#F5E9D8]/45 truncate">
                  {userEmail}
                </div>
              )}
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#F5E9D8]/65 hover:text-[#F28B82] hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Log Out</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelectRoute('landing')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#F5E9D8]/65 hover:text-[#F5E9D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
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
    <div className="min-h-screen flex bg-[#1D1020]">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Application Viewport */}
      <div
        className="flex-1 min-w-0 flex flex-col"
        style={themeToCssVars(theme) as React.CSSProperties}
      >
        {/* Contextual App Top Bar — plum to charcoal */}
        <header
          className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-white/10"
          style={{
            background:
              'linear-gradient(100deg, rgba(42,21,48,0.94) 0%, rgba(69,33,63,0.9) 55%, rgba(24,33,31,0.88) 100%)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#F5E9D8] hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B9A7F5]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 text-sm min-w-0">
              <span className="text-[#F5E9D8]/60 hidden sm:inline">
                BriefReady
              </span>
              <span className="text-[#F5E9D8]/35 hidden sm:inline">/</span>
              <span className="font-semibold text-[#F5E9D8] truncate">
                {pageLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => onNavigate('new-analysis')}
                className="px-3.5 py-2 text-xs font-semibold text-[#18211F] rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5E9D8] hover:brightness-110 active:scale-[0.98]"
                style={{
                  background:
                    'linear-gradient(120deg, #F06435 0%, #F28B82 100%)',
                  boxShadow: '0 8px 20px -8px rgba(240,100,53,0.7)',
                }}
              >
                Start New Analysis
              </button>
            )}
          </div>
        </header>

        <main
          className="flex-1"
          style={{ background: 'var(--ws-bg, #F7F5F0)' }}
        >
          {children}
        </main>
      </div>
    </div>
  );
};
