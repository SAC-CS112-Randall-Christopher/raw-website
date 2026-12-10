"use client";

import { useEffect, useRef, useState } from "react";

type DemoPlayerProps = {
  vendor: string;
  title: string;
  videoId: string;
  start?: number;
};

export function DemoPlayer({ vendor, title, videoId, start }: DemoPlayerProps) {
  const [loaded, setLoaded] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (loaded) frame.current?.focus({ preventScroll: true });
  }, [loaded]);

  const params = new URLSearchParams({ autoplay: "1", playsinline: "1" });
  if (start) params.set("start", String(start));

  return (
    <div className="demo-video">
      {loaded ? (
        <iframe
          ref={frame}
          src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
          title={`${vendor} video: ${title}`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" className="demo-play" onClick={() => setLoaded(true)} aria-describedby="demos-video-note">
          <span className="demo-play-icon" aria-hidden="true" />
          <span>Play {vendor} demo</span>
        </button>
      )}
    </div>
  );
}
