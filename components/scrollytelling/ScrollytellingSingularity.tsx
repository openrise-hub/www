'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { View, PerspectiveCamera } from '@react-three/drei';
import { useIsCompactViewport } from '@/lib/compactViewport';
import { prefetchHelvetikerFont } from '@/lib/fontCache';
import { usePrefersReducedMotion } from '@/lib/reducedMotion';
import { setViewVisible } from '@/lib/webglViewport';
import { useWebGLStatus } from '@/components/ui/GlobalCanvas';
import LogoBlackHole, { ScrollData } from './LogoBlackHole';
import Hero3DHeadline from './Hero3DHeadline';
import WordboxPillars from './WordboxPillars';
import ProjectConstellation from './ProjectConstellation';
import EcosystemHub from './EcosystemHub';
import { GithubIcon, LinkedinIcon } from '@/components/ui';
import { siteConfig } from '@/lib';
import type { OpenriseProject } from '@/lib/projects';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  prefetchHelvetikerFont();
}

const STAGES = [
  { id: 'start', label: '01 OVERVIEW', hudLabel: 'OVERVIEW' },
  { id: 'pillars', label: '02 PRINCIPLES', hudLabel: 'PRINCIPLES' },
  { id: 'core', label: '03 MISSION', hudLabel: 'MISSION' },
  { id: 'constellation', label: '04 REPOSITORIES', hudLabel: 'REPOSITORIES' },
  { id: 'community', label: '05 COMMUNITY', hudLabel: 'COMMUNITY' },
  { id: 'explore', label: '06 CHANNELS', hudLabel: 'CHANNELS' },
];

interface ScrollytellingSingularityProps {
  featuredProjects: OpenriseProject[];
  allProjects: OpenriseProject[];
}

export default function ScrollytellingSingularity({
  featuredProjects,
  allProjects,
}: ScrollytellingSingularityProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStageRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);
  const [isSingularityVisible, setIsSingularityVisible] = useState(true);
  const lenisRef = useRef<Lenis | null>(null);
  const isCompact = useIsCompactViewport();
  const reducedMotion = usePrefersReducedMotion();
  const { available: webglAvailable } = useWebGLStatus();

  const scrollDataRef = useRef<ScrollData>({
    progress: 0,
    activeStage: 0,
    heroDissolve: 0,
    finaleDive: 0,
  });

  const hudStageRef = useRef<HTMLSpanElement>(null);
  const hudProgressRef = useRef<HTMLSpanElement>(null);
  const hudBarRef = useRef<HTMLDivElement>(null);

  const scrollToStage = useCallback((stageIdx: number) => {
    if (isCompact) {
      const idMap = ['start', 'about', 'mission', 'constellation', 'community', 'channels'];
      const el = document.getElementById(idMap[stageIdx] ?? 'start');
      el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      return;
    }
    if (!containerRef.current) return;
    const totalScroll = STAGES.length * window.innerHeight;
    const stageFraction = stageIdx === 0 ? 0 : (stageIdx + 0.35) / STAGES.length;
    const targetY = containerRef.current.offsetTop + stageFraction * totalScroll;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.4 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'auto' });
    }
  }, [isCompact, reducedMotion]);

  const navigateTo = useCallback((rawTarget: string) => {
    const target = rawTarget.replace('#', '').toLowerCase();
    if (!target) return;

    if (isCompact) {
      let id = target;
      if (target === 'about' || target === 'pillars') id = 'about';
      else if (target === 'projects' || target === 'constellation' || target === 'repositories') id = 'constellation';
      else if (target === 'community') id = 'community';
      else if (target === 'explore' || target === 'hub' || target === 'channels') id = 'channels';
      else if (target === 'start' || target === 'core' || target === 'home') id = 'start';
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      return;
    }

    if (target === 'about' || target === 'pillars') {
      scrollToStage(1);
    } else if (target === 'projects' || target === 'constellation' || target === 'repositories') {
      scrollToStage(3);
    } else if (target === 'community') {
      scrollToStage(4);
    } else if (target === 'explore' || target === 'hub') {
      scrollToStage(5);
    } else if (target === 'start' || target === 'core' || target === 'home') {
      scrollToStage(0);
    } else if (target === 'blog' || target === 'contact') {
      const el = document.getElementById(target);
      if (el) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(el, { duration: 1.4 });
        } else {
          el.scrollIntoView({ behavior: 'auto' });
        }
      }
    }
  }, [isCompact, reducedMotion, scrollToStage]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setViewVisible('singularity', true);
      return () => {
        setViewVisible('singularity', false);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setIsSingularityVisible(visible);
        setViewVisible('singularity', visible);
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      setViewVisible('singularity', false);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let lenis: Lenis | null = null;
    let tickerUpdate: ((time: number) => void) | null = null;

    if (!isCompact && !reducedMotion) {
      lenis = new Lenis({
        duration: 1.6,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      tickerUpdate = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerUpdate);
      gsap.ticker.lagSmoothing(0);
    }

    const handleCustomNav = (e: Event) => {
      const ce = e as CustomEvent<{ target: string }>;
      if (ce.detail?.target) {
        navigateTo(ce.detail.target);
      }
    };
    window.addEventListener('openrise-nav', handleCustomNav);

    const handleHash = () => {
      navigateTo(window.location.hash);
    };
    window.addEventListener('hashchange', handleHash);
    const hashTimer = window.location.hash ? window.setTimeout(handleHash, 300) : null;

    const ctx = gsap.context(() => {
      if (isCompact) {
        scrollDataRef.current.activeStage = 0;
        scrollDataRef.current.finaleDive = 0;
        const heroEl = document.getElementById('start');
        if (heroEl) {
          ScrollTrigger.create({
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            onUpdate: (self) => {
              scrollDataRef.current.progress = self.progress;
              scrollDataRef.current.heroDissolve = self.progress;
            },
          });
        }
        return;
      }

      const totalStages = STAGES.length;

      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;

          const stageIndex = Math.min(
            totalStages - 1,
            Math.floor(p * totalStages)
          );

          scrollDataRef.current.progress = p;
          scrollDataRef.current.activeStage = stageIndex;

          const heroRange = 1 / totalStages;
          const hp = Math.min(1, Math.max(0, p / heroRange));
          scrollDataRef.current.heroDissolve = hp;

          const finaleStart = 0.82;
          if (p >= finaleStart) {
            const dp = (p - finaleStart) / (1 - finaleStart);
            scrollDataRef.current.finaleDive = Math.min(1, Math.max(0, dp));
          } else {
            scrollDataRef.current.finaleDive = 0;
          }

          if (hudProgressRef.current) {
            hudProgressRef.current.textContent = p.toFixed(3);
          }
          if (hudBarRef.current) {
            hudBarRef.current.style.setProperty('--sing-p', String(p));
          }

          if (stageIndex !== activeStageRef.current) {
            activeStageRef.current = stageIndex;
            setActiveStage(stageIndex);
            if (hudStageRef.current) {
              hudStageRef.current.textContent = `${String(stageIndex + 1).padStart(2, '0')} ${STAGES[stageIndex]?.hudLabel}`;
            }
          }
        },
      });
    }, containerRef);

    return () => {
      if (hashTimer !== null) {
        window.clearTimeout(hashTimer);
      }
      ctx.revert();
      if (tickerUpdate) {
        gsap.ticker.remove(tickerUpdate);
      }
      if (lenis) {
        lenis.destroy();
      }
      lenisRef.current = null;
      window.removeEventListener('openrise-nav', handleCustomNav);
      window.removeEventListener('hashchange', handleHash);
    };
  }, [isCompact, navigateTo, reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="sing-root relative w-full"
      style={isCompact ? undefined : { height: `${(STAGES.length + 1) * 100}vh` }}
    >
      <div className="sing-sticky-frame">
        <div className="sing-canvas-layer">
          <div className="absolute inset-0 z-0 pointer-events-none">
            {webglAvailable && (
              <View visible={isSingularityVisible} className="w-full h-full">
                <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={35} />
                <LogoBlackHole scrollDataRef={scrollDataRef} />
                <Hero3DHeadline scrollDataRef={scrollDataRef} />
              </View>
            )}
          </div>

          <div className="sing-vignette" />
          <div className="sing-scanlines" />
        </div>

        <div className="sing-hud" aria-hidden="true">
          <div className="sing-hud-row">
            <span className="sing-hud-key">STAGE</span>
            <span ref={hudStageRef} className="sing-hud-val">
              01 {STAGES[0]?.hudLabel}
            </span>
          </div>
          <div className="sing-hud-row">
            <span className="sing-hud-key">PROGRESS</span>
            <span ref={hudProgressRef} className="sing-hud-val">
              0.000
            </span>
          </div>
          <div
            ref={hudBarRef}
            className="sing-hud-bar"
            style={{ '--sing-p': 0 } as React.CSSProperties}
          />
        </div>

        <nav className="h2-side" aria-label="Sections">
          {STAGES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`h2-side-item ${activeStage === idx ? 'is-active' : ''}`}
              onClick={() => scrollToStage(idx)}
            >
              <span className="h2-side-tick" />
              <span className="h2-side-label">{s.label}</span>
            </button>
          ))}
        </nav>

        <div className="sing-beats">
          <div
            id="start"
            className={`sing-beat sing-beat--hero ${
              activeStage === 0 ? 'is-active' : ''
            }`}
          >
            <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center">
              <span className="sing-kicker relative z-10 !mb-0">Open Source Collective</span>

              <div
                id="hero-3d-slot"
                className="relative w-full max-w-3xl flex items-center justify-center pointer-events-none select-none"
                style={{
                  height: 'clamp(140px, 20vw, 190px)',
                  marginTop: 'clamp(0.5rem, 1.5vh, 1rem)',
                  marginBottom: 'clamp(0.75rem, 2vh, 1.25rem)',
                }}
              >
                <h1
                  className={
                    webglAvailable
                      ? 'sr-only'
                      : 'sing-h sing-h--hero text-center text-foreground'
                  }
                >
                  Build Useful Tools.{' '}
                  <span className="g">Ship</span> Open Source.
                </h1>
              </div>

              <p className="sing-sub relative z-10 text-center mx-auto max-w-2xl text-[#fcf7f8] !font-bold text-base sm:text-lg md:text-xl leading-relaxed drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] !mt-0">
                {siteConfig.description}
              </p>
              <div className="sing-cta-row relative z-10 mt-6 sm:mt-7">
                <button
                  type="button"
                  onClick={() => scrollToStage(3)}
                  className="sing-cta sing-cta--primary cursor-target"
                >
                  Browse repositories
                </button>
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sing-cta sing-cta--ghost cursor-target"
                >
                  Open GitHub
                </a>
              </div>
            </div>
          </div>

          <div
            id="about"
            className={`sing-beat ${
              activeStage === 1 ? 'is-active' : ''
            }`}
          >
            <div className="sing-section-header">
              <h2 className="sing-h text-2xl md:text-3xl">Three Principles of Openrise</h2>
            </div>
            <WordboxPillars isActive={isCompact || activeStage === 1} />
            <div className="sing-pillars-note">
              <p className="text-xs sm:text-sm font-mono text-[#b8c4cc]">
                Every repository, RFC, and pull request is public on GitHub.
              </p>
            </div>
          </div>

          <div
            id="mission"
            className={`sing-beat sing-beat--split-left ${
              activeStage === 2 ? 'is-active' : ''
            }`}
          >
            <div className="sing-col">
              <h2 className="sing-h mb-6">
                Code reviews that train engineers
              </h2>
              <p className="sing-sub">
                We build TypeScript, Go, and WebGL tools while pairing newer contributors with maintainers on RFCs, pull requests, and releases.
              </p>
              <div className="sing-cta-row">
                <a
                  href={siteConfig.links.discussions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sing-cta sing-cta--primary cursor-target"
                >
                  Open GitHub Discussions
                </a>
              </div>
            </div>
          </div>

          <div
            id="constellation"
            className={`sing-beat ${
              activeStage === 3 ? 'is-active' : ''
            }`}
          >
            <div className="sing-section-header">
              <h2 className="sing-h text-2xl md:text-3xl">Active Repositories</h2>
            </div>
            <ProjectConstellation
              featuredProjects={featuredProjects}
              allProjects={allProjects}
              isActive={isCompact || activeStage === 3}
            />
          </div>

          <div
            id="community"
            className={`sing-beat sing-beat--split-right ${
              activeStage === 4 ? 'is-active' : ''
            }`}
          >
            <div className="sing-col ml-auto">
              <h2 className="sing-h mb-4">
                Contribute to active repositories
              </h2>
              <p className="sing-sub mb-8">
                Pick an open issue, propose an RFC, or review a pull request with Openrise maintainers.
              </p>

              <div className="sing-cta-row">
                <a
                  href={siteConfig.links.discussions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sing-cta sing-cta--primary cursor-target"
                >
                  <GithubIcon className="w-4 h-4" aria-hidden="true" />
                  <span>GitHub Discussions</span>
                </a>
                <a
                  href={siteConfig.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sing-cta sing-cta--ghost cursor-target"
                >
                  <LinkedinIcon className="w-4 h-4" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </div>

          <div
            id="channels"
            className={`sing-beat ${
              activeStage === 5 ? 'is-active' : ''
            }`}
          >
            <div className="sing-section-header">
              <h2 className="sing-h text-2xl md:text-3xl mb-1">Channels and Maintainers</h2>
            </div>
            <EcosystemHub isActive={isCompact || activeStage === 5} />
          </div>
        </div>
      </div>
    </div>
  );
}
