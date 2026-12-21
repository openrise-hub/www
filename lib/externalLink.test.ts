import { describe, expect, it, vi } from "vitest";
import { buildNewsletterUrl, openSafeExternalWindow } from "./externalLink";

describe("externalLink safety", () => {
  it("trims and URL-encodes valid newsletter emails", () => {
    expect(buildNewsletterUrl("  dev+test@openrise.tech  ")).toBe(
      "https://openrise.hashnode.dev/newsletter?email=dev%2Btest%40openrise.tech"
    );
    expect(buildNewsletterUrl("")).toBeNull();
    expect(buildNewsletterUrl("not-an-email")).toBeNull();
  });

  it("always opens https URLs with noopener,noreferrer and detects blocked popups", () => {
    const opener = vi.fn().mockReturnValue({} as Window);
    expect(openSafeExternalWindow("https://openrise.hashnode.dev/newsletter", opener)).toBe(true);
    expect(opener).toHaveBeenCalledWith(
      "https://openrise.hashnode.dev/newsletter",
      "_blank",
      "noopener,noreferrer"
    );

    const blockedOpener = vi.fn().mockReturnValue(null);
    expect(openSafeExternalWindow("https://openrise.hashnode.dev/newsletter", blockedOpener)).toBe(false);
  });

  it("rejects non-https schemes before invoking window.open", () => {
    const opener = vi.fn();
    expect(openSafeExternalWindow("javascript:alert(1)", opener)).toBe(false);
    expect(openSafeExternalWindow("http://example.com", opener)).toBe(false);
    expect(opener).not.toHaveBeenCalled();
  });
});
