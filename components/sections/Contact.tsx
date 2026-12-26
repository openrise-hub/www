'use client';

import { useEffect, useRef, useState } from "react";
import { toast } from "@ui-sdk/react/toast";
import { GithubIcon, LinkedinIcon, MailIcon } from "@/components/ui";
import Contact3DLogo from "@/components/ui/Contact3DLogo";
import { captureEvent } from "@/components/providers/PostHogProvider";
import { siteConfig } from "@/lib";

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopied(true);
      captureEvent("contact_email_copied");
      toast.success("Email copied", {
        description: siteConfig.email,
      });
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 3000);
    } catch {
      toast.warning("Copy unavailable", {
        description: `Use ${siteConfig.email} directly.`,
      });
    }
  };

  return (
    <section id="contact" className="py-24 px-6 relative border-t border-white/10">
      <div className="max-w-6xl mx-auto">
        <div className="relative overflow-hidden rounded-none p-6 sm:p-8 md:p-14 border border-white/16 mb-12">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[rgba(45,45,43,0.9)] to-[rgba(28,28,27,0.96)]" />
          <div className="relative flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="max-w-2xl relative z-10">
              <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-5">
                Work with Openrise
              </h2>
              <p className="text-lg text-[#b2bbb6] mb-8 leading-relaxed">
                Open an issue, review a pull request, or email maintainers directly.
              </p>

              <div className="flex flex-wrap gap-4">
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => captureEvent("contact_github_clicked")}
                  className="sing-cta sing-cta--primary w-full sm:w-auto cursor-target"
                >
                  <GithubIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Open GitHub organization</span>
                </a>
                <a
                  href={siteConfig.links.mailto}
                  className="sing-cta sing-cta--ghost w-full sm:w-auto cursor-target"
                >
                  <MailIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Email {siteConfig.email}</span>
                </a>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-center p-2 md:p-4">
              <Contact3DLogo />
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-[60px] bg-[#1c1c1b] border border-white/14 hover:border-lemon focus-within:border-lemon transition-[border-color] duration-150">
            <a
              href={siteConfig.links.mailto}
              className="flex items-center gap-3 min-w-0 min-h-[44px] flex-1 focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] transition-transform duration-150 cursor-target"
            >
              <MailIcon className="w-5 h-5 text-lemon shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-[#9bb0bc] block">Email</span>
                <span className="text-sm font-semibold text-foreground [overflow-wrap:anywhere] block">
                  {siteConfig.email}
                </span>
              </div>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={copied ? `${siteConfig.email} copied` : `Copy ${siteConfig.email}`}
              className="shrink-0 px-3 min-h-11 border border-white/20 font-mono text-xs text-[#d1d9d4] hover:border-lemon hover:text-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-[border-color,color,transform] duration-150 cursor-target"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("contact_org_clicked")}
            className="flex items-center justify-between gap-3 px-4 py-3 min-h-[60px] bg-[#1c1c1b] border border-white/14 hover:border-lemon focus-visible:border-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] transition-[border-color,transform] duration-150 cursor-target"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GithubIcon className="w-5 h-5 text-lemon shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-[#9bb0bc] block">Organization</span>
                <span className="text-sm font-semibold text-foreground [overflow-wrap:anywhere] block">
                  github.com/openrise-hub
                </span>
              </div>
            </div>
            <span aria-hidden="true" className="text-slate text-base leading-none shrink-0">
              ›
            </span>
          </a>

          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("contact_linkedin_clicked")}
            className="flex items-center justify-between gap-3 px-4 py-3 min-h-[60px] bg-[#1c1c1b] border border-white/14 hover:border-lemon focus-visible:border-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.98] transition-[border-color,transform] duration-150 cursor-target"
          >
            <div className="flex items-center gap-3 min-w-0">
              <LinkedinIcon className="w-5 h-5 text-lemon shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-[#9bb0bc] block">LinkedIn</span>
                <span className="text-sm font-semibold text-foreground [overflow-wrap:anywhere] block">
                  openrise-dev
                </span>
              </div>
            </div>
            <span aria-hidden="true" className="text-slate text-base leading-none shrink-0">
              ›
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
