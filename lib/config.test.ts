import { describe, expect, it } from "vitest";
import { siteConfig } from "./config";

describe("siteConfig", () => {
  it("uses canonical openrise.tech domain and contact email", () => {
    expect(siteConfig.url).toBe("https://openrise.tech");
    expect(siteConfig.email).toBe("team@openrise.tech");
    expect(siteConfig.links.mailto).toBe("mailto:team@openrise.tech");
  });

  it("points to active openrise-hub GitHub organization links", () => {
    expect(siteConfig.links.github).toBe("https://github.com/openrise-hub");
    expect(siteConfig.links.discussions).toBe("https://github.com/orgs/openrise-hub/discussions");
    expect(siteConfig.links.blog).toBe("https://openrise.hashnode.dev");
    expect(siteConfig.links.newsletter).toBe("https://openrise.hashnode.dev/newsletter");
    expect(siteConfig.links.rss).toBe("https://openrise.hashnode.dev/rss.xml");
  });
});
