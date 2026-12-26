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

  it("scopes SVG and endpoint animations strictly to .sing-const.is-live", () => {
    const flowBase = getRuleBody(".sing-flow");
    const pulseBase = getRuleBody(".sing-pulse");
    const beamBase = getRuleBody(".sing-beam");
    const tipBase = getRuleBody(".sing-tip");
    const nodeBase = getRuleBody(".sing-node");
    const flowLive = getRuleBody(".sing-const.is-live .sing-flow");
    const pulseLive = getRuleBody(".sing-const.is-live .sing-pulse");
    const beamLive = getRuleBody(".sing-const.is-live .sing-beam");
    const tipLive = getRuleBody(".sing-const.is-live .sing-tip");
    const nodeLive = getRuleBody(".sing-const.is-live .sing-node");

    expect(flowBase).not.toContain("animation:");
    expect(pulseBase).not.toContain("animation:");
    expect(beamBase).not.toContain("animation:");
    expect(tipBase).not.toContain("animation:");
    expect(nodeBase).not.toContain("animation:");
    expect(flowLive).toContain("animation: sing-flow");
    expect(pulseLive).toContain("animation: sing-pulse");
    expect(beamLive).toContain("animation: sing-breathe");
    expect(tipLive).toContain("animation: sing-node-pulse");
    expect(nodeLive).toContain("animation: sing-node-pulse");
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

  it("removes dead CSS and edge-stripe accents while keeping smooth compositor beat timing", () => {
    expect(css).not.toContain(".sing-col::before");
    expect(css).not.toContain(".sing-cue");
    expect(css).not.toContain(".sing-table");
    expect(css).not.toContain(".sing-hubbox");
    expect(css).not.toContain(".sing-stage");

    const baseBeat = getRuleBody(".sing-beat");
    expect(baseBeat).toContain("0.55s");
    const inactiveBeat = getRuleBody(".sing-beat:not(.is-active)");
    expect(inactiveBeat).toContain("0.32s");
  });

  it("stacks mobile stages in vertical flow without overlapping cards or stray dots", () => {
    const mobileIdx = css.indexOf("@media (max-width: 820px)");
    expect(mobileIdx).toBeGreaterThan(-1);
    const mobileBlock = css.slice(mobileIdx, css.indexOf(".openrise-backdrop", mobileIdx));

    expect(mobileBlock).toContain("height: auto !important;");
    expect(mobileBlock).toContain("position: relative;");
    expect(mobileBlock).toContain(".sing-wordbox-frame");
    expect(mobileBlock).toContain(".sing-tip");
    expect(mobileBlock).toContain(".sing-node");
    expect(mobileBlock).toContain(".sing-hub-wing");
    expect(mobileBlock).toContain("transform: none !important;");
    expect(mobileBlock).toContain("top: auto !important;");
  });
});
