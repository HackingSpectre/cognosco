// Two crossing tapes of scrolling words: a solid black band over a white one.
// Decorative only; the words repeat the page's story.

const BLACK = ["Registry", "Laboratory", "Pharmacy", "Billing", "One patient", "One picture"];
const WHITE = ["Connect", "Clean", "Link", "Detect", "Explain", "Act"];

function Track({ words }: { words: string[] }) {
  const loop = [...words, ...words];
  return (
    <div className="tape-track">
      {loop.map((w, i) => (
        <span key={i} className="tape-item">
          {w}
          <span className="tape-dot" />
        </span>
      ))}
    </div>
  );
}

export function Tape() {
  return (
    <div className="tape" aria-hidden="true">
      <div className="tape-band tape-white">
        <Track words={WHITE} />
      </div>
      <div className="tape-band tape-black">
        <Track words={BLACK} />
      </div>
    </div>
  );
}
