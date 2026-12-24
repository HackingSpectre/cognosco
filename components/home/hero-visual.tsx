import { Mark } from "@/components/brand/logo";

// Hero centrepiece: four hospital systems orbit the equinox disc,
// and one real finding from the demo data surfaces on top.

const SYSTEMS = ["Registry", "Laboratory", "Pharmacy", "Billing"];

export function HeroVisual({ amount, minutes }: { amount: string; minutes: string }) {
  return (
    <div className="hv" aria-hidden="true">
      <div className="hv-disc">
        <span className="hv-orbit" />
        <span className="hv-core">
          <Mark size={56} />
        </span>
      </div>
      {SYSTEMS.map((s, i) => (
        <span key={s} className={`hv-pill hv-pill-${i + 1}`}>
          <span className="hv-pill-dot" />
          {s}
        </span>
      ))}
      <div className="hv-card hv-card-main">
        <span className="hv-card-label">Found</span>
        <strong>{amount}</strong>
        <span>never billed</span>
      </div>
      <div className="hv-card hv-card-side">
        <span className="hv-card-label">Lab result</span>
        <strong>{minutes}</strong>
        <span>over target</span>
      </div>
    </div>
  );
}
