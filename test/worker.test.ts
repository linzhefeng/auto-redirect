import { describe, expect, it, vi } from "vitest";
import worker from "../src/worker";

function createContext() {
  const promises: Promise<unknown>[] = [];

  return {
    context: {
      waitUntil(promise: Promise<unknown>) {
        promises.push(promise);
      },
      passThroughOnException() {},
      props: {},
    } as unknown as ExecutionContext,
    promises,
  };
}

describe("worker", () => {
  it("emits one anonymous event for a successful GET redirect", async () => {
    const writeDataPoint = vi.fn();
    const { context, promises } = createContext();

    const response = worker.fetch(
      new Request("https://go.example/launch?utm_source=partner"),
      { CLICKS: { writeDataPoint } },
      context,
    );
    await Promise.all(promises);

    expect(response.status).toBe(307);
    expect(writeDataPoint).toHaveBeenCalledOnce();
    expect(writeDataPoint).toHaveBeenCalledWith({
      indexes: ["launch"],
      blobs: ["example.com"],
      doubles: [307, expect.any(Number)],
    });
  });

  it("does not count HEAD requests", async () => {
    const writeDataPoint = vi.fn();
    const { context, promises } = createContext();

    const response = worker.fetch(
      new Request("https://go.example/launch", { method: "HEAD" }),
      { CLICKS: { writeDataPoint } },
      context,
    );
    await Promise.all(promises);

    expect(response.status).toBe(307);
    expect(writeDataPoint).not.toHaveBeenCalled();
  });

  it("works when analytics are not configured", () => {
    const { context } = createContext();

    expect(
      worker.fetch(new Request("https://go.example/docs"), {}, context).status,
    ).toBe(302);
  });
});
