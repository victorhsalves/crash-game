import "reflect-metadata";
import { EventEmitter } from "node:events";
import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it } from "bun:test";
import { httpMetrics } from "../src/infrastructure/http-metrics";
import { MetricsService } from "../src/infrastructure/metrics.service";

function fakeRequest(url: string, routePath?: string): IncomingMessage {
  return { url, method: "GET", route: routePath ? { path: routePath } : undefined } as unknown as IncomingMessage;
}

function fakeResponse(statusCode: number): ServerResponse & EventEmitter {
  const res = new EventEmitter() as ServerResponse & EventEmitter;
  res.statusCode = statusCode;
  return res;
}

async function requestCount(metrics: MetricsService, labels: Record<string, string>): Promise<number> {
  const metric = await metrics.httpRequests.get();
  const sample = metric.values.find((value) =>
    Object.entries(labels).every(([key, expected]) => value.labels[key] === expected),
  );
  return sample?.value ?? 0;
}

describe("httpMetrics", () => {
  it("records method, route pattern and status", async () => {
    const metrics = new MetricsService();
    const res = fakeResponse(200);
    const req = fakeRequest("/rounds/42?x=1", "/rounds/:roundId");
    let called = false;

    httpMetrics(metrics)(req, res, () => {
      called = true;
    });
    res.emit("finish");

    expect(called).toBe(true);
    expect(await requestCount(metrics, { method: "GET", route: "/rounds/:roundId", status: "200" })).toBe(1);
  });

  it("labels requests without a matched route as unmatched", async () => {
    const metrics = new MetricsService();
    const res = fakeResponse(404);

    httpMetrics(metrics)(fakeRequest("/wp-admin/setup.php"), res, () => undefined);
    res.emit("finish");

    expect(await requestCount(metrics, { route: "unmatched", status: "404" })).toBe(1);
  });

  it("does not count health checks", async () => {
    const metrics = new MetricsService();
    const res = fakeResponse(200);

    httpMetrics(metrics)(fakeRequest("/health", "/health"), res, () => undefined);
    res.emit("finish");

    const metric = await metrics.httpRequests.get();
    expect(metric.values).toHaveLength(0);
  });
});
