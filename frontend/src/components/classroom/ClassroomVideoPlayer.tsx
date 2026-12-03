"use client";

import { Film } from "lucide-react";
import type { ClassroomVideoProvider } from "@/types";

interface ClassroomVideoPlayerProps {
  videoUrl: string;
  videoProvider?: ClassroomVideoProvider;
  thumbnail?: string;
  title: string;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) {
        return url;
      }
      const v = parsed.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function getVimeoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes("vimeo.com")) return null;
    if (parsed.hostname.includes("player.vimeo.com")) return url;
    const segments = parsed.pathname.split("/").filter(Boolean);
    const id = segments[segments.length - 1];
    return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
  } catch {
    return null;
  }
}

export function ClassroomVideoPlayer({
  videoUrl,
  videoProvider,
  thumbnail,
  title,
}: ClassroomVideoPlayerProps) {
  if (!videoUrl) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] text-center">
        <Film className="mb-2 h-10 w-10 text-[#6B8F71]" />
        <p className="text-sm font-medium text-[#1F2937]">No video source attached</p>
        <p className="mt-1 text-xs text-[#6B7280]">
          The instructor has not added a video URL for this class yet.
        </p>
      </div>
    );
  }

  const ytEmbed =
    videoProvider === "youtube" || videoUrl.includes("youtu")
      ? getYouTubeEmbedUrl(videoUrl)
      : null;

  if (ytEmbed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-black">
        <iframe
          src={ytEmbed}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  const vimeoEmbed =
    videoProvider === "vimeo" || videoUrl.includes("vimeo.com")
      ? getVimeoEmbedUrl(videoUrl)
      : null;

  if (vimeoEmbed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-black">
        <iframe
          src={vimeoEmbed}
          title={title}
          className="h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-black">
      <video
        key={videoUrl}
        src={videoUrl}
        poster={thumbnail || undefined}
        controls
        playsInline
        preload="metadata"
        className="h-full w-full object-contain"
      >
        Your browser does not support HTML5 video playback.
      </video>
    </div>
  );
}
