export const siteConfig = {
  name: "Openrise",
  description: "We build open-source software tools designed to solve real problems for everyone.",
  url: "https://openrise.tech",
  email: "team@openrise.tech",
  links: {
    github: "https://github.com/openrise-hub",
    discussions: "https://github.com/orgs/openrise-hub/discussions",
    linkedin: "https://www.linkedin.com/company/openrise-dev",
    blog: "https://openrise.hashnode.dev",
    newsletter: "https://openrise.hashnode.dev/newsletter",
    rss: "https://openrise.hashnode.dev/rss.xml",
    mailto: "mailto:team@openrise.tech",
  },
} as const;

export type SiteConfig = typeof siteConfig;
