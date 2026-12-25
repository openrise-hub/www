import { siteConfig } from "@/lib";

const FOOTER_LINKS = [
  { label: "GitHub", href: siteConfig.links.github, external: true },
  { label: "Blog", href: siteConfig.links.blog, external: true },
  { label: "RSS", href: siteConfig.links.rss, external: true },
  { label: siteConfig.email, href: siteConfig.links.mailto, external: false },
];

export default function Footer() {
  return (
    <footer className="py-8 px-6 border-t border-white/10 bg-background relative z-10">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-[#9bb0bc]">© 2026 {siteConfig.name}</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className="inline-flex items-center min-h-11 text-sm text-[#b8c4cc] hover:text-lemon focus-visible:text-lemon focus-visible:outline-2 focus-visible:outline-lemon transition-colors duration-150 [overflow-wrap:anywhere]"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
