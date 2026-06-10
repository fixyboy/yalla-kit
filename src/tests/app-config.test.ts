import { describe, expect, it } from "vitest";
import { appConfig, isRtl } from "@/config/app.config";

describe("app config", () => {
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
