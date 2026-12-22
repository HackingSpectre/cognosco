import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { SITE } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div className="site-footer-brand">
          <Wordmark size={24} />
          <p>Clarity from the data your hospital already has.</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="eyebrow">Explore</h2>
          <ul>
            <li><Link href="/#platform">Platform</Link></li>
            <li><Link href="/#how-it-works">How it works</Link></li>
            <li><Link href="/demo">Live demo</Link></li>
            <li><Link href="/#about">About</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="eyebrow">Get involved</h2>
          <ul>
            <li><Link href="/waitlist">Join the Waitlist</Link></li>
            <li><Link href="/waitlist">Become a design partner</Link></li>
            {SITE.contactEmail ? (
              <li><a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a></li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="container site-footer-notes">
        <p>{SITE.stageDisclosure}</p>
        <p>
          The waitlist stores only your name, email, organization, role and partner interest, so we can follow up.
          {SITE.privacyNoticeUrl ? (
            <>
              {" "}
              <a href={SITE.privacyNoticeUrl}>Privacy notice</a>.
            </>
          ) : null}
        </p>
        <p>© {new Date().getFullYear()} Equinox</p>
      </div>
    </footer>
  );
}
