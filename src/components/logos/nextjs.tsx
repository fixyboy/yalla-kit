/**
 * Official Next.js mark. Circle follows the text color; the inner glyph is
 * drawn with --background so it stays correct in light and dark mode.
 */
export function NextjsLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 180"
      className={className}
      aria-hidden
    >
      <mask
        id="nextjs-logo-mask"
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="180"
        height="180"
        style={{ maskType: "alpha" }}
      >
        <circle cx="90" cy="90" r="90" fill="black" />
      </mask>
      <g mask="url(#nextjs-logo-mask)">
        <circle cx="90" cy="90" r="90" fill="currentColor" />
        <path
          d="M149.508 157.52L69.142 54H54V125.97H66.1136V69.3836L139.999 164.845C143.333 162.614 146.509 160.165 149.508 157.52Z"
          fill="url(#nextjs-logo-grad-1)"
        />
        <rect
          x="115"
          y="54"
          width="12"
          height="72"
          fill="url(#nextjs-logo-grad-2)"
        />
      </g>
      <defs>
        <linearGradient
          id="nextjs-logo-grad-1"
          gradientUnits="userSpaceOnUse"
          x1="109"
          x2="144.5"
          y1="116.5"
          y2="160.5"
        >
          <stop stopColor="var(--background)" />
          <stop offset="1" stopColor="var(--background)" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="nextjs-logo-grad-2"
          gradientUnits="userSpaceOnUse"
          x1="121"
          x2="120.799"
          y1="54"
          y2="106.875"
        >
          <stop stopColor="var(--background)" />
          <stop offset="1" stopColor="var(--background)" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
