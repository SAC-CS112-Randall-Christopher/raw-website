"use client";

import { useEffect, useRef, useState } from "react";
import { subscribeToGoogleAnalyticsPreference } from "../../lib/google-analytics";
import { demoPlayAllowed, recordDemoPlay } from "../../lib/marketing-client";
import type { VendorDemoId } from "../../lib/vendor-demos";

type YouTubePlayer = { getPlayerState(): number; destroy(): void };
type YouTubeAPI = {
  Player: new (frame: HTMLIFrameElement, options: {
    events: {
      onReady(event: { target: YouTubePlayer }): void;
      onStateChange(event: { data: number }): void;
    };
  }) => YouTubePlayer;
  PlayerState: { PLAYING: number };
};
type YouTubeWindow = Window & { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void };

let youtubeAPI: Promise<YouTubeAPI | undefined> | undefined;

function loadYouTubeAPI() {
  const browser = window as YouTubeWindow;
  if (browser.YT?.Player) return Promise.resolve(browser.YT);

  youtubeAPI ??= new Promise(resolve => {
    const previous = browser.onYouTubeIframeAPIReady;
    const script = document.createElement("script");
    const finish = (api?: YouTubeAPI) => {
      if (browser.onYouTubeIframeAPIReady === onReady) browser.onYouTubeIframeAPIReady = previous;
      resolve(api);
    };
    const onReady = () => {
      finish(browser.YT);
      previous?.();
    };
    browser.onYouTubeIframeAPIReady = onReady;

    // No YouTube API request until a visitor with analytics enabled opens a player.
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.referrerPolicy = "strict-origin-when-cross-origin";
    script.addEventListener("error", () => finish(), { once: true });
    document.head.append(script);
  });
  return youtubeAPI;
}

type DemoPlayerProps = {
  demoId: VendorDemoId;
  vendor: string;
  title: string;
  videoId: string;
  start?: number;
};

export function DemoPlayer({ demoId, vendor, title, videoId, start }: DemoPlayerProps) {
  // The embed URL stays fixed for this playback, even if the preference changes.
  const [source, setSource] = useState<{ url: string; measure: boolean } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const element = frame.current;
    if (!source || !element) return;
    element.focus({ preventScroll: true });
    if (!source.measure || !demoPlayAllowed()) return;

    let enabled = true;
    let player: YouTubePlayer | undefined;
    const stopOnWithdrawal = subscribeToGoogleAnalyticsPreference(() => {
      if (!demoPlayAllowed()) enabled = false;
    });

    void loadYouTubeAPI().then(api => {
      if (!enabled || !api || !demoPlayAllowed()) return;

      const onPlay = (state: number) => {
        if (!enabled || state !== api.PlayerState.PLAYING) return;
        enabled = false;
        recordDemoPlay(demoId);
      };

      player = new api.Player(element, {
        events: {
          // Playback may already have started while the API script was loading.
          onReady: event => onPlay(event.target.getPlayerState?.()),
          onStateChange: event => onPlay(event.data),
        },
      });
    }).catch(() => { /* The iframe and direct link remain usable if the API fails. */ });

    return () => {
      enabled = false;
      stopOnWithdrawal();
      // React owns the iframe. Release the API's reference after React detaches it.
      queueMicrotask(() => {
        if (!element.isConnected) player?.destroy();
      });
    };
  }, [demoId, source]);

  function play() {
    const measure = demoPlayAllowed();
    const params = new URLSearchParams({ autoplay: "1", playsinline: "1" });
    if (start) params.set("start", String(start));
    if (measure) {
      params.set("enablejsapi", "1");
      params.set("origin", window.location.origin);
    }
    setSource({ url: `https://www.youtube-nocookie.com/embed/${videoId}?${params}`, measure });
  }

  return (
    <div className="demo-video">
      {source ? (
        <iframe
          ref={frame}
          src={source.url}
          title={`${vendor} video: ${title}`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" className="demo-play" onClick={play} aria-describedby="demos-video-note">
          <span className="demo-play-icon" aria-hidden="true" />
          <span>Play {vendor} demo</span>
        </button>
      )}
    </div>
  );
}
