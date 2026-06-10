/** Official Vercel mark. Follows the text color so it works in dark mode. */
export function VercelLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 222"
      className={className}
      aria-hidden
    >
      <path fill="currentColor" d="m128 0 128 221.705H0z" />
    </svg>
  );
}
