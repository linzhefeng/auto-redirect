import { describe, expect, it } from "vitest";
import { defineLinks } from "../src/config";
import { mergeDestination, routeRequest } from "../src/redirect";

const links = defineLinks({
  launch: {
    destination: "https://example.com/product?plan=pro",
    status: 307,
    defaults: {
      utm_source: "shortlink",
      utm_medium: "redirect",
    },
  },
  docs: {
    destination: "https://example.com/docs",
  },
});

describe("mergeDestination", () => {
  it("keeps destination params, applies defaults, and accepts incoming attribution", () => {
    const result = mergeDestination(
      "https://example.com/product?plan=pro",
      { plan: "free", utm_source: "shortlink", utm_medium: "redirect" },
      new URLSearchParams("plan=enterprise&utm_source=partner&coupon=SUMMER"),
    );

    expect(result.searchParams.get("plan")).toBe("pro");
    expect(result.searchParams.get("utm_source")).toBe("partner");
    expect(result.searchParams.get("utm_medium")).toBe("redirect");
    expect(result.searchParams.get("coupon")).toBe("SUMMER");
  });

  it("preserves repeated incoming values", () => {
    const result = mergeDestination(
      "https://example.com",
      {},
      new URLSearchParams("tag=one&tag=two"),
    );

    expect(result.searchParams.getAll("tag")).toEqual(["one", "two"]);
  });

  it("treats an explicit empty incoming value as an override", () => {
    const result = mergeDestination(
      "https://example.com",
      { utm_source: "shortlink" },
      new URLSearchParams("utm_source="),
    );

    expect(result.searchParams.get("utm_source")).toBe("");
  });
});

describe("routeRequest", () => {
  it("returns the configured redirect", () => {
    const result = routeRequest(
      new Request("https://go.example/launch?utm_source=partner"),
      links,
    );

    expect(result.response.status).toBe(307);
    const location = new URL(result.response.headers.get("location")!);
    expect(location.origin + location.pathname).toBe("https://example.com/product");
    expect(Object.fromEntries(location.searchParams)).toEqual({
      plan: "pro",
      utm_medium: "redirect",
      utm_source: "partner",
    });
    expect(result.resolved?.slug).toBe("launch");
  });

  it("uses 302 by default", () => {
    const result = routeRequest(new Request("https://go.example/docs"), links);
    expect(result.response.status).toBe(302);
  });

  it("returns health without resolving a click", async () => {
    const result = routeRequest(new Request("https://go.example/health"), links);
    expect(result.response.status).toBe(200);
    await expect(result.response.json()).resolves.toEqual({ status: "ok" });
    expect(result.resolved).toBeUndefined();
  });

  it.each([
    ["unknown slug", new Request("https://go.example/missing"), 404],
    ["nested path", new Request("https://go.example/launch/more"), 404],
    ["trailing slash", new Request("https://go.example/launch/"), 404],
    ["leading empty segment", new Request("https://go.example//launch"), 404],
    ["unsupported method", new Request("https://go.example/launch", { method: "POST" }), 405],
  ])("handles %s", (_name, request, status) => {
    const result = routeRequest(request, links);
    expect(result.response.status).toBe(status);
  });

  it("supports HEAD without a response body", async () => {
    const result = routeRequest(
      new Request("https://go.example/launch", { method: "HEAD" }),
      links,
    );

    expect(result.response.status).toBe(307);
    expect(await result.response.text()).toBe("");
  });

  it.each(["constructor", "toString", "__proto__"])(
    "treats inherited property %s as an unknown slug",
    (slug) => {
      const result = routeRequest(
        new Request(`https://go.example/${slug}`),
        links,
      );

      expect(result.response.status).toBe(404);
      expect(result.resolved).toBeUndefined();
    },
  );
});
