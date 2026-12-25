'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { FileTextIcon, GithubIcon, LinkedinIcon, MailIcon } from '@/components/ui';
import { siteConfig } from '@/lib';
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

function ChannelCard({
  item,
  isActive,
  cardRef,
}: {
  item: HubCardData;
  isActive: boolean;
  cardRef: (el: HTMLAnchorElement | null) => void;
}) {
  const Icon = item.icon;
  return (
    <a
      href={item.href}
      target={item.isExternal ? '_blank' : undefined}
      rel={item.isExternal ? 'noopener noreferrer' : undefined}
      ref={cardRef}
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
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const leftEls = leftCardsRef.current.filter(Boolean) as HTMLAnchorElement[];
    const rightEls = rightCardsRef.current.filter(Boolean) as HTMLAnchorElement[];
    const bottomEl = bottomCardRef.current;
    const allEls = [...leftEls, ...rightEls, ...(bottomEl ? [bottomEl] : [])];

    if (reducedMotion) {
      gsap.set(allEls, {
        x: 0,
        y: 0,
        opacity: isActive ? 1 : 0,
      });
      return;
    }

    if (!isActive) {
      const exitTween = gsap.to(allEls, {
        opacity: 0,
        y: 8,
        duration: 0.16,
        ease: 'power2.out',
      });
      return () => {
        exitTween.kill();
      };
    }

    const tl = gsap.timeline();

    tl.fromTo(
      leftEls,
      { x: -16, opacity: 0 },
      { x: 0, opacity: 1, stagger: 0.04, duration: 0.24, ease: 'power2.out' },
      0
    );

    tl.fromTo(
      rightEls,
      { x: 16, opacity: 0 },
      { x: 0, opacity: 1, stagger: 0.04, duration: 0.24, ease: 'power2.out' },
      0.02
    );

    if (bottomEl) {
      tl.fromTo(
        bottomEl,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
        0.04
      );
    }

    return () => {
      tl.kill();
    };
  }, [isActive, reducedMotion]);

  return (
    <div ref={containerRef} className="sing-hub-wings">
      <div className="sing-hub-wing sing-hub-wing--l">
        {LEFT_CARDS.map((item, idx) => (
          <ChannelCard
            key={item.id}
            item={item}
            isActive={isActive}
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
          cardRef={(el) => {
            bottomCardRef.current = el;
          }}
        />
      </div>
    </div>
  );
}
