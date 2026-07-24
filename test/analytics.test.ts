import { describe, expect, it, vi } from "vitest";
import { createClickEvent, writeClick } from "../src/analytics";

describe("click analytics", () => {
  it("creates a deterministic event without query data or PII", () => {
    const event = createClickEvent(
      "launch",
      new URL("https://example.com/product?email=private@example.com"),
      307,
      () => 1_700_000_000_000,
    );

    expect(event).toEqual({
      slug: "launch",
      destinationHost: "example.com",
      status: 307,
      timestamp: 1_700_000_000_000,
    });
    expect(JSON.stringify(event)).not.toContain("private@example.com");
  });

  it("maps the event to an Analytics Engine data point", () => {
    const writeDataPoint = vi.fn();

    writeClick(
      { writeDataPoint },
      {
        slug: "launch",
        destinationHost: "example.com",
        status: 307,
        timestamp: 1_700_000_000_000,
      },
    );

    expect(writeDataPoint).toHaveBeenCalledWith({
      indexes: ["launch"],
      blobs: ["example.com"],
      doubles: [307, 1_700_000_000_000],
    });
  });
});
