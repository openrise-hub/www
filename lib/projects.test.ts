import { describe, expect, it } from "vitest";
import {
  CURATED_PROJECTS,
  mergeAndSortRepositories,
  sanitizeHttpsUrl,
  type GitHubRepoPayload,
} from "./projects";

describe("projects catalog invariants", () => {
  it("contains all 11 active Openrise projects and zero fictional placeholders", () => {
    const names = CURATED_PROJECTS.map((project) => project.name.toLowerCase());
    const expected = [
      "civy",
      "netdocit",
      "venefit",
      "activo",
      "lumaq",
      "mandaxing",
      "thebooklub",
      "react-three-text-fx",
      "skills",
      "mcp-repo-dna",
      "mcp-promax-problem-solving",
    ];
    for (const item of expected) {
      expect(names).toContain(item);
    }
    for (const fake of ["forge", "sentinel", "orbit", "core"]) {
      expect(names).not.toContain(fake);
    }

    const liveUrls = CURATED_PROJECTS.map((p) => p.liveUrl).filter(Boolean);
    expect(liveUrls).toContain("https://civy.live");
    expect(liveUrls).toContain("https://fx.openrise.tech");
    expect(liveUrls).toContain("https://mandaxing.vercel.app");
    expect(liveUrls).toContain("https://thebooklub.vercel.app");
  });

  it("rejects non-https URLs and preserves valid https URLs", () => {
    expect(sanitizeHttpsUrl("https://civy.live")).toBe("https://civy.live");
    expect(sanitizeHttpsUrl("http://insecure.example")).toBeNull();
    expect(sanitizeHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeHttpsUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeHttpsUrl("   ")).toBeNull();
    expect(sanitizeHttpsUrl(null)).toBeNull();
  });

  it("filters www and archived repos, merges curated metadata, and sanitizes URLs", () => {
    const payload: GitHubRepoPayload[] = [
      {
        id: 1,
        name: "www",
        description: "Site repo",
        html_url: "https://github.com/openrise-hub/www",
        homepage: "https://openrise.tech",
        language: "TypeScript",
        stargazers_count: 10,
        archived: false,
        fork: false,
      },
      {
        id: 2,
        name: "StegoRouter",
        description: "Archived experiment",
        html_url: "https://github.com/openrise-hub/StegoRouter",
        homepage: null,
        language: "Kotlin",
        stargazers_count: 5,
        archived: true,
        fork: false,
      },
      {
        id: 3,
        name: "civy",
        description: null,
        html_url: "https://github.com/openrise-hub/civy",
        homepage: "javascript:alert(1)",
        language: "TypeScript",
        stargazers_count: 42,
        archived: false,
        fork: false,
      },
      {
        id: 4,
        name: "react-three-text-fx",
        description: "44 procedural 3D typography effects for React Three Fiber and Three.js",
        html_url: "https://github.com/openrise-hub/react-three-text-fx",
        homepage: "https://fx.openrise.tech",
        language: "TypeScript",
        stargazers_count: 19,
        archived: false,
        fork: false,
      },
    ];

    const merged = mergeAndSortRepositories(payload);
    const names = merged.map((p) => p.name.toLowerCase());
    expect(names).not.toContain("www");
    expect(names).not.toContain("stegorouter");
    expect(merged[0].name.toLowerCase()).toBe("civy");
    expect(merged[0].stars).toBe(42);
    expect(merged[0].description.length).toBeGreaterThan(10);
    expect(merged[0].liveUrl).toBe("https://civy.live");
    expect(merged.length).toBeGreaterThanOrEqual(11);
  });

  it("falls back cleanly to curated projects on empty or malformed payloads", () => {
    expect(mergeAndSortRepositories([]).length).toBe(CURATED_PROJECTS.length);
    expect(mergeAndSortRepositories(null).length).toBe(CURATED_PROJECTS.length);
  });
});
