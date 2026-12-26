'use client';

import { useRef, useState } from "react";
import { toast } from "@ui-sdk/react/toast";
import { captureEvent } from "@/components/providers/PostHogProvider";
import { siteConfig } from "@/lib";
import { buildNewsletterUrl, openSafeExternalWindow } from "@/lib/externalLink";

export default function Blog() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = buildNewsletterUrl(email);
    if (!url) {
      setErrorMessage("Enter a valid email address to continue.");
      inputRef.current?.focus();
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
    <section id="blog" className="py-24 px-6 relative z-10 border-t border-white/10">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <h2 className="font-heading text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-5">
              Engineering notes and RFCs
            </h2>
            <p className="text-lg leading-relaxed text-[#b2bbb6] mb-8 max-w-xl">
              Architecture writeups, tool performance benchmarks, and TypeScript or Rust notes published on Hashnode.
            </p>

            <a
              href={siteConfig.links.blog}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => captureEvent("blog_publication_clicked")}
              className="sing-cta sing-cta--primary cursor-target inline-flex items-center"
            >
              Read on Hashnode
            </a>
          </div>

          <div className="lg:col-span-5">
            <div className="p-6 sm:p-7 bg-[#1c1c1b] border border-white/14 flex flex-col justify-between">
              <div className="mb-5">
                <h3 className="font-heading text-lg font-bold text-foreground mb-2">
                  Hashnode newsletter
                </h3>
                <p className="text-sm text-[#b2bbb6] leading-relaxed">
                  Get new engineering posts and release notes by email.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-3" noValidate>
                <label
                  htmlFor="newsletter-email"
                  className="text-xs font-medium text-[#d1d9d4]"
                >
                  Email address
                </label>
                <div className="flex flex-col sm:flex-row items-stretch gap-2 sm:gap-0">
                  <input
                    ref={inputRef}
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
                    className="flex-1 min-w-0 min-h-11 px-3.5 py-2.5 text-base sm:text-sm bg-black/50 border border-white/20 sm:border-r-0 text-foreground placeholder:text-[#8fa3af] focus-visible:outline-2 focus-visible:outline-lemon focus-visible:-outline-offset-2 transition-[border-color] duration-150"
                  />
                  <button
                    type="submit"
                    className="min-h-11 px-4 py-2.5 bg-lemon text-[#1a1a19] font-mono font-bold text-xs uppercase hover:bg-white focus-visible:outline-2 focus-visible:outline-white focus-visible:-outline-offset-2 active:scale-[0.97] transition-[background-color,transform] duration-150 shrink-0 cursor-target"
                  >
                    {isSubscribed ? "Opened" : "Subscribe"}
                  </button>
                </div>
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
                  className="inline-flex items-center min-h-11 font-mono text-xs text-lemon hover:underline focus-visible:outline-2 focus-visible:outline-lemon"
                >
                  RSS feed
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
