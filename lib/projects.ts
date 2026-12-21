import { siteConfig } from "./config";

export type ProjectCategory = "apps" | "devtools" | "ai";

export interface OpenriseProject {
  id: string;
  name: string;
  description: string;
  githubUrl: string;
  liveUrl: string | null;
  language: string | null;
  stars: number;
  category: ProjectCategory;
  featuredRank?: number;
}

export interface GitHubRepoPayload {
  id?: number;
  name?: string;
  description?: string | null;
  html_url?: string;
  homepage?: string | null;
  language?: string | null;
  stargazers_count?: number;
  archived?: boolean;
  fork?: boolean;
}

export const CURATED_PROJECTS: OpenriseProject[] = [
  {
    id: "civy",
    name: "civy",
    description: "Resume builder featuring real-time split-screen editing. Built with Next.js, Supabase, Tailwind, and PayPal integrations.",
    githubUrl: `${siteConfig.links.github}/civy`,
    liveUrl: "https://civy.live",
    language: "TypeScript",
    stars: 4,
    category: "apps",
    featuredRank: 1,
  },
  {
    id: "react-three-text-fx",
    name: "react-three-text-fx",
    description: "44 procedural 3D typography effects for React Three Fiber and Three.js.",
    githubUrl: `${siteConfig.links.github}/react-three-text-fx`,
    liveUrl: "https://fx.openrise.tech",
    language: "TypeScript",
    stars: 1,
    category: "devtools",
    featuredRank: 2,
  },
  {
    id: "netdocit",
    name: "NetDocIT",
    description: "Automated network infrastructure discovery and documentation tool with topology maps and Markdown/HTML inventory reports.",
    githubUrl: `${siteConfig.links.github}/NetDocIT`,
    liveUrl: null,
    language: "Python",
    stars: 2,
    category: "devtools",
    featuredRank: 3,
  },
  {
    id: "mcp-repo-dna",
    name: "mcp-repo-dna",
    description: "An MCP server that reverse-engineers repository culture and workflows into actionable agent skills.",
    githubUrl: `${siteConfig.links.github}/mcp-repo-dna`,
    liveUrl: null,
    language: "Python",
    stars: 2,
    category: "ai",
    featuredRank: 4,
  },
  {
    id: "mcp-promax-problem-solving",
    name: "mcp-promax-problem-solving",
    description: "A Rust-based MCP server providing tools for 7 structured mental models to solve complex engineering problems.",
    githubUrl: `${siteConfig.links.github}/mcp-promax-problem-solving`,
    liveUrl: null,
    language: "Rust",
    stars: 2,
    category: "ai",
  },
  {
    id: "venefit",
    name: "venefit",
    description: "Modern health and fitness web platform engineered for clean daily progress tracking.",
    githubUrl: `${siteConfig.links.github}/venefit`,
    liveUrl: null,
    language: "TypeScript",
    stars: 2,
    category: "apps",
  },
  {
    id: "mandaxing",
    name: "mandaxing",
    description: "Interactive Mandarin learning web app focused on practical vocabulary and daily reading practice.",
    githubUrl: `${siteConfig.links.github}/mandaxing`,
    liveUrl: "https://mandaxing.vercel.app",
    language: "TypeScript",
    stars: 1,
    category: "apps",
  },
  {
    id: "skills",
    name: "skills",
    description: "Reusable agent skills and engineering workflow modules built and maintained by Openrise.",
    githubUrl: `${siteConfig.links.github}/skills`,
    liveUrl: null,
    language: "Markdown",
    stars: 1,
    category: "ai",
  },
  {
    id: "activo",
    name: "activo",
    description: "Multi-tenant, offline-first Inventory PWA built with Convex and Clerk with row-level security, FIFO valuation, and real-time sync.",
    githubUrl: `${siteConfig.links.github}/activo`,
    liveUrl: null,
    language: "TypeScript",
    stars: 0,
    category: "apps",
  },
  {
    id: "lumaq",
    name: "lumaq",
    description: "Cross-platform screen recorder built with Rust, Tauri, xcap, and FFmpeg.",
    githubUrl: `${siteConfig.links.github}/lumaq`,
    liveUrl: null,
    language: "Rust",
    stars: 0,
    category: "devtools",
  },
  {
    id: "thebooklub",
    name: "thebooklub",
    description: "Collaborative reading club platform for sharing books, notes, and reading lists.",
    githubUrl: `${siteConfig.links.github}/thebooklub`,
    liveUrl: "https://thebooklub.vercel.app",
    language: "TypeScript",
    stars: 0,
    category: "apps",
  },
];

const EXCLUDED_REPOS = new Set(["www", "community", "steam-can-you-run-it"]);

export function sanitizeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function inferCategory(name: string, description: string): ProjectCategory {
  const haystack = `${name} ${description}`.toLowerCase();
  if (haystack.includes("mcp") || haystack.includes("skill") || haystack.includes("agent")) {
    return "ai";
  }
  if (
    haystack.includes("network") ||
    haystack.includes("recorder") ||
    haystack.includes("three") ||
    haystack.includes("cli") ||
    haystack.includes("ffmpeg")
  ) {
    return "devtools";
  }
  return "apps";
}

function sortProjects(projects: OpenriseProject[]): OpenriseProject[] {
  return [...projects].sort((a, b) => {
    if (b.stars !== a.stars) return b.stars - a.stars;
    const rankA = a.featuredRank ?? 999;
    const rankB = b.featuredRank ?? 999;
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name);
  });
}

export function mergeAndSortRepositories(payload: unknown): OpenriseProject[] {
  const byKey = new Map<string, OpenriseProject>();
  for (const curated of CURATED_PROJECTS) {
    byKey.set(curated.name.toLowerCase(), { ...curated });
  }

  if (!Array.isArray(payload) || payload.length === 0) {
    return sortProjects(Array.from(byKey.values()));
  }

  for (const item of payload as GitHubRepoPayload[]) {
    if (!item || typeof item.name !== "string") continue;
    const key = item.name.trim().toLowerCase();
    if (!key || EXCLUDED_REPOS.has(key) || item.archived === true || item.fork === true) {
      continue;
    }

    const existing = byKey.get(key);
    const description =
      (typeof item.description === "string" && item.description.trim()) ||
      existing?.description ||
      "Open-source project maintained by Openrise Collective.";
    const githubUrl =
      sanitizeHttpsUrl(item.html_url) ||
      existing?.githubUrl ||
      `${siteConfig.links.github}/${encodeURIComponent(item.name.trim())}`;
    const liveUrl = sanitizeHttpsUrl(item.homepage) || existing?.liveUrl || null;
    const stars =
      typeof item.stargazers_count === "number" && Number.isFinite(item.stargazers_count)
        ? Math.max(0, Math.floor(item.stargazers_count))
        : existing?.stars ?? 0;

    byKey.set(key, {
      id: existing?.id ?? key,
      name: existing?.name ?? item.name.trim(),
      description,
      githubUrl,
      liveUrl,
      language:
        (typeof item.language === "string" && item.language.trim()) ||
        existing?.language ||
        null,
      stars,
      category: existing?.category ?? inferCategory(item.name, description),
      featuredRank: existing?.featuredRank,
    });
  }

  return sortProjects(Array.from(byKey.values()));
}

export interface OpenriseProjectsBundle {
  featuredProjects: OpenriseProject[];
  allProjects: OpenriseProject[];
}

export async function fetchOpenriseProjects(): Promise<OpenriseProjectsBundle> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "openrise-www",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(
      "https://api.github.com/orgs/openrise-hub/repos?per_page=100&sort=updated",
      {
        headers,
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 3600 },
      }
    );

    if (!response.ok) {
      const allProjects = sortProjects(CURATED_PROJECTS);
      return { featuredProjects: selectFeatured(allProjects), allProjects };
    }

    const payload: unknown = await response.json();
    const allProjects = mergeAndSortRepositories(payload);
    return { featuredProjects: selectFeatured(allProjects), allProjects };
  } catch {
    const allProjects = sortProjects(CURATED_PROJECTS);
    return { featuredProjects: selectFeatured(allProjects), allProjects };
  }
}

function selectFeatured(projects: OpenriseProject[]): OpenriseProject[] {
  const ranked = projects
    .filter((p) => typeof p.featuredRank === "number")
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));

  if (ranked.length >= 4) {
    return ranked.slice(0, 4);
  }
  return projects.slice(0, 4);
}
