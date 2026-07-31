"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";

interface Avatar {
  imageUrl: string;
  profileUrl: string;
}

interface AvatarCirclesProps {
  className?: string;
  /** Rendered as a "+N" bubble after the avatars. */
  numPeople?: number;
  avatarUrls: Avatar[];
}

/**
 * Overlapping avatar row for social proof. Tailwind v4's -space-x-* uses
 * logical margins, so the overlap mirrors automatically under RTL.
 * Remote avatar images need next.config.ts images.remotePatterns; local
 * files under /public work out of the box.
 */
export function AvatarCircles({
  numPeople,
  className,
  avatarUrls,
}: AvatarCirclesProps) {
  return (
    <div className={cn("z-10 flex -space-x-4", className)}>
      {avatarUrls.map((url, index) => (
        <a
          key={index}
          href={url.profileUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image
            className="size-10 rounded-full border-2 border-background"
            src={url.imageUrl}
            width={40}
            height={40}
            alt={`Avatar ${index + 1}`}
          />
        </a>
      ))}
      {(numPeople ?? 0) > 0 && (
        <span className="flex size-10 items-center justify-center rounded-full border-2 border-background bg-primary text-center text-xs font-medium text-primary-foreground">
          +{numPeople}
        </span>
      )}
    </div>
  );
}
