"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startPack } from "@/app/actions";

const SAMPLES = [
  { id: "pharmacy" as const, title: "A pharmacy and shop", text: "Many branches. Sales, stock, payments, the bank, and staff." },
  { id: "distributor" as const, title: "A distributor", text: "Many depots. Invoices, stock, and collections." },
  { id: "clinics" as const, title: "A clinic group", text: "Many sites. Bills, supplies, and the front desk." },
  { id: "payments" as const, title: "A payments business", text: "Transfers and mobile money, on the same steps." },
];

export function Welcome() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function open(pack: (typeof SAMPLES)[number]["id"]) {
    setBusy(true);
    await startPack(pack);
    router.refresh();
  }

  return (
    <main className="welcome">
      <p className="kicker">Cognosco</p>
      <h1>See the whole business.</h1>
      <p className="lede">
        One platform for any organisation whose records are scattered. Open a sample and walk from the sources to the decision.
      </p>
      <section className="welcome-side">
        {SAMPLES.map((sample) => (
          <button className="welcome-card" key={sample.id} disabled={busy} onClick={() => open(sample.id)}>
            <h3>{sample.title}</h3>
            <p>{sample.text}</p>
          </button>
        ))}
      </section>
    </main>
  );
}
