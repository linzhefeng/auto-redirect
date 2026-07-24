import { createClickEvent, writeClick } from "./analytics";
import { links } from "./links";
import { routeRequest } from "./redirect";
import type { Env } from "./types";

export default {
  fetch(request: Request, env: Env, context: ExecutionContext): Response {
    const result = routeRequest(request, links);

    if (request.method === "GET" && result.resolved && env.CLICKS) {
      const event = createClickEvent(
        result.resolved.slug,
        result.resolved.destination,
        result.resolved.status,
      );
      context.waitUntil(Promise.resolve().then(() => writeClick(env.CLICKS!, event)));
    }

    return result.response;
  },
} satisfies ExportedHandler<Env>;
