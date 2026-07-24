import type { LinkDefinition, LinkMap } from "./types";

const SLUG_PATTERN = /^[A-Za-z0-9_-]+$/;
const MAX_SLUG_BYTES = 96;
const RESERVED_SLUGS = new Set(["health"]);

function assertSafeDestination(slug: string, destination: string): void {
  let parsed: URL;

  try {
    parsed = new URL(destination);
  } catch {
    throw new Error(`Invalid destination URL for "${slug}"`);
  }

  if (parsed.protocol !== "https:") {
    throw new Error(`Destination for "${slug}" must use HTTPS`);
  }

  if (parsed.username || parsed.password) {
    throw new Error(`Destination for "${slug}" must not contain credentials`);
  }
}

function assertDefaults(defaults: LinkDefinition["defaults"]): void {
  for (const [key, value] of Object.entries(defaults ?? {})) {
    if (!key || /[\u0000-\u001F\u007F]/u.test(key)) {
      throw new Error("Default query parameter names must be non-empty and printable");
    }

    if (/[\u0000-\u001F\u007F]/u.test(value)) {
      throw new Error(`Default query parameter "${key}" must be printable`);
    }
  }
}

export function defineLinks(links: Record<string, LinkDefinition>): LinkMap {
  for (const [slug, link] of Object.entries(links)) {
    if (!SLUG_PATTERN.test(slug)) {
      throw new Error(`Invalid slug "${slug}"; use letters, numbers, "_" or "-"`);
    }
    if (new TextEncoder().encode(slug).byteLength > MAX_SLUG_BYTES) {
      throw new Error(`Invalid slug "${slug}"; maximum length is 96 bytes`);
    }
    if (RESERVED_SLUGS.has(slug)) {
      throw new Error(`Slug "${slug}" is reserved`);
    }

    assertSafeDestination(slug, link.destination);
    assertDefaults(link.defaults);

    if (link.status !== undefined && link.status !== 302 && link.status !== 307) {
      throw new Error(`Invalid redirect status for "${slug}": ${String(link.status)}`);
    }
  }

  return Object.freeze(links);
}
