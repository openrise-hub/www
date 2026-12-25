'use client';

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { GithubIcon, XIcon } from "@/components/ui";
import { captureEvent } from "@/components/providers/PostHogProvider";
import { formatCount, formatRepositoryCount, formatStarCount } from "@/lib/format";
import type { OpenriseProject, ProjectCategory } from "@/lib/projects";
import { subscribeRingSync, type RingSyncData } from "./ringSync";

const ROW_ANGLES = {
  left: [158 * (Math.PI / 180), 202 * (Math.PI / 180)],
  right: [22 * (Math.PI / 180), 338 * (Math.PI / 180)],
};

const CATEGORY_TABS: { value: "all" | ProjectCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "apps", label: "Apps" },
  { value: "devtools", label: "Dev & NetOps" },
  { value: "ai", label: "AI & MCP" },
];

interface CachedRect {
  left: number;
  top: number;
  right: number;
  width: number;
  height: number;
}

interface ProjectConstellationProps {
  featuredProjects: OpenriseProject[];
  allProjects: OpenriseProject[];
  isActive?: boolean;
}

function ProjectCardItem({ project }: { project: OpenriseProject }) {
  return (
    <article className="flex flex-col gap-3 p-4 bg-[#242423] border border-white/14 hover:border-lemon transition-[border-color,background-color] duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-mono text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
            {project.name}
          </h3>
          {project.language && (
            <span className="text-xs font-mono text-[#9bb0bc]">
              {project.language}
            </span>
          )}
        </div>
        <span className="text-xs font-mono text-lemon tabular-nums shrink-0">
          ★ {formatCount(project.stars)}
        </span>
      </div>
      <p className="text-xs text-[#c5cdc8] leading-relaxed line-clamp-3">
        {project.description}
      </p>
      <div className="mt-auto pt-3 border-t border-white/10 flex flex-wrap items-center gap-4">
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => captureEvent("catalog_project_github_clicked", { project: project.name })}
          className="inline-flex items-center gap-1.5 min-h-[36px] font-mono text-xs text-lemon hover:underline focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] transition-transform duration-150 cursor-target"
        >
          <GithubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Source code</span>
        </a>
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("catalog_project_live_clicked", { project: project.name })}
            className="inline-flex items-center gap-1 min-h-[36px] font-mono text-xs text-foreground hover:text-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] transition-[color,transform] duration-150 cursor-target"
          >
            <span>Live site</span>
            <span aria-hidden="true" className="text-sm leading-none">
              ›
            </span>
          </a>
        )}
      </div>
    </article>
  );
}

export default function ProjectConstellation({
  featuredProjects,
  allProjects,
  isActive = false,
}: ProjectConstellationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftCardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const rightCardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const containerRectRef = useRef<CachedRect | null>(null);
  const cardRectsRef = useRef<(CachedRect | null)[]>([null, null, null, null]);
  const lastRingRef = useRef<RingSyncData | null>(null);

  const beamRefs = useRef<(SVGPathElement | null)[]>([]);
  const haloRefs = useRef<(SVGPathElement | null)[]>([]);
  const edgeRefs = useRef<(SVGPathElement | null)[]>([]);
  const flowRefs = useRef<(SVGPathElement | null)[]>([]);
  const pulseRefs = useRef<(SVGPathElement | null)[]>([]);
  const gradRefs = useRef<(SVGLinearGradientElement | null)[]>([]);
  const tipRefs = useRef<(HTMLElement | null)[]>([]);
  const nodeRefs = useRef<(HTMLElement | null)[]>([]);

  const featured = useMemo(() => featuredProjects.slice(0, 4), [featuredProjects]);

  const updateTendrilsFromCache = useCallback((cx: number, cy: number) => {
    const cRect = containerRectRef.current;
    if (!cRect) return;
    const w = cRect.width || window.innerWidth;
    const h = cRect.height || window.innerHeight;

    const ringX = (cx > 0 ? cx : w / 2) - cRect.left;
    const ringY = (cy > 0 ? cy : h / 2) - cRect.top;
    const logoR = Math.max(95, Math.min(Math.min(w, h) * 0.175, 145));

    for (let i = 0; i < 4; i++) {
      const isLeft = i < 2;
      const row = i % 2;
      const cardRect = cardRectsRef.current[i];

      let e = isLeft ? w * 0.28 : w * 0.72;
      let t = row === 0 ? h * 0.35 : h * 0.65;

      if (cardRect && cardRect.width > 10) {
        e = isLeft ? cardRect.right - cRect.left : cardRect.left - cRect.left;
        t = cardRect.top + cardRect.height / 2 - cRect.top;
      }

      const angle = isLeft ? ROW_ANGLES.left[row] : ROW_ANGLES.right[row];
      const n = ringX + logoR * Math.cos(angle);
      const o = ringY - logoR * Math.sin(angle);

      const c = e + (n - e) * 0.45;
      const d = e + (n - e) * 0.85;

      const fill = `M ${e.toFixed(1)} ${(t - 6).toFixed(1)} C ${c.toFixed(1)} ${(t - 3).toFixed(1)}, ${d.toFixed(1)} ${(o - 2).toFixed(1)}, ${n.toFixed(1)} ${(o - 2).toFixed(1)} L ${n.toFixed(1)} ${(o + 2).toFixed(1)} C ${d.toFixed(1)} ${(o + 2).toFixed(1)}, ${c.toFixed(1)} ${(t + 3).toFixed(1)}, ${e.toFixed(1)} ${(t + 6).toFixed(1)} Z`;
      const center = `M ${e.toFixed(1)} ${t.toFixed(1)} C ${c.toFixed(1)} ${t.toFixed(1)}, ${d.toFixed(1)} ${o.toFixed(1)}, ${n.toFixed(1)} ${o.toFixed(1)}`;

      beamRefs.current[i]?.setAttribute("d", fill);
      haloRefs.current[i]?.setAttribute("d", center);
      edgeRefs.current[i]?.setAttribute("d", center);
      flowRefs.current[i]?.setAttribute("d", center);
      pulseRefs.current[i]?.setAttribute("d", center);

      const grad = gradRefs.current[i];
      if (grad) {
        grad.setAttribute("x1", e.toFixed(1));
        grad.setAttribute("y1", t.toFixed(1));
        grad.setAttribute("x2", n.toFixed(1));
        grad.setAttribute("y2", o.toFixed(1));
      }

      const tip = tipRefs.current[i];
      if (tip) {
        tip.style.left = `${e}px`;
        tip.style.top = `${t}px`;
      }

      const node = nodeRefs.current[i];
      if (node) {
        node.style.left = `${n}px`;
        node.style.top = `${o}px`;
      }
    }
  }, []);

  const measureRects = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cr = container.getBoundingClientRect();
    containerRectRef.current = {
      left: cr.left,
      top: cr.top,
      right: cr.right,
      width: cr.width,
      height: cr.height,
    };

    for (let i = 0; i < 4; i++) {
      const isLeft = i < 2;
      const row = i % 2;
      const cardEl = isLeft ? leftCardRefs.current[row] : rightCardRefs.current[row];
      if (!cardEl) {
        cardRectsRef.current[i] = null;
        continue;
      }
      const r = cardEl.getBoundingClientRect();
      cardRectsRef.current[i] = {
        left: r.left,
        top: r.top,
        right: r.right,
        width: r.width,
        height: r.height,
      };
    }

    const ring = lastRingRef.current;
    updateTendrilsFromCache(
      ring?.cx ?? window.innerWidth / 2,
      ring?.cy ?? window.innerHeight / 2
    );
  }, [updateTendrilsFromCache]);

  useEffect(() => {
    measureRects();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureRects) : null;
    if (containerRef.current) observer?.observe(containerRef.current);
    leftCardRefs.current.forEach((el) => {
      if (el) observer?.observe(el);
    });
    rightCardRefs.current.forEach((el) => {
      if (el) observer?.observe(el);
    });
    window.addEventListener("resize", measureRects, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measureRects);
    };
  }, [measureRects, featured, isActive]);

  useEffect(() => {
    if (!isActive) return;

    const handleRing = (data: RingSyncData) => {
      lastRingRef.current = data;
      updateTendrilsFromCache(data.cx, data.cy);
    };

    const unsubscribe = subscribeRingSync(handleRing);
    return () => unsubscribe();
  }, [isActive, updateTendrilsFromCache]);

  const leftRepos = featured.slice(0, 2);
  const rightRepos = featured.slice(2, 4);

  const filterByCategory = (tab: "all" | ProjectCategory) =>
    tab === "all" ? allProjects : allProjects.filter((p) => p.category === tab);

  return (
    <div
      ref={containerRef}
      className={`sing-const absolute inset-0 w-full h-full pointer-events-none ${isActive ? "is-live" : ""}`}
    >
      <svg className="sing-const-svg" aria-hidden="true">
        <defs>
          {[0, 1, 2, 3].map((i) => (
            <linearGradient
              key={i}
              id={`const-tendril-grad-${i}`}
              gradientUnits="userSpaceOnUse"
              ref={(el) => {
                gradRefs.current[i] = el;
              }}
            >
              <stop offset="0%" stopColor="#f9e900" stopOpacity="0.95" />
              <stop offset="30%" stopColor="#f9e900" stopOpacity="1" />
              <stop offset="70%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#f9e900" stopOpacity="0.85" />
            </linearGradient>
          ))}
        </defs>

        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <path
              className="sing-beam"
              fill={`url(#const-tendril-grad-${i})`}
              ref={(el) => {
                beamRefs.current[i] = el;
              }}
            />
            <path
              className="sing-halo"
              ref={(el) => {
                haloRefs.current[i] = el;
              }}
            />
            <path
              className="sing-edge"
              pathLength={1}
              stroke={`url(#const-tendril-grad-${i})`}
              ref={(el) => {
                edgeRefs.current[i] = el;
              }}
            />
            <path
              className="sing-flow"
              pathLength={1}
              stroke="#ffffff"
              style={{ animationDelay: `${-0.53 * i}s` }}
              ref={(el) => {
                flowRefs.current[i] = el;
              }}
            />
            <path
              className="sing-pulse"
              pathLength={1}
              stroke="#f9e900"
              style={{ animationDelay: `${-0.43 * i}s` }}
              ref={(el) => {
                pulseRefs.current[i] = el;
              }}
            />
          </g>
        ))}
      </svg>

      {[0, 1, 2, 3].map((i) => (
        <i
          key={`tip-${i}`}
          className="sing-tip"
          ref={(el) => {
            tipRefs.current[i] = el;
          }}
        />
      ))}

      {[0, 1, 2, 3].map((i) => (
        <i
          key={`node-${i}`}
          className="sing-node"
          ref={(el) => {
            nodeRefs.current[i] = el;
          }}
        />
      ))}

      <div className="sing-cards sing-cards--l">
        {leftRepos.map((repo, idx) => (
          <a
            key={repo.id}
            href={repo.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("featured_project_clicked", { project: repo.name })}
            ref={(el) => {
              leftCardRefs.current[idx] = el;
            }}
            className={`sing-card ${isActive ? "cursor-target" : "pointer-events-none"}`}
            style={{ top: idx === 0 ? "35%" : "65%" }}
          >
            <div className="sing-card-head">
              <span className="sing-card-ico shrink-0">
                <GithubIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="sing-card-name [overflow-wrap:anywhere]">{repo.name}</span>
                {repo.language && (
                  <span className="text-xs text-[#9bb0bc] font-mono">
                    {repo.language}
                  </span>
                )}
              </div>
            </div>
            <p className="sing-card-tag">{repo.description}</p>
            <div className="sing-card-cta">
              <span className="tabular-nums">
                {formatStarCount(repo.stars)}
              </span>
              <span className="flex items-center gap-1 font-mono text-xs text-lemon">
                <span>GitHub</span>
                <span aria-hidden="true" className="text-sm leading-none">
                  ›
                </span>
              </span>
            </div>
          </a>
        ))}
      </div>

      <div className="sing-cards sing-cards--r">
        {rightRepos.map((repo, idx) => (
          <a
            key={repo.id}
            href={repo.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("featured_project_clicked", { project: repo.name })}
            ref={(el) => {
              rightCardRefs.current[idx] = el;
            }}
            className={`sing-card ${isActive ? "cursor-target" : "pointer-events-none"}`}
            style={{ top: idx === 0 ? "35%" : "65%" }}
          >
            <div className="sing-card-head">
              <span className="sing-card-ico shrink-0">
                <GithubIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="sing-card-name [overflow-wrap:anywhere]">{repo.name}</span>
                {repo.language && (
                  <span className="text-xs text-[#9bb0bc] font-mono">
                    {repo.language}
                  </span>
                )}
              </div>
            </div>
            <p className="sing-card-tag">{repo.description}</p>
            <div className="sing-card-cta">
              <span className="tabular-nums">
                {formatStarCount(repo.stars)}
              </span>
              <span className="flex items-center gap-1 font-mono text-xs text-lemon">
                <span>GitHub</span>
                <span aria-hidden="true" className="text-sm leading-none">
                  ›
                </span>
              </span>
            </div>
          </a>
        ))}
      </div>

      <div className="sing-const-footer pointer-events-auto">
        <Dialog
          onOpenChange={(open) => {
            if (open) {
              captureEvent("catalog_dialog_opened", { total_projects: allProjects.length });
            }
          }}
        >
          <DialogTrigger
            className={`sing-cta sing-cta--ghost !h-11 !px-5 !text-xs !bg-[#1d1d1c]/95 ${
              isActive ? "cursor-target" : "pointer-events-none"
            }`}
          >
            <span>Browse all {formatRepositoryCount(allProjects.length)}</span>
          </DialogTrigger>
          <DialogBackdrop className="openrise-backdrop" />
          <DialogContent className="openrise-dialog" initialFocus="content">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div className="min-w-0">
                <DialogTitle className="text-2xl font-bold text-foreground tracking-tight">
                  Openrise Repositories
                </DialogTitle>
                <DialogDescription className="text-sm text-[#b0bab4] mt-1">
                  Active open-source applications, developer utilities, and MCP servers.
                </DialogDescription>
              </div>
              <DialogClose
                aria-label="Close project catalog"
                className="shrink-0 w-11 h-11 flex items-center justify-center border border-white/20 text-foreground hover:border-lemon hover:text-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-[color,border-color,transform] duration-150 cursor-target"
              >
                <XIcon className="w-5 h-5" aria-hidden="true" />
              </DialogClose>
            </div>

            <Tabs defaultValue="all" className="flex flex-col min-h-0 flex-1 mt-5">
              <TabsList
                aria-label="Filter projects by category"
                className="flex flex-wrap gap-2 pb-4 border-b border-white/10"
              >
                {CATEGORY_TABS.map((tab) => {
                  const count = filterByCategory(tab.value).length;
                  return (
                    <TabsTab
                      key={tab.value}
                      value={tab.value}
                      className="px-3.5 min-h-11 font-mono text-xs border border-white/15 text-[#c5cdc8] hover:border-lemon hover:text-foreground focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] data-selected:bg-lemon data-selected:text-[#1a1a19] data-selected:border-lemon data-selected:font-bold transition-[background-color,color,border-color,transform] duration-150 cursor-target"
                    >
                      {tab.label} ({formatCount(count)})
                    </TabsTab>
                  );
                })}
              </TabsList>

              <div className="min-h-0 flex-1 overflow-y-auto pt-4 pr-1 overscroll-contain">
                {CATEGORY_TABS.map((tab) => {
                  const items = filterByCategory(tab.value);
                  return (
                    <TabsPanel key={tab.value} value={tab.value}>
                      {items.length === 0 ? (
                        <p className="text-sm text-[#b0bab4] py-6">
                          No projects in this category yet.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-2">
                          {items.map((project) => (
                            <ProjectCardItem key={project.id} project={project} />
                          ))}
                        </div>
                      )}
                    </TabsPanel>
                  );
                })}
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
