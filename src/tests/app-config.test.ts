import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appConfig, isRtl, themes } from "@/config/app.config";

describe("app config", () => {
  it("theme is a registered theme", () => {
    expect(themes).toContain(appConfig.theme);
  });

  it("every non-neutral theme has light AND dark blocks in globals.css", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    for (const theme of themes) {
      if (theme === "neutral") continue;
      expect(css, `missing .theme-${theme}`).toContain(`.theme-${theme} {`);
      expect(css, `missing .dark.theme-${theme}`).toContain(
        `.dark.theme-${theme} {`,
      );
    }
  });

  it("theme pairs override the same properties (no light leaks in dark)", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    const propsOf = (selector: string): string[] => {
      const match = css.match(
        new RegExp(`(?<!\\.dark)\\${selector} \\{([^}]*)\\}`),
      );
      return [...(match?.[1] ?? "").matchAll(/--[\w-]+(?=:)/g)]
        .map((m) => m[0])
        .sort();
    };
    for (const theme of themes) {
      if (theme === "neutral") continue;
      const light = propsOf(`.theme-${theme}`);
      const darkMatch = css.match(
        new RegExp(`\\.dark\\.theme-${theme} \\{([^}]*)\\}`),
      );
      const dark = [...(darkMatch?.[1] ?? "").matchAll(/--[\w-]+(?=:)/g)]
        .map((m) => m[0])
        .sort();
      expect(dark, `.dark.theme-${theme} must mirror .theme-${theme}`).toEqual(
        light,
      );
    }
  });
  it("defaultLocale is one of the configured locales", () => {
    expect(appConfig.i18n.locales).toContain(appConfig.i18n.defaultLocale);
  });

  it("every rtl locale is a configured locale", () => {
    for (const rtl of appConfig.i18n.rtlLocales) {
      expect(appConfig.i18n.locales).toContain(rtl);
    }
  });

  it("every locale has a display name", () => {
    for (const locale of appConfig.i18n.locales) {
      expect(appConfig.i18n.localeNames[locale]).toBeTruthy();
    }
  });

  it("isRtl matches the config", () => {
    expect(isRtl("ar")).toBe(true);
    expect(isRtl("en")).toBe(false);
  });
});
