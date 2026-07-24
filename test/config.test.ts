import { describe, expect, it } from "vitest";
import { defineLinks } from "../src/config";

describe("defineLinks", () => {
  it("accepts a safe link definition", () => {
    expect(
      defineLinks({
        launch_2026: {
          destination: "https://example.com/product",
          status: 307,
          defaults: { utm_source: "shortlink" },
        },
      }),
    ).toHaveProperty("launch_2026");
  });

  it.each([
    ["unsafe protocol", { ok: { destination: "javascript:alert(1)" } }],
    ["embedded credentials", { ok: { destination: "https://user:pass@example.com" } }],
    ["invalid slug", { "not/a/slug": { destination: "https://example.com" } }],
    ["reserved slug", { health: { destination: "https://example.com" } }],
    ["oversized slug", { ["x".repeat(97)]: { destination: "https://example.com" } }],
    ["invalid status", { ok: { destination: "https://example.com", status: 301 as 302 } }],
  ])("rejects %s", (_name, value) => {
    expect(() => defineLinks(value)).toThrow();
  });

  it("does not echo a malformed destination that may contain secrets", () => {
    const destination = "https://user:secret@example.com/path?token=private";

    expect(() =>
      defineLinks({ campaign: { destination } }),
    ).toThrowError('Destination for "campaign" must not contain credentials');

    try {
      defineLinks({ campaign: { destination } });
    } catch (error) {
      expect(String(error)).not.toContain("secret");
      expect(String(error)).not.toContain("private");
    }
  });
});
