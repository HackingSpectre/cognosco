"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/logo";

const NAV = [
  { href: "/#platform", label: "Platform" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/demo", label: "Demo" },
  { href: "/#about", label: "About" },
];

/** A floating, shadowed header. Pages render a matching spacer so content starts below it. */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className={`site-header${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}>
        <div className="site-header-card">
          <div className="site-header-inner">
            <Link href="/" className="brand-link" aria-label="Equinox home">
              <Wordmark />
            </Link>
            <nav aria-label="Primary" className="site-nav">
              <ul>
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Link href="/waitlist" className="btn btn-primary btn-sm site-header-cta">
              Join the Waitlist
            </Link>
            <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              <span aria-hidden="true" className={`menu-icon${open ? " is-open" : ""}`}>
                <span />
                <span />
              </span>
            </button>
          </div>
          <nav id="mobile-nav" aria-label="Mobile" className="mobile-nav" hidden={!open}>
            <ul>
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setOpen(false)}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/waitlist" className="btn btn-primary btn-block" onClick={() => setOpen(false)}>
                  Join the Waitlist
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      {overlay ? null : <div className="header-spacer" aria-hidden="true" />}
    </>
  );
}
