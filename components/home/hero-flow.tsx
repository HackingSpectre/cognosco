import { Mark } from "@/components/brand/logo";

// Original illustration: four disconnected hospital systems flow into one
// intelligence layer, which surfaces findings for people to act on.

const SOURCES = [
  { label: "Patient registry", key: "ENC-0011" },
  { label: "Laboratory", key: "LAB-0011" },
  { label: "Pharmacy", key: "“ enc_0011 ”" },
  { label: "Billing", key: "no charge" },
];

const FINDINGS = [
  { label: "Unbilled service", tag: "Revenue" },
  { label: "Slow lab result", tag: "Operations" },
  { label: "Possible duplicate", tag: "Data quality" },
];

function Connectors({ from, to }: { from: number[]; to: number[] }) {
  const paths: string[] = [];
  for (const a of from) for (const b of to) paths.push(`M0 ${a} C 55 ${a}, 45 ${b}, 100 ${b}`);
  return (
    <svg className="flow-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {paths.map((d, i) => (
        <g key={d}>
          <path d={d} className="flow-link" vectorEffect="non-scaling-stroke" />
          <path d={d} className="flow-pulse" vectorEffect="non-scaling-stroke" pathLength={100} style={{ animationDelay: `${i * 0.45}s` }} />
        </g>
      ))}
    </svg>
  );
}

export function HeroFlow() {
  return (
    <figure className="flow" aria-labelledby="flow-caption">
      <ol className="flow-col flow-sources" aria-label="Your existing systems">
        {SOURCES.map((s, i) => (
          <li key={s.label} className="flow-node" style={{ ["--i" as string]: i }}>
            <span className="flow-dot" aria-hidden="true" />
            <span className="flow-node-text">
              <span className="flow-node-label">{s.label}</span>
              <span className="flow-node-key mono">{s.key}</span>
            </span>
          </li>
        ))}
      </ol>
      <Connectors from={[12.5, 37.5, 62.5, 87.5]} to={[50]} />
      <div className="flow-core">
        <span className="flow-core-ring" aria-hidden="true">
          <span className="flow-core-orbit" />
          <span className="flow-core-disc">
            <Mark size={50} />
          </span>
        </span>
        <span className="flow-core-title">Equinox</span>
        <span className="flow-core-steps mono">link · check · explain</span>
      </div>
      <Connectors from={[50]} to={[16.667, 50, 83.333]} />
      <ol className="flow-col flow-findings" aria-label="What you see">
        {FINDINGS.map((f, i) => (
          <li key={f.label} className="flow-node flow-finding" style={{ ["--i" as string]: i + 4 }}>
            <span className="flow-node-text">
              <span className="flow-node-key mono">{f.tag}</span>
              <span className="flow-node-label">{f.label}</span>
            </span>
          </li>
        ))}
      </ol>
      <figcaption id="flow-caption" className="sr-only">
        Four hospital systems flow into Equinox, which surfaces findings for your team.
      </figcaption>
    </figure>
  );
}
