import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

function getRuleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  return match ? match[1] : "";
}

describe("globals.css compositor performance", () => {
  it("keeps .sing-beat transitions compositor-only without blur or permanent will-change", () => {
    const baseBeat = getRuleBody(".sing-beat");
    const activeBeat = getRuleBody(".sing-beat.is-active");
    const inactiveBeat = getRuleBody(".sing-beat:not(.is-active)");

    expect(baseBeat).not.toBe("");
    expect(baseBeat).not.toContain("will-change");
    expect(baseBeat).not.toContain("filter: blur");
    expect(activeBeat).not.toContain("filter: blur");
    expect(inactiveBeat).not.toContain("filter: blur");
  });

  it("scopes SVG flow and pulse animations strictly to .sing-const.is-live", () => {
    const flowBase = getRuleBody(".sing-flow");
    const pulseBase = getRuleBody(".sing-pulse");
    const flowLive = getRuleBody(".sing-const.is-live .sing-flow");
    const pulseLive = getRuleBody(".sing-const.is-live .sing-pulse");

    expect(flowBase).not.toContain("animation:");
    expect(pulseBase).not.toContain("animation:");
    expect(flowLive).toContain("animation: sing-flow");
    expect(pulseLive).toContain("animation: sing-pulse");
  });

  it("replaces SVG drop-shadow filters with a translucent .sing-halo stroke", () => {
    for (const sel of [".sing-beam", ".sing-edge", ".sing-flow", ".sing-pulse"]) {
      const body = getRuleBody(sel);
      expect(body, `${sel} should not use drop-shadow`).not.toContain("drop-shadow");
    }
    const halo = getRuleBody(".sing-halo");
    expect(halo).toContain("stroke:");
    expect(halo).toContain("stroke-width: 11");
  });

  it("trims --glass-blur to blur(8px) without saturate and disables backdrop-filter on inactive beats", () => {
    expect(css).toMatch(/--glass-blur:\s*blur\(8px\);/);
    expect(css).not.toContain("saturate(140%)");
    expect(css).toContain(".sing-beat:not(.is-active) .sing-card");
    expect(css).toContain("backdrop-filter: none;");
  });

  it("removes dead CSS, edge-stripe accents, decorative pulses, and keeps beat transitions under 300ms", () => {
    expect(css).not.toContain(".sing-col::before");
    expect(css).not.toContain(".sing-cue");
    expect(css).not.toContain(".sing-table");
    expect(css).not.toContain(".sing-hubbox");
    expect(css).not.toContain(".sing-stage");
    expect(css).not.toContain("sing-breathe");
    expect(css).not.toContain("sing-node-pulse");
    expect(css).not.toContain("0 0 8px 2px rgba(249, 233, 0");
    expect(css).not.toContain("0 0 25px rgba(249, 233, 0");

    const baseBeat = getRuleBody(".sing-beat");
    expect(baseBeat).toContain("0.24s");
    const inactiveBeat = getRuleBody(".sing-beat:not(.is-active)");
    expect(inactiveBeat).toContain("0.18s");
  });
});
