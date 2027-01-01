import React, { useEffect, useRef, useState } from 'react';
import { BrandMark } from './BrandMark';
import type { AppRoute } from '../types/brief';

export type HeroEntrancePhase = 'pending' | 'play' | 'done';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  activeSection?: string | null;
  entrancePhase?: HeroEntrancePhase;
  isAuthenticated?: boolean;
}

const NAV_LINKS = [
  { label: 'Product', sectionId: 'product' },
  { label: 'How It Works', sectionId: 'how-it-works' },
  { label: 'Features', sectionId: 'features' },
  { label: 'About', sectionId: 'about' },
];

const EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  activeSection = null,
  entrancePhase = 'done',
  isAuthenticated = false,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);
  const navLinkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const openWorkspaceBtnRef = useRef<HTMLButtonElement>(null);
  const getStartedBtnRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const hasAnimatedRef = useRef(false);

  const isLanding = currentRoute === 'landing';
  const showPendingClass = isLanding && entrancePhase === 'pending' && !hasAnimatedRef.current;

  useEffect(() => {
    if (!isLanding) {
      setIsScrolled(false);
      return;
    }

    const onScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isLanding]);

  // Close mobile menu on Escape or outside click, and focus first link when opened
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const rafId = window.requestAnimationFrame(() => {
      firstMobileLinkRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  // Close mobile menu if viewport widens past 650px
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 650px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Coordinated WAAPI entrance for cinematic landing header
  useEffect(() => {
    if (!isLanding || entrancePhase !== 'play' || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const animations: Animation[] = [];
    const pendingNodes: HTMLElement[] = [];
    const strokeCleanup: SVGPathElement[] = [];

    const runFadeUp = (
      el: HTMLElement | null,
      offsetY: number,
      duration: number,
      delay: number
    ) => {
      if (!el) return;
      pendingNodes.push(el);
      if (typeof el.animate !== 'function') {
        el.classList.remove('hero-pending-fade');
        return;
      }
      const anim = el.animate(
        [
          { opacity: 0, transform: `translate3d(0, ${offsetY}px, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        { duration, delay, easing: EASING, fill: 'both' }
      );
      animations.push(anim);
    };

    runFadeUp(logoRef.current, 10, 500, 0);

    // Animate BrandMark SVG strokes with stroke-dasharray / stroke-dashoffset
    if (logoRef.current) {
      const strokes = logoRef.current.querySelectorAll<SVGPathElement>(
        '[data-brand-stroke="true"]'
      );
      strokes.forEach((pathEl, index) => {
        const length = pathEl.getTotalLength();
        pathEl.style.strokeDasharray = `${length}`;
        pathEl.style.strokeDashoffset = `${length}`;
        strokeCleanup.push(pathEl);
        if (typeof pathEl.animate === 'function') {
          const anim = pathEl.animate(
            [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
            {
              duration: 580,
              delay: 80 + index * 65,
              easing: EASING,
              fill: 'both',
            }
          );
          animations.push(anim);
        } else {
          pathEl.style.strokeDasharray = '';
          pathEl.style.strokeDashoffset = '';
        }
      });
    }

    runFadeUp(desktopNavRef.current, 8, 700, 80);

    navLinkRefs.current.forEach((linkEl, idx) => {
      runFadeUp(linkEl, 6, 520, 120 + idx * 45);
    });

    runFadeUp(openWorkspaceBtnRef.current, 8, 560, 210);
    runFadeUp(getStartedBtnRef.current, 8, 600, 255);
    runFadeUp(mobileTriggerRef.current, 8, 600, 90);

    let cancelled = false;
    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (cancelled) return;
      pendingNodes.forEach((node) => node.classList.remove('hero-pending-fade'));
      strokeCleanup.forEach((pathEl) => {
        pathEl.style.strokeDasharray = '';
        pathEl.style.strokeDashoffset = '';
      });
      animations.forEach((anim) => anim.cancel());
    });

    return () => {
      cancelled = true;
    };
  }, [entrancePhase, isLanding]);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigate('landing', sectionId);
  };

  const handleRouteClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const handleGetStarted = () => {
    handleRouteClick(isAuthenticated ? 'dashboard' : 'signin');
  };

  if (!isLanding) {
    return (
      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#18211F]/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleRouteClick('landing');
            }}
            className="inline-flex items-center gap-2.5 text-[#18211F] font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] rounded-md"
          >
            <BrandMark className="w-7 h-7 shrink-0" />
            <span>BriefReady</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden min-[650px]:flex items-center gap-7 text-sm font-medium text-[#18211F]/75"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.sectionId}
                href={`#${item.sectionId}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.sectionId);
                }}
                className="hover:text-[#18211F] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#18211F]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] rounded-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden min-[650px]:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => handleRouteClick('signin')}
              className={`text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 px-2.5 py-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] cursor-pointer ${
                currentRoute === 'signin'
                  ? 'text-[#F06435]'
                  : 'text-[#18211F]/80 hover:text-[#18211F]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleGetStarted()}
              className="px-4 py-2 text-sm font-semibold text-[#F7F5F0] bg-[#18211F] hover:bg-[#24312E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] cursor-pointer"
            >
              Get Started
            </button>
          </div>

          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="min-[650px]:hidden w-11 h-11 inline-flex items-center justify-center rounded-full text-[#18211F] hover:bg-[#18211F]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435]"
          >
            <span className="relative w-5 h-4 flex flex-col justify-between">
              <span
                className={`block h-0.5 w-full bg-current rounded-full transition-all duration-200 origin-center ${
                  mobileMenuOpen ? 'translate-y-[7px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-0.5 w-full bg-current rounded-full transition-opacity duration-150 ${
                  mobileMenuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`block h-0.5 w-full bg-current rounded-full transition-all duration-200 origin-center ${
                  mobileMenuOpen ? '-translate-y-[7px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-nav-panel"
            className="min-[650px]:hidden border-t border-[#18211F]/10 bg-[#F7F5F0] px-4 py-4 space-y-3"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {NAV_LINKS.map((item, idx) => (
                <a
                  key={item.sectionId}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  href={`#${item.sectionId}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.sectionId);
                  }}
                  className="px-3 py-2.5 text-sm font-medium text-[#18211F] hover:bg-[#18211F]/5 rounded-lg transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="pt-3 border-t border-[#18211F]/10 flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleRouteClick('signin')}
                className="flex-1 py-2.5 px-4 text-sm font-medium text-[#18211F] border border-[#18211F]/15 rounded-lg hover:bg-white transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleGetStarted()}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-[#F7F5F0] bg-[#18211F] rounded-lg hover:bg-[#24312E] transition-colors cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-40 pointer-events-none"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-3.5 sm:pt-5 flex items-center justify-between gap-3 md:gap-6">
        {/* Top-Left Brand Pill */}
        <a
          ref={logoRef}
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleRouteClick('landing');
          }}
          className={`pointer-events-auto inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border backdrop-blur-md transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] ${
            isScrolled
              ? 'bg-[#101C19]/92 border-white/20 shadow-[0_10px_28px_rgba(0,0,0,0.38)]'
              : 'bg-[#081012]/68 border-white/14 shadow-[0_8px_24px_rgba(0,0,0,0.24)]'
          } hover:bg-[#12221E]/95 ${showPendingClass ? 'hero-pending-fade' : ''}`}
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="text-[15px] sm:text-base font-bold tracking-tight text-[#F7F5F0]">
            BriefReady
          </span>
        </a>

        {/* Desktop Navigation Pill + Actions (>= 650px) */}
        <div className="hidden min-[650px]:flex items-center gap-2.5 lg:gap-3.5 pointer-events-auto min-w-0">
          <nav
            ref={desktopNavRef}
            aria-label="Primary navigation"
            className={`flex items-center gap-1 md:gap-2 lg:gap-3 px-3 md:px-4 py-1.5 rounded-full border backdrop-blur-md transition-colors duration-200 ${
              isScrolled
                ? 'bg-[#101C19]/92 border-white/20 shadow-[0_10px_28px_rgba(0,0,0,0.38)]'
                : 'bg-[#081012]/68 border-white/14 shadow-[0_8px_24px_rgba(0,0,0,0.24)]'
            } ${showPendingClass ? 'hero-pending-fade' : ''}`}
          >
            {NAV_LINKS.map((item, idx) => {
              const isActive = activeSection === item.sectionId;
              return (
                <a
                  key={item.sectionId}
                  ref={(el) => {
                    navLinkRefs.current[idx] = el;
                  }}
                  href={`#${item.sectionId}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.sectionId);
                  }}
                  className={`group relative px-2.5 lg:px-3 py-1.5 text-xs md:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-200 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] ${
                    isActive
                      ? 'text-[#D6F36A]'
                      : 'text-[#F8F0DF]/90 hover:text-[#DDEBE3]'
                  } ${showPendingClass ? 'hero-pending-fade' : ''}`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-2.5 right-2.5 bottom-0.5 h-[2px] rounded-full transition-transform duration-200 ease-out origin-left ${
                      isActive
                        ? 'scale-x-100 bg-[#D6F36A]'
                        : 'scale-x-0 bg-[#86C7B2] group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 lg:gap-2.5 shrink-0">
            <button
              ref={openWorkspaceBtnRef}
              type="button"
              onClick={() => handleRouteClick('signin')}
              className={`px-3.5 py-2 rounded-full text-xs md:text-[13px] font-medium text-[#F8F0DF]/92 hover:text-[#DDEBE3] border backdrop-blur-md transition-all duration-200 hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] ${
                isScrolled
                  ? 'bg-[#101C19]/92 border-white/20 hover:bg-[#162723]'
                  : 'bg-[#081012]/64 border-white/14 hover:bg-[#0D1719]/85'
              } ${showPendingClass ? 'hero-pending-fade' : ''}`}
            >
              Sign In
            </button>

            <button
              ref={getStartedBtnRef}
              type="button"
              onClick={() => handleGetStarted()}
              className={`px-4 lg:px-5 py-2 rounded-full text-xs md:text-[13px] font-semibold text-[#18211F] bg-[#F8F0DF] hover:bg-[#DDEBE3] shadow-[0_8px_22px_rgba(0,0,0,0.3)] transition-all duration-200 hover:scale-[1.03] active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435] ${
                showPendingClass ? 'hero-pending-fade' : ''
              }`}
            >
              Get Started
            </button>
          </div>
        </div>

        {/* Mobile Menu Button (< 650px) */}
        <button
          ref={mobileTriggerRef}
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-panel"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className={`pointer-events-auto min-[650px]:hidden w-11 h-11 rounded-full border backdrop-blur-md flex items-center justify-center text-[#F8F0DF] transition-all duration-200 hover:bg-[#12221E]/95 hover:border-[#86C7B2]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] cursor-pointer ${
            isScrolled
              ? 'bg-[#101C19]/92 border-white/20 shadow-[0_10px_28px_rgba(0,0,0,0.38)]'
              : 'bg-[#081012]/70 border-white/16 shadow-[0_8px_24px_rgba(0,0,0,0.28)]'
          } ${showPendingClass ? 'hero-pending-fade' : ''}`}
        >
          <span className="relative w-4 h-3.5 flex flex-col justify-between">
            <span
              className={`block h-[1.75px] w-full bg-current rounded-full transition-all duration-200 origin-center ${
                mobileMenuOpen ? 'translate-y-[6px] rotate-45' : ''
              }`}
            />
            <span
              className={`block h-[1.75px] w-full bg-current rounded-full transition-opacity duration-150 ${
                mobileMenuOpen ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <span
              className={`block h-[1.75px] w-full bg-current rounded-full transition-all duration-200 origin-center ${
                mobileMenuOpen ? '-translate-y-[6px] -rotate-45' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {/* Mobile Navigation Panel (< 650px) */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="pointer-events-auto min-[650px]:hidden mx-4 mt-2.5 rounded-2xl border border-white/16 bg-[#070E10]/92 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-4 max-h-[calc(100dvh-5.5rem)] overflow-y-auto"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item, idx) => {
              const isActive = activeSection === item.sectionId;
              return (
                <a
                  key={item.sectionId}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  href={`#${item.sectionId}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.sectionId);
                  }}
                  className={`px-3.5 py-3 text-sm font-medium rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] ${
                    isActive
                      ? 'bg-[#2F7864]/25 text-[#DDEBE3]'
                      : 'text-[#F7F5F0]/90 hover:bg-white/8 hover:text-[#DDEBE3]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-3 pt-3 border-t border-white/12 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleRouteClick('signin')}
              className="flex-1 py-2.5 px-4 text-sm font-medium text-[#F7F5F0] border border-white/18 rounded-full hover:bg-white/8 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleGetStarted()}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-[#18211F] bg-[#F7F5F0] hover:bg-[#DDEBE3] rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06435]"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
