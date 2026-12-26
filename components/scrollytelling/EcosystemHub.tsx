'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { FileTextIcon, GithubIcon, LinkedinIcon, MailIcon } from '@/components/ui';
import { siteConfig } from '@/lib';
import { useIsCompactViewport } from '@/lib/compactViewport';
import { usePrefersReducedMotion } from '@/lib/reducedMotion';

interface HubCardData {
  id: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isExternal?: boolean;
}

const LEFT_CARDS: HubCardData[] = [
  {
    id: 'github',
    title: 'GitHub Organization',
    desc: 'Browse active repositories, inspect commits, and open pull requests.',
    cta: 'Browse repositories',
    href: siteConfig.links.github,
    icon: GithubIcon,
    isExternal: true,
  },
  {
    id: 'discussions',
    title: 'GitHub Discussions',
    desc: 'Review architectural RFCs, propose features, and ask maintainers questions.',
    cta: 'Open discussions',
    href: siteConfig.links.discussions,
    icon: GithubIcon,
    isExternal: true,
  },
];

const RIGHT_CARDS: HubCardData[] = [
  {
    id: 'blog',
    title: 'Openrise Blog',
    desc: 'Read engineering notes on tooling, performance, and release postmortems.',
    cta: 'Read engineering posts',
    href: siteConfig.links.blog,
    icon: FileTextIcon,
    isExternal: true,
  },
  {
    id: 'linkedin',
    title: 'LinkedIn',
    desc: 'Follow release announcements and contributor updates.',
    cta: 'Follow on LinkedIn',
    href: siteConfig.links.linkedin,
    icon: LinkedinIcon,
    isExternal: true,
  },
];

const BOTTOM_CARD: HubCardData = {
  id: 'contact',
  title: 'Maintainer Email',
  desc: 'Reach maintainers directly for project questions or collaboration.',
  cta: 'Email maintainers',
  href: siteConfig.links.mailto,
  icon: MailIcon,
  isExternal: false,
};

function canHoverFine(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function ChannelCard({
  item,
  isActive,
  isCompact,
  reducedMotion,
  cardRef,
}: {
  item: HubCardData;
  isActive: boolean;
  isCompact: boolean;
  reducedMotion: boolean;
  cardRef: (el: HTMLAnchorElement | null) => void;
}) {
  const Icon = item.icon;
  const cachedRectRef = useRef<DOMRect | null>(null);

  const handleMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isCompact || reducedMotion || !canHoverFine()) return;
    cachedRectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isCompact || reducedMotion || !canHoverFine()) return;
    const card = e.currentTarget;
    const rect = cachedRectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = Math.max(-1, Math.min(1, (x - rect.width * 0.5) / (rect.width * 0.5)));
    const normY = Math.max(-1, Math.min(1, (y - rect.height * 0.5) / (rect.height * 0.5)));

    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);

    gsap.to(card, {
      rotateY: normX * 6,
      rotateX: -normY * 6,
      z: 10,
      duration: 0.28,
      ease: 'power2.out',
      transformPerspective: 900,
      overwrite: 'auto',
    });
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
    cachedRectRef.current = null;
    if (isCompact || reducedMotion) return;
    gsap.to(e.currentTarget, {
      rotateX: 0,
      rotateY: 0,
      z: 0,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  return (
    <a
      href={item.href}
      target={item.isExternal ? '_blank' : undefined}
      rel={item.isExternal ? 'noopener noreferrer' : undefined}
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`sing-hub-card min-h-[44px] ${isActive ? 'cursor-target' : 'pointer-events-none'}`}
    >
      <div className="sing-hub-card-head">
        <span className="text-lemon shrink-0" aria-hidden="true">
          <Icon className="w-4 h-4" />
        </span>
        <span className="sing-hub-card-title min-w-0">{item.title}</span>
      </div>
      <p className="sing-hub-card-desc">{item.desc}</p>
      <div className="sing-hub-card-cta">
        <span>{item.cta}</span>
        <span aria-hidden="true" className="text-sm leading-none">
          ›
        </span>
      </div>
    </a>
  );
}

export default function EcosystemHub({ isActive = false }: { isActive?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftCardsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const rightCardsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const bottomCardRef = useRef<HTMLAnchorElement | null>(null);
  const isCompact = useIsCompactViewport();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const leftEls = leftCardsRef.current.filter(Boolean) as HTMLAnchorElement[];
    const rightEls = rightCardsRef.current.filter(Boolean) as HTMLAnchorElement[];
    const bottomEl = bottomCardRef.current;
    const allEls = [...leftEls, ...rightEls, ...(bottomEl ? [bottomEl] : [])];

    if (isCompact) {
      gsap.set(allEls, { clearProps: 'transform,opacity' });
      return;
    }

    if (reducedMotion) {
      gsap.set(allEls, {
        x: 0,
        y: 0,
        z: 0,
        rotateX: 0,
        rotateY: 0,
        opacity: isActive ? 1 : 0,
      });
      return;
    }

    if (!isActive) {
      const exitTween = gsap.to(allEls, {
        opacity: 0,
        y: 12,
        rotateX: 0,
        rotateY: 0,
        z: 0,
        duration: 0.26,
        ease: 'power2.out',
      });
      return () => {
        exitTween.kill();
      };
    }

    const tl = gsap.timeline();

    tl.fromTo(
      leftEls,
      { x: -36, opacity: 0, rotateY: 8 },
      {
        x: 0,
        opacity: 1,
        rotateY: 0,
        stagger: 0.08,
        duration: 0.55,
        ease: 'power3.out',
        transformPerspective: 900,
      },
      0
    );

    tl.fromTo(
      rightEls,
      { x: 36, opacity: 0, rotateY: -8 },
      {
        x: 0,
        opacity: 1,
        rotateY: 0,
        stagger: 0.08,
        duration: 0.55,
        ease: 'power3.out',
        transformPerspective: 900,
      },
      0.05
    );

    if (bottomEl) {
      tl.fromTo(
        bottomEl,
        { y: 24, opacity: 0, rotateX: -6 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.55,
          ease: 'power3.out',
          transformPerspective: 900,
        },
        0.1
      );
    }

    const floatTweens = allEls.map((el, idx) =>
      gsap.to(el, {
        y: idx % 2 === 0 ? '+=5' : '-=5',
        duration: 3.4 + (idx % 2) * 0.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.55 + idx * 0.1,
      })
    );

    return () => {
      tl.kill();
      floatTweens.forEach((tween) => tween.kill());
    };
  }, [isActive, isCompact, reducedMotion]);

  return (
    <div ref={containerRef} className="sing-hub-wings">
      <div className="sing-hub-wing sing-hub-wing--l">
        {LEFT_CARDS.map((item, idx) => (
          <ChannelCard
            key={item.id}
            item={item}
            isActive={isActive}
            isCompact={isCompact}
            reducedMotion={reducedMotion}
            cardRef={(el) => {
              leftCardsRef.current[idx] = el;
            }}
          />
        ))}
      </div>

      <div className="sing-hub-wing sing-hub-wing--r">
        {RIGHT_CARDS.map((item, idx) => (
          <ChannelCard
            key={item.id}
            item={item}
            isActive={isActive}
            isCompact={isCompact}
            reducedMotion={reducedMotion}
            cardRef={(el) => {
              rightCardsRef.current[idx] = el;
            }}
          />
        ))}
      </div>

      <div className="sing-hub-bottom">
        <ChannelCard
          item={BOTTOM_CARD}
          isActive={isActive}
          isCompact={isCompact}
          reducedMotion={reducedMotion}
          cardRef={(el) => {
            bottomCardRef.current = el;
          }}
        />
      </div>
    </div>
  );
}
