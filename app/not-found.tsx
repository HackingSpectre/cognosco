import Link from "next/link";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="section">
        <div className="container narrow">
          <p className="eyebrow">404</p>
          <h1>This page doesn’t exist.</h1>
          <p>
            Try the <Link href="/">homepage</Link>, the <Link href="/demo">interactive demo</Link> or the <Link href="/waitlist">waitlist</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
