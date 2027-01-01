import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { HeroEntrancePhase } from './Navbar';

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261005_182346_a590ff3b-72e5-41ce-8f69-a8c823eaecaa.mp4';

const EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

const HEADLINE_LINES = [
  'Stop Guessing',
  'What Your Client',
  'Means.',
];

const DESCRIPTION_LINES = [
  'Turn incomplete project requests into structured briefs,',
  'identify decisions not provided and clarify expectations before development begins.',
];

interface HeroSectionProps {
  onOpenWorkspace: () => void;
  onSeeHowItWorks: () => void;
  onExploreNext: () => void;
  entrancePhase: HeroEntrancePhase;
  onHeroReady: () => void;
  onEntranceComplete: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenWorkspace,
  onSeeHowItWorks,
  onExploreNext,
  entrancePhase,
  onHeroReady,
  onEntranceComplete,
}) => {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoLayerRef = useRef<HTMLDivElement>(null);
  const contentParallaxRef = useRef<HTMLDivElement>(null);

  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const headlineLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const descLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const primaryCtaRef = useRef<HTMLButtonElement>(null);
  const secondaryCtaRef = useRef<HTMLButtonElement>(null);
  const indicatorsRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLButtonElement>(null);

  const readySignaledRef = useRef(false);
  const hasAnimatedRef = useRef(false);

  const showPendingClass = entrancePhase === 'pending' && !hasAnimatedRef.current;

  // Coordinate font readiness + video readiness with 3.5s failsafe
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || entrancePhase === 'done') {
      readySignaledRef.current = true;
      onHeroReady();
      return;
    }

    let settled = false;
    let fontsDone = false;
    let videoDone = false;

    const triggerIfReady = () => {
      if (settled || readySignaledRef.current) return;
      if (fontsDone && videoDone) {
        settled = true;
        readySignaledRef.current = true;
        onHeroReady();
      }
    };

    const failsafeTimer = window.setTimeout(() => {
      if (settled || readySignaledRef.current) return;
      settled = true;
      readySignaledRef.current = true;
      onHeroReady();
    }, 3500);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          fontsDone = true;
          triggerIfReady();
        })
        .catch(() => {
          fontsDone = true;
          triggerIfReady();
        });
    } else {
      fontsDone = true;
    }

    const videoEl = videoRef.current;
    if (!videoEl) {
      videoDone = true;
      triggerIfReady();
    } else {
      const markVideoReady = () => {
        setVideoReady(true);
        videoDone = true;
        triggerIfReady();
      };

      const markVideoError = () => {
        setVideoFailed(true);
        videoDone = true;
        triggerIfReady();
      };

      if (videoEl.readyState >= 2) {
        markVideoReady();
      } else {
        videoEl.addEventListener('loadeddata', markVideoReady, { once: true });
        videoEl.addEventListener('canplay', markVideoReady, { once: true });
        videoEl.addEventListener('error', markVideoError, { once: true });

        return () => {
          window.clearTimeout(failsafeTimer);
          videoEl.removeEventListener('loadeddata', markVideoReady);
          videoEl.removeEventListener('canplay', markVideoReady);
          videoEl.removeEventListener('error', markVideoError);
        };
      }
    }

    return () => {
      window.clearTimeout(failsafeTimer);
    };
  }, [entrancePhase, onHeroReady]);

  // Respect prefers-reduced-motion on background video playback
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = () => {
      if (mq.matches) {
        videoEl.pause();
      } else if (videoEl.paused && !videoFailed) {
        void videoEl.play().catch(() => {
          // Ignore autoplay restriction errors silently
        });
      }
    };

    syncPlayback();
    mq.addEventListener('change', syncPlayback);
    return () => mq.removeEventListener('change', syncPlayback);
  }, [videoFailed]);

  // Run coordinated WAAPI entrance timeline once
  useEffect(() => {
    if (entrancePhase !== 'play' || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const animations: Animation[] = [];
    const pendingFadeNodes: HTMLElement[] = [];
    const pendingLineNodes: HTMLElement[] = [];

    const runFadeUp = (
      el: HTMLElement | null,
      offsetY: number,
      duration: number,
      delay: number
    ) => {
      if (!el) return;
      pendingFadeNodes.push(el);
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

    // Eyebrow
    runFadeUp(eyebrowRef.current, 10, 650, 180);

    // Headline lines rising cleanly out of overflow-hidden wrappers
    headlineLineRefs.current.forEach((lineEl, idx) => {
      if (!lineEl) return;
      pendingLineNodes.push(lineEl);
      if (typeof lineEl.animate !== 'function') {
        lineEl.classList.remove('hero-pending-line');
        return;
      }
      const anim = lineEl.animate(
        [
          { transform: 'translate3d(0, 115%, 0)' },
          { transform: 'translate3d(0, 0%, 0)' },
        ],
        {
          duration: 1050,
          delay: 240 + idx * 90,
          easing: EASING,
          fill: 'both',
        }
      );
      animations.push(anim);
    });

    // Supporting description lines
    descLineRefs.current.forEach((lineEl, idx) => {
      runFadeUp(lineEl, 14, 800, 460 + idx * 75);
    });

    // Primary and Secondary CTAs
    runFadeUp(primaryCtaRef.current, 12, 800, 560);
    runFadeUp(secondaryCtaRef.current, 8, 600, 640);

    // Feature indicators + Scroll cue
    runFadeUp(indicatorsRef.current, 10, 650, 690);
    runFadeUp(scrollCueRef.current, 10, 700, 720);

    let cancelled = false;
    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (cancelled) return;
      pendingFadeNodes.forEach((node) => node.classList.remove('hero-pending-fade'));
      pendingLineNodes.forEach((node) => node.classList.remove('hero-pending-line'));
      animations.forEach((anim) => anim.cancel());
      onEntranceComplete();
    });

    return () => {
      cancelled = true;
    };
  }, [entrancePhase, onEntranceComplete]);

  // Subtle compositor-only scroll transition (respects prefers-reduced-motion)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let rafId = 0;

    const updateScrollMotion = () => {
      rafId = 0;
      const section = sectionRef.current;
      const content = contentParallaxRef.current;
      const videoLayer = videoLayerRef.current;
      if (!section || !content || !videoLayer) return;

      const heroHeight = section.offsetHeight || window.innerHeight;
      const scrollY = window.scrollY;
      const progress = Math.min(Math.max(scrollY / (heroHeight * 0.85), 0), 1);

      if (progress <= 0.002) {
        content.style.opacity = '';
        content.style.transform = '';
        content.style.filter = '';
        videoLayer.style.transform = '';
        return;
      }

      content.style.opacity = `${Math.max(1 - progress * 0.9, 0.1)}`;
      content.style.transform = `translate3d(0, ${-progress * 26}px, 0)`;
      content.style.filter = `blur(${(progress * 3).toFixed(2)}px)`;
      videoLayer.style.transform = `translate3d(0, ${progress * 20}px, 0) scale(${(
        1 +
        progress * 0.035
      ).toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollMotion);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (contentParallaxRef.current) {
        contentParallaxRef.current.style.opacity = '';
        contentParallaxRef.current.style.transform = '';
        contentParallaxRef.current.style.filter = '';
      }
      if (videoLayerRef.current) {
        videoLayerRef.current.style.transform = '';
      }
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="BriefReady introduction"
      className="relative min-h-screen h-[100dvh] w-full overflow-hidden bg-[#03080B] text-[#F7F5F0]"
    >
      {/* Background Video Layer */}
      <div
        ref={videoLayerRef}
        className="absolute inset-0 w-full h-full pointer-events-none will-change-transform"
        aria-hidden="true"
      >
        {!videoFailed && (
          <video
            ref={videoRef}
            src={HERO_VIDEO_URL}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-700 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Overlay Layer 1: Horizontal Left-to-Right Dark Charcoal Shade */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(3, 8, 11, 0.92) 0%, rgba(10, 18, 18, 0.72) 40%, rgba(10, 18, 18, 0.34) 70%, rgba(3, 8, 11, 0.56) 100%)',
        }}
      />

      {/* Overlay Layer 2: Vertical Top-to-Bottom Shade */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(3, 8, 11, 0.74) 0%, rgba(3, 8, 11, 0.16) 28%, rgba(3, 8, 11, 0.24) 58%, rgba(3, 8, 11, 0.92) 100%)',
        }}
      />

      {/* Overlay Layer 3: Bottom-Left Radial Shade behind Headline & Supporting Copy */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 18% 82%, rgba(3, 8, 11, 0.86) 0%, rgba(12, 21, 20, 0.48) 52%, transparent 82%)',
        }}
      />

      {/* Mobile Extra Contrast Scrim (< 768px) */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-0 pointer-events-none bg-[#03080B]/30"
      />

      {/* Foreground Content Grid */}
      <div
        ref={contentParallaxRef}
        className="relative z-10 h-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-24 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-12 lg:pb-14 flex flex-col justify-end hero-landscape-pad"
      >
        <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-10">
          {/* Bottom-Left Primary Hero Column */}
          <div className="max-w-3xl space-y-5 sm:space-y-6 hero-landscape-stack">
            <p
              ref={eyebrowRef}
              className={`text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] text-[#86C7B2] ${
                showPendingClass ? 'hero-pending-fade' : ''
              }`}
            >
              BRIEFREADY · AI REQUIREMENT INTELLIGENCE
            </p>

            <h1 className="hero-landscape-headline text-[clamp(2.2rem,5.2vw,4.5rem)] font-light sm:font-normal tracking-[-0.03em] leading-[1.04] text-[#F7F5F0]">
              {HEADLINE_LINES.map((line, idx) => (
                <span key={line} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                  <span
                    ref={(el) => {
                      headlineLineRefs.current[idx] = el;
                    }}
                    className={`block will-change-transform ${
                      showPendingClass ? 'hero-pending-line' : ''
                    }`}
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h1>

            <p className="max-w-[35rem] text-sm sm:text-base lg:text-[17px] leading-[1.6] text-[#F7F5F0]/84">
              {DESCRIPTION_LINES.map((line, idx) => (
                <span
                  key={line}
                  ref={(el) => {
                    descLineRefs.current[idx] = el;
                  }}
                  className={`inline sm:block ${
                    idx === 0 ? 'mr-1 sm:mr-0' : ''
                  } ${showPendingClass ? 'hero-pending-fade' : ''}`}
                >
                  {line}
                </span>
              ))}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5">
              <button
                ref={primaryCtaRef}
                type="button"
                onClick={onOpenWorkspace}
                className={`group inline-flex items-center justify-between sm:justify-start gap-3.5 pl-6 pr-2.5 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#F77346] rounded-full transition-all duration-200 shadow-[0_12px_30px_rgba(240,100,53,0.32)] hover:shadow-[0_16px_34px_rgba(240,100,53,0.42)] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  showPendingClass ? 'hero-pending-fade' : ''
                }`}
              >
                <span>Analyse a Project Request</span>
                <span
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full bg-[#18211F]/22 group-hover:bg-[#18211F]/42 flex items-center justify-center transition-colors duration-200"
                >
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </button>

              <button
                ref={secondaryCtaRef}
                type="button"
                onClick={onSeeHowItWorks}
                className={`inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-[#F7F5F0] bg-[#0B1416]/55 hover:bg-white/14 border border-white/20 hover:border-white/35 backdrop-blur-md rounded-full transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] ${
                  showPendingClass ? 'hero-pending-fade' : ''
                }`}
              >
                See How It Works
              </button>
            </div>

            {/* Compact Product Capabilities */}
            <div
              ref={indicatorsRef}
              className={`pt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs sm:text-[13px] text-[#DDEBE3]/78 ${
                showPendingClass ? 'hero-pending-fade' : ''
              }`}
            >
              <span>Evidence-linked findings</span>
              <span aria-hidden="true" className="text-white/30">
                |
              </span>
              <span>3-tier requirement classification</span>
              <span aria-hidden="true" className="text-white/30">
                |
              </span>
              <span>Client-ready clarification questions</span>
            </div>
          </div>

          {/* Bottom-Right Scroll Indicator */}
          <div className="flex justify-end shrink-0 pt-1 md:pt-0">
            <button
              ref={scrollCueRef}
              type="button"
              onClick={onExploreNext}
              aria-label="Scroll to explore Problem and Overview sections"
              className={`group inline-flex items-center gap-2.5 py-2 px-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#F7F5F0]/72 hover:text-[#DDEBE3] transition-colors duration-200 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DDEBE3] rounded-md ${
                showPendingClass ? 'hero-pending-fade' : ''
              }`}
            >
              <span>SCROLL TO EXPLORE</span>
              <ChevronDown className="w-4 h-4 briefready-scroll-chevron transition-colors duration-200 group-hover:text-[#86C7B2]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
