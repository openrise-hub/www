import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const STAGE_FILES = [
  "components/scrollytelling/Hero3DHeadline.tsx",
  "components/scrollytelling/ScrollytellingSingularity.tsx",
  "components/scrollytelling/WordboxPillars.tsx",
  "components/scrollytelling/EcosystemHub.tsx",
  "components/ui/SceneLoader.tsx",
  "app/opengraph-image.tsx",
  "app/twitter-image.tsx",
];

const BANNED_PATTERNS = [
  /\u2014/,
  /\bempower\b/i,
  /\becosystem\b/i,
  /whether you want/i,
];

describe("UI copy discipline", () => {
  it("avoids em dashes and banned buzzwords across hero and stage components", () => {
    for (const relPath of STAGE_FILES) {
      const content = readFileSync(resolve(process.cwd(), relPath), "utf8");
      for (const pattern of BANNED_PATTERNS) {
        expect(content, `${relPath} matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("caps .sing-kicker eyebrows to at most 2 in ScrollytellingSingularity", () => {
    const content = readFileSync(
      resolve(process.cwd(), "components/scrollytelling/ScrollytellingSingularity.tsx"),
      "utf8"
    );
    const matches = content.match(/sing-kicker/g) ?? [];
    expect(matches.length).toBeLessThanOrEqual(2);
  });
});
