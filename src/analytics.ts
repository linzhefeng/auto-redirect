import type { AnalyticsDataset, ClickEvent } from "./types";

export function createClickEvent(
  slug: string,
  destination: URL,
  status: ClickEvent["status"],
  now: () => number = Date.now,
): ClickEvent {
  return {
    slug,
    destinationHost: destination.hostname,
    status,
    timestamp: now(),
  };
}

export function writeClick(dataset: AnalyticsDataset, event: ClickEvent): void {
  dataset.writeDataPoint({
    indexes: [event.slug],
    blobs: [event.destinationHost],
    doubles: [event.status, event.timestamp],
  });
}
