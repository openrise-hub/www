# Openrise Website

Official flagship site and ecosystem showcase for [Openrise](https://openrise.tech).

## Architecture

- **Framework:** Next.js 16 (App Router, Turbopack) and React 19 with TypeScript 6.
- **3D & Motion:** One shared React Three Fiber `<Canvas>` (`components/ui/GlobalCanvas.tsx`) using drei `<View>` portals for both the hero singularity scene and the contact emblem (`dpr={[1, 2]}`, error boundary, `webglcontextlost` recovery, static fallback). The hero headline dissolve runs on a native `MeshPhongMaterial` `onBeforeCompile` shader with non-indexed geometry and finite guards.
- **Scrolling & Reduced Motion:** GSAP ScrollTrigger and Lenis coordinate the scrollytelling stages, while `prefers-reduced-motion: reduce` disables smooth-scroll hijacking, 3D drift/rotation, CSS keyframes, and the custom cursor.
- **Accessible UI Primitives:** Built with `@ui-sdk/react` and `@ui-sdk/core` for the mobile navigation drawer, ecosystem catalog dialog with category tabs, and toast notifications.
- **Security Headers:** Configured in `next.config.ts` (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), with external links sanitized to `https:` and opened with `noopener,noreferrer`.

## Ecosystem Data Sync

`app/page.tsx` fetches active repositories from the `openrise-hub` GitHub organization on the server (`revalidate: 3600`, `AbortSignal.timeout(5000)`). Archived repositories and forks are filtered out, metadata is merged with the curated catalog in `lib/projects.ts` (including live URLs for deployed apps), and curated entries act as the fallback if the GitHub API is unreachable or rate-limited.

## Local Commands

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

## Environment Variables

All environment variables are optional and fail open when unset:

- `GITHUB_TOKEN`: Optional GitHub token used server-side to raise the REST API rate limit during ISR refreshes.
- `NEXT_PUBLIC_POSTHOG_KEY`: Optional PostHog project key. When unset, analytics calls are strict no-ops.
- `NEXT_PUBLIC_POSTHOG_HOST`: Optional PostHog host (defaults to US cloud; EU hosts containing `eu.` route through EU endpoints via `/ingest` rewrites in `next.config.ts`). Session recording enforces `maskAllInputs: true`.

## Deployment

Deploy directly to Vercel from `main`. Every push and pull request runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` via `.github/workflows/ci.yml`.
