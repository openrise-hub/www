'use client';

import { useEffect, useRef, useState } from "react";
import { toast } from "@ui-sdk/react/toast";
import { GithubIcon, LinkedinIcon, MailIcon, ArrowRightIcon } from "@/components/ui";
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
    <section id="contact" className="py-28 px-6 relative border-t border-[rgba(249,233,0,0.12)]">
      <div className="max-w-6xl mx-auto">
        <div className="relative overflow-hidden rounded-none p-8 md:p-14 border border-[rgba(249,233,0,0.35)] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)] mb-16">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[rgba(45,45,43,0.9)] to-[rgba(30,30,29,0.95)]" />
          <div className="relative flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="max-w-2xl relative z-10">
              <span className="text-xs font-mono tracking-[0.28em] text-lemon uppercase font-semibold block mb-4">
                LAUNCHPAD
              </span>
              <h2 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground mb-6 font-sans">
                Ready to build?
              </h2>
              <p className="text-lg md:text-xl text-[#b2bbb6] mb-8 leading-relaxed">
                Explore our active repositories on GitHub, join community discussions, or contribute code to tools that make open-source development better for everyone.
              </p>

              <div className="flex flex-wrap gap-4">
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => captureEvent("contact_github_clicked")}
                  className="sing-cta sing-cta--primary cursor-target"
                >
                  <GithubIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Join on GitHub</span>
                  <ArrowRightIcon className="w-4 h-4 ml-1" aria-hidden="true" />
                </a>
                <a
                  href={siteConfig.links.mailto}
                  className="sing-cta sing-cta--ghost cursor-target"
                >
                  <MailIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Get in Touch</span>
                </a>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-center p-2 md:p-4">
              <Contact3DLogo />
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center justify-between gap-3 p-5 rounded-none bg-[rgba(36,36,35,0.72)] backdrop-blur-md border border-[rgba(249,233,0,0.18)] hover:border-lemon transition-[border-color,background-color] duration-200 group">
            <a
              href={siteConfig.links.mailto}
              className="flex items-center gap-4 min-w-0 flex-1 cursor-target"
            >
              <div className="w-10 h-10 shrink-0 rounded-none bg-lemon/10 border border-lemon/30 flex items-center justify-center text-lemon">
                <MailIcon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-mono text-[#9bb0bc] uppercase tracking-wider block">Email</span>
                <span className="text-sm font-semibold text-foreground group-hover:text-lemon transition-colors truncate block">
                  {siteConfig.email}
                </span>
              </div>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={copied ? `${siteConfig.email} copied` : `Copy ${siteConfig.email}`}
              className="shrink-0 px-3 min-h-9 border border-white/20 font-mono text-[0.68rem] uppercase tracking-wider text-[#d1d9d4] hover:border-lemon hover:text-lemon active:scale-[0.97] transition-[border-color,color,transform] duration-150 cursor-target"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("contact_org_clicked")}
            className="flex items-center gap-4 p-5 rounded-none bg-[rgba(36,36,35,0.72)] backdrop-blur-md border border-[rgba(249,233,0,0.18)] hover:border-lemon transition-[border-color,background-color] duration-200 cursor-target group"
          >
            <div className="w-10 h-10 shrink-0 rounded-none bg-lemon/10 border border-lemon/30 flex items-center justify-center text-lemon">
              <GithubIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-mono text-[#9bb0bc] uppercase tracking-wider block">Organization</span>
              <span className="text-sm font-semibold text-foreground group-hover:text-lemon transition-colors truncate block">
                github.com/openrise-hub
              </span>
            </div>
          </a>

          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => captureEvent("contact_linkedin_clicked")}
            className="flex items-center gap-4 p-5 rounded-none bg-[rgba(36,36,35,0.72)] backdrop-blur-md border border-[rgba(249,233,0,0.18)] hover:border-lemon transition-[border-color,background-color] duration-200 cursor-target group"
          >
            <div className="w-10 h-10 shrink-0 rounded-none bg-lemon/10 border border-lemon/30 flex items-center justify-center text-lemon">
              <LinkedinIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-mono text-[#9bb0bc] uppercase tracking-wider block">Network</span>
              <span className="text-sm font-semibold text-foreground group-hover:text-lemon transition-colors truncate block">
                LinkedIn / openrise-dev
              </span>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
