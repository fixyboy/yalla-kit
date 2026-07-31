"use client";

import { cn } from "@/lib/utils";

interface ShineBorderProps {
  /** Border radius in px. */
  borderRadius?: number;
  /** Border width in px. */
  borderWidth?: number;
  /** Animation duration in seconds. */
  duration?: number;
  /** One color or a gradient stop list. */
  color?: string | string[];
  className?: string;
  children: React.ReactNode;
}

/**
 * Animated shining border around its children. The animation moves the
 * background position, so it is direction-agnostic (RTL-safe as is).
 * Keyframes live in globals.css (--animate-shine).
 */
export function ShineBorder({
  borderRadius = 8,
  borderWidth = 1,
  duration = 14,
  color = "#000000",
  className,
  children,
}: ShineBorderProps) {
  return (
    <div
      style={
        {
          "--border-radius": `${borderRadius}px`,
        } as React.CSSProperties
      }
      className={cn(
        "relative min-h-[60px] w-fit min-w-[300px] place-items-center rounded-(--border-radius) bg-background p-3 text-foreground",
        className,
      )}
    >
      <div
        style={
          {
            "--border-width": `${borderWidth}px`,
            "--border-radius": `${borderRadius}px`,
            "--duration": `${duration}s`,
            "--mask-linear-gradient": `linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)`,
            "--background-radial-gradient": `radial-gradient(transparent,transparent, ${Array.isArray(color) ? color.join(",") : color},transparent,transparent)`,
          } as React.CSSProperties
        }
        className={`pointer-events-none before:absolute before:inset-0 before:size-full before:rounded-(--border-radius) before:p-(--border-width) before:will-change-[background-position] before:content-[""] before:[-webkit-mask-composite:xor]! before:mask-exclude! before:[background-image:var(--background-radial-gradient)] before:bg-size-[300%_300%] before:[mask:var(--mask-linear-gradient)] motion-safe:before:animate-shine`}
      ></div>
      {children}
    </div>
  );
}
