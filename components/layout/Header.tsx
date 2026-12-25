'use client';

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import { MenuIcon, XIcon } from "../ui/icons";

const navLinks = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#constellation" },
  { label: "Community", href: "#community" },
  { label: "Blog", href: "#blog" },
  { label: "Contact", href: "#contact" },
];

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const navigate = (href: string) => {
    window.history.replaceState(null, "", href);
    window.dispatchEvent(new CustomEvent("openrise-nav", { detail: { target: href } }));
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (isMenuOpen) {
      setIsMenuOpen(false);
    }
    navigate(href);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full flex justify-center pt-2 pointer-events-none">
      <div
        className={`w-full max-w-6xl flex items-center justify-between px-6 py-4 pointer-events-auto transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
          isScrolled
            ? "bg-background/85 backdrop-blur-md shadow-sm"
            : "bg-background/0 backdrop-blur-none shadow-none"
        }`}
      >
        <button
          type="button"
          onClick={() => navigate("#start")}
          aria-label="Openrise home, scroll to top"
          className="inline-flex items-center min-h-11 pr-2 focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-transform duration-150 cursor-target"
        >
          <Image
            src="/OpenriseWhiteTextNoBG.svg"
            alt="Openrise"
            width={160}
            height={32}
            priority
            className="h-6 w-auto select-none"
          />
        </button>

        <nav className="hidden md:flex items-center gap-2" aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="text-base text-[#b8c4cc] hover:text-foreground hover:bg-white/10 focus-visible:text-foreground focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] px-3 py-2 min-h-11 inline-flex items-center transition-[color,background-color,transform] duration-150 cursor-target"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="md:hidden">
          <Drawer side="right" open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <DrawerTrigger
              aria-label="Open navigation menu"
              className="w-11 h-11 flex items-center justify-center border border-white/20 text-foreground hover:border-lemon hover:text-lemon focus-visible:border-lemon focus-visible:text-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-[color,border-color,transform] duration-150 cursor-target"
            >
              <MenuIcon className="w-5 h-5" aria-hidden="true" />
            </DrawerTrigger>
            <DrawerBackdrop className="openrise-backdrop" />
            <DrawerContent className="openrise-drawer" initialFocus="content">
              <div className="flex items-center justify-between pb-6 border-b border-white/10">
                <DrawerTitle className="font-mono text-sm font-semibold text-lemon">
                  Navigation
                </DrawerTitle>
                <DrawerClose
                  aria-label="Close navigation menu"
                  className="w-11 h-11 flex items-center justify-center border border-white/20 text-foreground hover:border-lemon hover:text-lemon focus-visible:border-lemon focus-visible:text-lemon focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-[color,border-color,transform] duration-150"
                >
                  <XIcon className="w-5 h-5" aria-hidden="true" />
                </DrawerClose>
              </div>
              <nav className="flex flex-col gap-2 py-8" aria-label="Mobile navigation">
                {navLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="min-h-12 flex items-center px-2 text-2xl font-bold text-foreground hover:text-lemon border-b border-white/5 transition-colors duration-150"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
    </header>
  );
}
