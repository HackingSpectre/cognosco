import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { DemoApp } from "@/components/demo/demo-app";

export const metadata: Metadata = {
  title: "Live demo",
  description:
    "Connect four hospital systems, run the analysis and trace every finding back to its source records.",
};

export default function DemoPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="demo-main">
        <DemoApp />
      </main>
      <SiteFooter />
    </>
  );
}
