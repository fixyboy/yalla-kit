import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ar from "../../messages/ar.json";

/**
 * Guards against the most common i18n regression: adding a string to one
 * locale and forgetting the other. Compares the full key trees of all
 * message files in both directions.
 */

type Messages = Record<string, unknown>;

function collectKeys(obj: Messages, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") {
      return collectKeys(value as Messages, path);
    }
    return [path];
  });
}

describe("message files", () => {
  const enKeys = collectKeys(en).sort();
  const arKeys = collectKeys(ar).sort();

  it("ar has every key that en has", () => {
    const missing = enKeys.filter((k) => !arKeys.includes(k));
    expect(missing).toEqual([]);
  });

  it("en has every key that ar has", () => {
    const missing = arKeys.filter((k) => !enKeys.includes(k));
    expect(missing).toEqual([]);
  });

  it("no message value is an empty string", () => {
    const empty = (keys: string[], messages: Messages, label: string) =>
      keys
        .filter((path) => {
          const value = path
            .split(".")
            .reduce<unknown>((acc, k) => (acc as Messages)?.[k], messages);
          return value === "";
        })
        .map((path) => `${label}:${path}`);

    expect([...empty(enKeys, en, "en"), ...empty(arKeys, ar, "ar")]).toEqual(
      [],
    );
  });
});
