import type { LinkMap, ResolvedLink } from "./types";

const JSON_HEADERS = {
  "cache-control": "no-store",
  "content-type": "application/json; charset=utf-8",
};

export interface RouteResult {
  response: Response;
  resolved?: ResolvedLink;
}

function json(status: number, body: Record<string, unknown>, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...JSON_HEADERS,
      ...extraHeaders,
    },
  });
}

export function mergeDestination(
  destination: string,
  defaults: Readonly<Record<string, string>>,
  incoming: URLSearchParams,
): URL {
  const result = new URL(destination);
  const lockedKeys = new Set<string>();
  result.searchParams.forEach((_value, key) => lockedKeys.add(key));

  for (const [key, value] of Object.entries(defaults)) {
    if (!result.searchParams.has(key)) {
      result.searchParams.set(key, value);
    }
  }

  const replacedKeys = new Set<string>();
  incoming.forEach((value, key) => {
    if (lockedKeys.has(key)) {
      return;
    }

    if (!replacedKeys.has(key)) {
      result.searchParams.delete(key);
      replacedKeys.add(key);
    }
    result.searchParams.append(key, value);
  });

  return result;
}

function parseSlug(pathname: string): string | undefined {
  const match = /^\/([A-Za-z0-9_-]+)$/u.exec(pathname);
  return match?.[1];
}

export function routeRequest(request: Request, links: LinkMap): RouteResult {
  const method = request.method.toUpperCase();

  if (method !== "GET" && method !== "HEAD") {
    return {
      response: json(
        405,
        { error: "method_not_allowed" },
        { allow: "GET, HEAD" },
      ),
    };
  }

  const requestUrl = new URL(request.url);

  if (requestUrl.pathname === "/health") {
    return {
      response: method === "HEAD"
        ? new Response(null, { status: 200, headers: JSON_HEADERS })
        : json(200, { status: "ok" }),
    };
  }

  const slug = parseSlug(requestUrl.pathname);
  const link = slug && Object.hasOwn(links, slug) ? links[slug] : undefined;

  if (!slug || !link) {
    return {
      response: method === "HEAD"
        ? new Response(null, { status: 404, headers: JSON_HEADERS })
        : json(404, { error: "link_not_found" }),
    };
  }

  const destination = mergeDestination(
    link.destination,
    link.defaults ?? {},
    requestUrl.searchParams,
  );
  const status = link.status ?? 302;

  return {
    response: new Response(null, {
      status,
      headers: {
        "cache-control": "no-store",
        location: destination.toString(),
        "referrer-policy": "no-referrer",
      },
    }),
    resolved: {
      slug,
      destination,
      status,
    },
  };
}
