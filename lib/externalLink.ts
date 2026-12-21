import { siteConfig } from "./config";
import { sanitizeHttpsUrl } from "./projects";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function buildNewsletterUrl(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email || !EMAIL_PATTERN.test(email)) {
    return null;
  }
  return `${siteConfig.links.newsletter}?email=${encodeURIComponent(email)}`;
}

type WindowOpener = (
  url?: string | URL,
  target?: string,
  features?: string
) => Window | null;

export function openSafeExternalWindow(
  url: string,
  opener: WindowOpener = (u, target, features) => window.open(u, target, features)
): boolean {
  const safeUrl = sanitizeHttpsUrl(url);
  if (!safeUrl) return false;
  const popup = opener(safeUrl, "_blank", "noopener,noreferrer");
  return popup !== null && popup !== undefined;
}
