"use client";

import { useState } from "react";

type Props = {
  url: string;
  poster: string | null;
  captionsUrl: string | null;
  title: string;
};

function embedFor(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") ?? (u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : null);
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0` : null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0` : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1` : null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Plays a self-hosted file with native controls, or loads a YouTube/Vimeo embed
 * only after the visitor presses play (no third-party request before that).
 * Never autoplays with sound on page load.
 */
export function VideoPlayer({ url, poster, captionsUrl, title }: Props) {
  const embed = embedFor(url);
  const [loaded, setLoaded] = useState(false);

  if (!embed) {
    return (
      <div className="video-frame">
        <video controls preload="none" poster={poster ?? undefined} playsInline>
          <source src={url} />
          {captionsUrl ? <track kind="captions" src={captionsUrl} srcLang="en" label="English" default /> : null}
          Your browser cannot play this video. <a href={url}>Download the walkthrough</a>.
        </video>
      </div>
    );
  }

  if (loaded) {
    return (
      <div className="video-frame">
        <iframe src={embed} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }

  return (
    <div className="video-frame video-facade" style={poster ? { backgroundImage: `url(${JSON.stringify(poster)})` } : undefined}>
      <button type="button" className="video-play" onClick={() => setLoaded(true)}>
        <span className="video-play-icon" aria-hidden="true" />
        <span>Play the walkthrough</span>
      </button>
      <p className="video-note">Loads the video from its host when you press play.</p>
    </div>
  );
}
