"use client";

/**
 * Last-resort error boundary: catches errors thrown in the root layout,
 * which is why it must render its own <html>/<body>. It sits OUTSIDE the
 * locale provider, so copy is inlined bilingually rather than from
 * next-intl (same exemption as auth callbacks and API routes).
 *
 * No Sentry import here: keeping it dependency-free means the default
 * client bundle ships zero error-tracking code. When you enable browser
 * error tracking (rename instrumentation-client.ts.example), Sentry's
 * global handlers capture these root errors automatically.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "-apple-system, 'Segoe UI', Tahoma, Arial, sans-serif",
          background: "#f6f6f6",
          color: "#111",
        }}
      >
        <div style={{ maxWidth: 420, padding: 32, textAlign: "center" }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px" }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: 15, color: "#555", margin: "0 0 4px" }}>
            An unexpected error occurred. Please try again.
          </p>
          <p
            dir="rtl"
            style={{ fontSize: 15, color: "#555", margin: "0 0 20px" }}
          >
            حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "#111",
              color: "#fff",
              border: "none",
              padding: "10px 22px",
              borderRadius: 8,
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again / إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
