import type { Metadata } from "next";
import Link from "next/link";
import { Mark, Wordmark } from "@/components/brand/logo";
import { WaitlistForm } from "@/components/waitlist/waitlist-form";
import { EquinoxDisc } from "@/components/brand/equinox-disc";
import { SITE, WAITLIST_NOTICE } from "@/lib/site-config";
import { isWaitlistConfigured } from "@/lib/waitlist/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Get early access to Equinox, or help shape it as a design partner. Five quick fields. No commitment.",
};

const PERKS = [
  { title: "Early access", text: "Be among the first to try Equinox." },
  { title: "Shape the product", text: "Design partners help decide what we build." },
  { title: "No commitment", text: "Not a purchase, pilot or data agreement." },
];

export default function WaitlistPage() {
  return (
    <div className="waitlist-page">
      <header className="waitlist-header">
        <Link href="/" className="brand-link" aria-label="Equinox home">
          <Wordmark />
        </Link>
        <Link href="/" className="back-link">
          <span aria-hidden="true">←</span> Back to home
        </Link>
      </header>
      <main id="main" className="waitlist-main">
        <section className="waitlist-pitch" aria-labelledby="waitlist-title">
          <EquinoxDisc className="pitch-disc" />
          <span className="waitlist-mark" aria-hidden="true">
            <Mark size={40} />
          </span>
          <h1 id="waitlist-title">Join the Equinox waitlist</h1>
          <p className="waitlist-intro">Be among the first to explore Equinox as we build the future of healthcare data intelligence.</p>
          <ul className="perks">
            {PERKS.map((p) => (
              <li key={p.title}>
                <span className="perk-dot" aria-hidden="true" />
                <span>
                  <strong>{p.title}</strong>
                  {p.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <div className="waitlist-card">
          <WaitlistForm available={isWaitlistConfigured()} notice={WAITLIST_NOTICE.text} privacyNoticeUrl={SITE.privacyNoticeUrl} />
        </div>
      </main>
      <footer className="waitlist-footer">
        <p>{SITE.stageDisclosure}</p>
      </footer>
    </div>
  );
}
