import type { MDXComponents } from "mdx/types";
import type { ReactNode } from "react";
import { slugifyHeading } from "@/lib/content-headings";

/**
 * Global MDX component overrides; REQUIRED by @next/mdx with the App
 * Router even when empty. Blog posts are styled by the `prose` classes
 * in the blog layout instead of per-element overrides, so custom
 * components only go here when a post needs something markdown can't do.
 */
function headingText(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }
  if (Array.isArray(children)) return children.map(headingText).join("");
  if (children && typeof children === "object" && "props" in children) {
    const element = children as { props?: { children?: ReactNode } };
    return headingText(element.props?.children);
  }
  return "";
}

const components: MDXComponents = {
  h2: ({ children, ...props }) => (
    <h2 id={slugifyHeading(headingText(children))} {...props}>
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 id={slugifyHeading(headingText(children))} {...props}>
      {children}
    </h3>
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
