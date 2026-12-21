'use client';

import { useState } from "react";
import { toast } from "@ui-sdk/react/toast";
import { ArrowRightIcon } from "@/components/ui";
import { captureEvent } from "@/components/providers/PostHogProvider";
import { siteConfig } from "@/lib";
import { buildNewsletterUrl, openSafeExternalWindow } from "@/lib/externalLink";

export default function Blog() {
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = buildNewsletterUrl(email);
    if (!url) {
      setErrorMessage("Enter a valid email address to continue.");
      return;
    }

    setErrorMessage(null);
    captureEvent("newsletter_subscribe_submitted");
    const opened = openSafeExternalWindow(url);

    if (opened) {
      setIsSubscribed(true);
      setBlockedUrl(null);
      toast.success("Newsletter opened in a new tab", {
        description: "Complete your confirmation on Hashnode to start receiving updates.",
      });
    } else {
      setIsSubscribed(false);
      setBlockedUrl(url);
      toast.warning("Popup blocked by browser", {
        description: "Open the Hashnode newsletter link to finish subscribing.",
      });
    }
  };

  return (
    <section id="blog" className="py-28 px-6 relative z-10 border-t border-[rgba(249,233,0,0.12)]">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <span className="w-8 h-[1px] bg-lemon" aria-hidden="true" />
          <h2 className="text-xs uppercase tracking-[0.28em] text-lemon font-mono font-semibold">
            Openrise Technical Blog
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <h3 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-6 font-sans">
              Engineering insights, architectural RFCs, and lessons learned.
            </h3>
            <p className="text-lg leading-relaxed text-[#b2bbb6] mb-8 max-w-xl">
              We publish deep dives into open-source architecture, tool performance, TypeScript/Rust patterns, and the mechanics of building collaborative software in public.
            </p>

            <a
              href={siteConfig.links.blog}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => captureEvent("blog_publication_clicked")}
              className="sing-cta sing-cta--primary cursor-target inline-flex items-center"
            >
              <span>Explore Hashnode Publication</span>
              <ArrowRightIcon className="w-4 h-4 ml-1" aria-hidden="true" />
            </a>
          </div>

          <div className="lg:col-span-5">
            <div className="p-6 sm:p-7 bg-[rgba(36,36,35,0.75)] backdrop-blur-md border border-[rgba(249,233,0,0.18)] flex flex-col justify-between">
              <div className="mb-5">
                <h4 className="text-lg font-bold text-foreground mb-2">
                  Stay in the loop with our latest posts
                </h4>
                <p className="text-xs text-[#b2bbb6] leading-relaxed">
                  Deep dives on tool performance, architecture proposals, and real engineering lessons. Zero spam.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex items-stretch mb-3" noValidate>
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address for newsletter
                </label>
                <input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (isSubscribed) setIsSubscribed(false);
                    if (blockedUrl) setBlockedUrl(null);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="developer@domain.com…"
                  required
                  aria-invalid={errorMessage ? true : undefined}
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-black/50 border border-white/20 border-r-0 text-foreground placeholder:text-[#8fa3af] focus-visible:outline-2 focus-visible:outline-lemon focus-visible:-outline-offset-2 transition-[border-color] duration-150"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-lemon text-[#1a1a19] font-mono font-bold text-xs uppercase hover:bg-white active:scale-[0.97] transition-[background-color,transform] duration-150 flex items-center gap-1 shrink-0 cursor-target"
                >
                  <span>{isSubscribed ? "Opened" : "Subscribe"}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </form>

              {errorMessage && (
                <p role="alert" className="text-xs text-[#ffd166] mb-3">
                  {errorMessage}
                </p>
              )}

              {blockedUrl && (
                <p role="status" aria-live="polite" className="text-xs text-[#d6ded9] mb-3">
                  Popup blocked.{" "}
                  <a
                    href={blockedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-lemon underline font-medium"
                  >
                    Open Hashnode newsletter directly
                  </a>
                </p>
              )}

              <div className="flex items-center justify-end">
                <a
                  href={siteConfig.links.rss}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-lemon hover:underline flex items-center gap-1.5"
                >
                  <span>RSS Feed</span>
                  <ArrowRightIcon className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
