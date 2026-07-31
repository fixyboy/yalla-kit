import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import createMDX from "@next/mdx";
import { withSentryConfig } from "@sentry/nextjs";

const withNextIntl = createNextIntlPlugin();

// Blog posts are .mdx files imported dynamically (src/lib/blog.ts), not
// file-based pages, so pageExtensions stays default on purpose.
// Plugins are given as STRINGS: the kit devs with Turbopack, which cannot
// receive JavaScript plugin functions (see the Next.js MDX guide).
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: [],
  },
});

/**
 * Security headers applied to every response. These are the universally
 * safe ones: they harden the app without depending on which optional
 * providers you enable, so they never silently break a feature.
 *
 * A Content-Security-Policy is deliberately NOT enforced here. A correct
 * CSP depends on your choices (analytics host, embedded video domains in
 * hero-video-dialog, Sentry, etc.), and next-themes injects an inline
 * script that a strict policy blocks without per-request nonces. Shipping
 * a wrong CSP silently breaks pages, which is worse than none for a
 * non-technical founder. To add one: generate nonces in src/proxy.ts and
 * set `Content-Security-Policy` here to match your enabled providers, then
 * test every page. See docs/deployment.md.
 */
const securityHeaders = [
  // Force HTTPS for two years, including subdomains. Ignored on http
  // localhost, so it is safe in development.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Stop browsers from MIME-sniffing a response away from its declared type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Disallow being framed by other sites (clickjacking protection).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Send only the origin on cross-origin requests, full URL same-origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Deny powerful APIs by default; opt back in per-feature if you need them.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // Produces the minimal server bundle copied by the production Dockerfile.
  output: "standalone",
  // The isolated Playwright server uses 127.0.0.1 instead of localhost.
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

const config = withNextIntl(withMDX(nextConfig));

// Only wrap with Sentry's build plugin when a DSN is set, so unconfigured
// builds stay clean and dependency-free. Source maps upload only when
// SENTRY_ORG/PROJECT and an auth token are also present.
export default process.env.SENTRY_DSN
  ? withSentryConfig(config, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      silent: !process.env.CI,
      // Hide the Sentry SDK from source maps served to the browser.
      widenClientFileUpload: true,
      disableLogger: true,
    })
  : config;
