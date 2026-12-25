import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const layout = readFileSync(resolve(process.cwd(), "app/layout.tsx"), "utf8");
const page = readFileSync(resolve(process.cwd(), "app/page.tsx"), "utf8");
const toast = readFileSync(
  resolve(process.cwd(), "components/ui/ToastProvider.tsx"),
  "utf8"
);

describe("typography and accessibility foundation", () => {
  it("loads Space Grotesk, IBM Plex Sans, and IBM Plex Mono instead of Inter", () => {
    expect(layout).not.toMatch(/\bInter\b/);
    expect(layout).toContain("Space_Grotesk");
    expect(layout).toContain("IBM_Plex_Sans");
    expect(layout).toContain("IBM_Plex_Mono");
    expect(layout).toContain('themeColor: "#242423"');
  });

  it("wires a skip link to main-content and exposes a 44px toast close target", () => {
    expect(layout).toContain('href="#main-content"');
    expect(layout).toContain('className="skip-link"');
    expect(page).toContain('id="main-content"');
    expect(toast).toContain("w-11 h-11");
  });
});
